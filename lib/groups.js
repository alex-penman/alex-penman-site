import { APP_URL, AppError, validSubject } from './config.js';
import { database, transaction } from './db.js';
import { busyTimes } from './google.js';

const price = 1000;
const sessionLock = 'SELECT pg_advisory_xact_lock(74813840)';

export async function groupStorageReady() {
  const { rows: [row] } = await database().query(
    "SELECT to_regclass('teacher_booking.group_classes') IS NOT NULL AND to_regclass('teacher_booking.group_seats') IS NOT NULL AS ready"
  );
  return row.ready;
}

export async function groupBlocks(start, end) {
  if (!(await groupStorageReady())) return [];
  const result = await database().query(
    'SELECT starts_at AS start, ends_at AS end FROM teacher_booking.group_classes WHERE starts_at < $2 AND ends_at > $1',
    [start, end]
  );
  return result.rows;
}

export async function groupClasses() {
  if (!(await groupStorageReady())) return [];
  const result = await database().query(
    `SELECT c.id, c.subject, c.starts_at, c.ends_at, c.capacity,
            (c.capacity - count(s.id))::integer AS remaining
     FROM teacher_booking.group_classes c
     LEFT JOIN teacher_booking.group_seats s ON s.class_id=c.id AND s.status IN ('pending','confirmed')
     WHERE c.starts_at > now()
     GROUP BY c.id ORDER BY c.starts_at LIMIT 100`
  );
  return result.rows;
}

export async function groupAccount(studentId) {
  if (!(await groupStorageReady())) return { groupTrialUsed: false, groupBookings: [] };
  const result = await database().query(
    `SELECT c.id, c.subject, c.starts_at, c.ends_at, c.meeting_url, s.free_trial
     FROM teacher_booking.group_seats s JOIN teacher_booking.group_classes c ON c.id=s.class_id
     WHERE s.student_id=$1 AND s.status='confirmed' ORDER BY c.starts_at DESC`,
    [studentId]
  );
  return { groupTrialUsed: result.rows.some(row => row.free_trial), groupBookings: result.rows };
}

export async function scheduleGroup(input) {
  const subject = validSubject(input.subject);
  const start = new Date(input.start);
  const duration = Number(input.minutes);
  const capacity = Number(input.capacity);
  const meeting = input.meetingUrl?.trim();
  if (!Number.isFinite(+start) || +start <= Date.now() || ![30, 45, 60, 90].includes(duration)) {
    throw new AppError('Choose a future start and class duration.');
  }
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) throw new AppError('Set a capacity from 2 to 50.');
  if (!/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(meeting ?? '')) {
    throw new AppError('Enter the Google Meet link for this class.');
  }
  const end = new Date(+start + duration * 60_000);
  return transaction(async client => {
    await client.query(sessionLock);
    const conflict = await client.query(
      `SELECT 1 FROM teacher_booking.group_classes WHERE starts_at<$2 AND ends_at>$1
       UNION ALL SELECT 1 FROM teacher_booking.bookings WHERE starts_at<$2 AND ends_at>$1
         AND (status IN ('confirmed','completed') OR (status='held' AND hold_until>now()))`,
      [start, end]
    );
    if (conflict.rowCount || (await busyTimes(start.toISOString(), end.toISOString())).length) {
      throw new AppError('This class overlaps an existing booking or calendar event.', 409);
    }
    const result = await client.query(
      'INSERT INTO teacher_booking.group_classes(subject,starts_at,ends_at,capacity,meeting_url) VALUES($1,$2,$3,$4,$5) RETURNING id',
      [subject, start, end, capacity, meeting]
    );
    return { id: result.rows[0].id };
  });
}

export async function reserveGroupSeat(user, classId, stripe, useTrial) {
  if (typeof classId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(classId)) {
    throw new AppError('Choose a group class.');
  }
  return transaction(async client => {
    await client.query(sessionLock);
    const { rows: [group] } = await client.query(
      'SELECT * FROM teacher_booking.group_classes WHERE id=$1 AND starts_at>now()', [classId]
    );
    if (!group) throw new AppError('This class has already started or is unavailable.', 409);
    const active = await client.query(
      "SELECT student_id, status, stripe_checkout_url FROM teacher_booking.group_seats WHERE class_id=$1 AND status IN ('pending','confirmed')",
      [classId]
    );
    const existing = active.rows.find(row => row.student_id === user.studentId);
    if (existing?.status === 'confirmed') return { booked: true };
    if (existing?.stripe_checkout_url) return { url: existing.stripe_checkout_url };
    if (active.rowCount >= group.capacity) throw new AppError('That group class is full.', 409);
    const trial = await client.query(
      'SELECT 1 FROM teacher_booking.group_seats WHERE student_id=$1 AND free_trial', [user.studentId]
    );
    const free = !trial.rowCount;
    if (useTrial !== free) throw new AppError('Your trial eligibility changed. Refresh the class list and try again.', 409);
    const { rows: [seat] } = await client.query(
      'INSERT INTO teacher_booking.group_seats(class_id,student_id,free_trial,status) VALUES($1,$2,$3,$4) RETURNING id',
      [classId, user.studentId, free, free ? 'confirmed' : 'pending']
    );
    if (free) return { booked: true };
    if (+new Date(group.starts_at) - Date.now() < 31 * 60_000) {
      throw new AppError('Online payment closes 31 minutes before the class starts.', 409);
    }
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      client_reference_id: seat.id,
      metadata: { group_seat_id: seat.id },
      payment_intent_data: { metadata: { group_seat_id: seat.id } },
      payment_method_types: ['card'],
      billing_address_collection: 'required',
      automatic_tax: { enabled: process.env.STRIPE_TAX_ENABLED === 'true' },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: price,
          tax_behavior: 'exclusive',
          product_data: {
            name: (group.subject === 'latin' ? 'Latin' : 'English') + ' group class with Alex',
            ...(process.env.STRIPE_TAX_CODE ? { tax_code: process.env.STRIPE_TAX_CODE } : {})
          }
        }
      }],
      expires_at: Math.ceil(Date.now() / 1000) + 1801,
      success_url: APP_URL() + '/?payment=received#booking',
      cancel_url: APP_URL() + '/?payment=cancelled#booking'
    }, { idempotencyKey: 'group-seat:' + seat.id });
    await client.query(
      'UPDATE teacher_booking.group_seats SET stripe_session_id=$2,stripe_checkout_url=$3 WHERE id=$1',
      [seat.id, session.id, session.url]
    );
    return { url: session.url };
  });
}

export async function groupPaymentEvent(event) {
  const session = event.data.object;
  const seatId = session.metadata?.group_seat_id;
  if (!seatId) return;
  await transaction(async client => {
    await client.query(sessionLock);
    const { rows: [seat] } = await client.query(
      'SELECT * FROM teacher_booking.group_seats WHERE id=$1 FOR UPDATE', [seatId]
    );
    if (!seat || seat.free_trial || seat.stripe_session_id !== session.id) throw new AppError('Group payment session mismatch.');
    if (seat.status !== 'pending') return;
    const completed = event.type === 'checkout.session.completed';
    if (completed && (session.payment_status !== 'paid' || session.amount_subtotal !== price || session.currency !== 'usd')) {
      throw new AppError('Group payment could not be verified.');
    }
    await client.query('UPDATE teacher_booking.group_seats SET status=$2,stripe_checkout_url=null WHERE id=$1', [seatId, completed ? 'confirmed' : 'expired']);
  });
}
