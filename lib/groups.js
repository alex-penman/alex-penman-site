import { APP_URL, AppError, LESSON_MINUTES, validSubject } from './config.js';
import { database, transaction } from './db.js';
import { checkQuotedPrice, lessonPrices, verifyGroupPayment } from './pricing.js';
import { busyTimes, createGroupMeeting } from './google.js';
import { overlaps } from './schedule.js';
import { weekdayGroupStarts } from './group-schedule.js';

const mockMeetingUrl = 'https://example.invalid/teacher-alex-preview';
const visibleGroupCondition = `(c.meeting_url <> '${mockMeetingUrl}' OR EXTRACT(ISODOW FROM c.starts_at AT TIME ZONE 'Asia/Bangkok') <> 1)`;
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
    `SELECT c.starts_at AS start, c.ends_at AS end FROM teacher_booking.group_classes c
     WHERE c.starts_at < $2 AND c.ends_at > $1 AND ${visibleGroupCondition}`,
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
     WHERE c.starts_at > now() AND c.subject = 'english' AND ${visibleGroupCondition}
     GROUP BY c.id ORDER BY c.starts_at LIMIT 100`
  );
  return result.rows;
}

export async function groupAccount(studentId) {
  if (!(await groupStorageReady())) return { groupTrialUsed: false, groupCredits: null, groupBookings: [] };
  const result = await database().query(
    `SELECT c.id, c.subject, c.starts_at, c.ends_at, c.meeting_url, s.free_trial
     FROM teacher_booking.group_seats s JOIN teacher_booking.group_classes c ON c.id=s.class_id
     WHERE s.student_id=$1 AND s.status='confirmed' ORDER BY c.starts_at DESC`,
    [studentId]
  );
  const trial = await database().query(
    'SELECT 1 FROM teacher_booking.group_seats WHERE student_id=$1 AND free_trial LIMIT 1',
    [studentId]
  );
  const groupTrialUsed = trial.rowCount > 0;
  return { groupTrialUsed, groupCredits: groupTrialUsed ? 0 : 1, groupBookings: result.rows };
}

export async function scheduleGroup(input) {
  const subject = validSubject(input.subject);
  const duration = Number(input.minutes);
  const capacity = Number(input.capacity);
  const meeting = String(input.meetingUrl ?? '').trim();
  const repeat = input.mode === 'weekdays';
  if (![30, 45, LESSON_MINUTES, 60, 90].includes(duration)) throw new AppError('Choose a valid class duration.');
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) throw new AppError('Set a capacity from 2 to 50.');
  if (meeting && !/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(meeting)) {
    throw new AppError('Enter a valid Google Meet link or leave it blank to create one automatically.');
  }

  const requested = repeat
    ? weekdayGroupStarts(input.firstMonday, Number(input.weeks))
    : [{ start: typeof input.start === 'string' ? new Date(input.start) : new Date(NaN), label: 'Group class' }];
  if (requested.some(slot => !Number.isFinite(+slot.start) || +slot.start <= Date.now())) {
    throw new AppError(repeat ? 'Choose a week with class times in the future.' : 'Choose a future start time.');
  }

  const windows = requested.map(slot => ({ ...slot, end: new Date(+slot.start + duration * 60_000) }));
  const first = new Date(Math.min(...windows.map(slot => +slot.start)));
  const last = new Date(Math.max(...windows.map(slot => +slot.end)));
  return transaction(async client => {
    await client.query(sessionLock);
    const existing = await client.query(
      `SELECT c.starts_at AS start, c.ends_at AS end FROM teacher_booking.group_classes c
       WHERE c.starts_at<$2 AND c.ends_at>$1 AND ${visibleGroupCondition}
       UNION ALL SELECT starts_at AS start, ends_at AS end FROM teacher_booking.bookings WHERE starts_at<$2 AND ends_at>$1
         AND (status IN ('confirmed','completed') OR (status='held' AND hold_until>now()))`,
      [first, last]
    );
    const blocked = [...existing.rows, ...await busyTimes(first.toISOString(), last.toISOString())];
    const available = [], skipped = [];
    for (const slot of windows) {
      if (blocked.some(item => overlaps(slot, item))) {
        skipped.push({ start: slot.start.toISOString(), label: slot.label });
      } else {
        available.push(slot);
        blocked.push(slot);
      }
    }
    if (!repeat && skipped.length) throw new AppError('This class overlaps an existing booking or calendar event.', 409);
    const result = await client.query(
      `INSERT INTO teacher_booking.group_classes(subject,starts_at,ends_at,capacity,meeting_url)
       SELECT $1, start, "end", $2, $3 FROM jsonb_to_recordset($4::jsonb) AS slot(start timestamptz, "end" timestamptz)
       RETURNING id`,
      [subject, capacity, meeting, JSON.stringify(available)]
    );
    return { scheduled: result.rowCount, skipped };
  });
}


async function emailGroupConfirmation(email, group, seatId) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !email) return false;
  const mock = group.meeting_url === mockMeetingUrl;
  const link = new URL(mock ? '/#booking' : group.meeting_url, APP_URL());
  if (link.protocol !== 'https:') throw new Error('Invalid group class link');
  const time = new Intl.DateTimeFormat('en-AU', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Bangkok'
  }).format(new Date(group.starts_at)) + ' (UTC+7)';
  const href = link.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const button = mock ? 'View your booking' : 'Join on Google Meet';
  const note = mock ? 'This is a preview booking. This class has no live meeting room.' : 'Keep this email handy for class time.';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'teacher-alex-group-confirmation/' + seatId,
    },
    body: JSON.stringify({
      from: 'Teacher Alex Online <no-reply@mail.teacheralex.online>',
      to: [email],
      subject: 'Your English group class is booked',
      text: 'Your seat is confirmed.\n' + time + '\n\n' + note + '\n' + button + ': ' + link.href,
      html: `<div style="max-width:500px;margin:24px auto;padding:28px;background:#f7f6f1;color:#19241e;font:16px/1.6 Arial,sans-serif"><strong style="color:#214836">Teacher Alex Online</strong><h1 style="font:28px Georgia,serif">Your group class is booked</h1><p>Your seat in the English group class is confirmed.</p><p><strong>${time}</strong></p><p><a href="${href}" style="display:inline-block;padding:10px 18px;background:#214836;color:white;border-radius:6px;text-decoration:none">${button}</a></p><p>${note}</p></div>`,
    }),
  });
  if (!response.ok) throw new Error('Group confirmation email delivery failed');
  return true;
}

export async function reserveGroupSeat(user, classId, stripe, useTrial, expectedCents) {
  if (typeof classId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(classId)) {
    throw new AppError('Choose a group class.');
  }
  const reservation = await transaction(async client => {
    await client.query(sessionLock);
    const { rows: [group] } = await client.query(
      `SELECT c.* FROM teacher_booking.group_classes c
       WHERE c.id=$1 AND c.starts_at>now() AND c.subject='english' AND ${visibleGroupCondition}`, [classId]
    );
    if (!group) throw new AppError('This class has already started or is unavailable.', 409);
    if (group.meeting_url === mockMeetingUrl && !process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) {
      throw new AppError('Mock classes require Stripe sandbox mode.', 503);
    }
    const active = await client.query(
      "SELECT id, student_id, status, stripe_checkout_url FROM teacher_booking.group_seats WHERE class_id=$1 AND status IN ('pending','confirmed')",
      [classId]
    );
    const existing = active.rows.find(row => row.student_id === user.studentId);
    if (existing?.status === 'confirmed') return { booked: true, group, seatId: existing.id };
    if (existing?.stripe_checkout_url) return { url: existing.stripe_checkout_url };
    if (active.rowCount >= group.capacity) throw new AppError('That group class is full.', 409);
    const trial = await client.query(
      'SELECT 1 FROM teacher_booking.group_seats WHERE student_id=$1 AND free_trial', [user.studentId]
    );
    const free = !trial.rowCount;
    if (useTrial !== free) throw new AppError('Your trial eligibility changed. Refresh the class list and try again.', 409);
    if (!free && +new Date(group.starts_at) - Date.now() < 36 * 60_000) {
      throw new AppError('Online payment closes 36 minutes before the class starts.', 409);
    }
    const price = free ? 0 : (await lessonPrices(client)).groupCents;
    if (!free) checkQuotedPrice(expectedCents, price);
    if (!group.meeting_url) {
      group.meeting_url = await createGroupMeeting(group);
      await client.query('UPDATE teacher_booking.group_classes SET meeting_url=$2 WHERE id=$1', [group.id, group.meeting_url]);
    }
    const { rows: [seat] } = await client.query(
      'INSERT INTO teacher_booking.group_seats(class_id,student_id,free_trial,status) VALUES($1,$2,$3,$4) RETURNING id',
      [classId, user.studentId, free, free ? 'confirmed' : 'pending']
    );
    if (free) return { booked: true, group, seatId: seat.id };
    const minutes = Math.round((+new Date(group.ends_at) - +new Date(group.starts_at)) / 60_000);
    let session;
    try {
      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: user.email,
        client_reference_id: seat.id,
        metadata: { group_seat_id: seat.id, group_price_cents: String(price) },
        payment_intent_data: { metadata: { group_seat_id: seat.id } },
        integration_identifier: "teacher_alex_booking_kqvpxzra",
        billing_address_collection: 'required',
        automatic_tax: { enabled: process.env.STRIPE_TAX_ENABLED === 'true' },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: price,
            tax_behavior: 'exclusive',
            product_data: {
              name: `${minutes}-minute English group class with Alex`,
              ...(process.env.STRIPE_TAX_CODE ? { tax_code: process.env.STRIPE_TAX_CODE } : {})
            }
          }
        }],
        expires_at: Math.floor(Date.now() / 1000) + 35 * 60,
        success_url: APP_URL() + '/?payment=received#booking',
        cancel_url: APP_URL() + '/?payment=cancelled#booking'
      }, { idempotencyKey: 'group-seat:' + seat.id });
    } catch (error) {
      console.error('Group checkout creation failed', {
        type: /^[a-zA-Z]{1,50}$/.test(error.type ?? '') ? error.type : undefined,
        status: Number.isInteger(error.statusCode) ? error.statusCode : undefined,
        code: /^[a-z_]{1,70}$/.test(error.code ?? '') ? error.code : undefined,
        parameter: /^[a-z_\[\]0-9]{1,100}$/.test(error.param ?? '') ? error.param : undefined
      });
      throw error;
    }
    await client.query(
      'UPDATE teacher_booking.group_seats SET stripe_session_id=$2,stripe_checkout_url=$3 WHERE id=$1',
      [seat.id, session.id, session.url]
    );
    return { url: session.url };
  });
  if (!reservation.booked) return reservation;
  try {
    const emailSent = await emailGroupConfirmation(user.email, reservation.group, reservation.seatId);
    return { booked: true, emailSent };
  } catch {
    console.error('Could not email group booking confirmation', { seatId: reservation.seatId });
    return { booked: true, emailSent: false };
  }
}

export async function groupPaymentEvent(event) {
  const session = event.data.object;
  const seatId = session.metadata?.group_seat_id;
  if (!seatId) return;
  const confirmed = await transaction(async client => {
    await client.query(sessionLock);
    const { rows: [seat] } = await client.query(
      'SELECT * FROM teacher_booking.group_seats WHERE id=$1 FOR UPDATE', [seatId]
    );
    if (!seat || seat.free_trial || seat.stripe_session_id !== session.id) throw new AppError('Group payment session mismatch.');
    if (event.type === 'checkout.session.completed' && session.payment_status === 'unpaid') return;
    const completed = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type);
    if (completed) verifyGroupPayment(session);
    if (seat.status === 'pending') {
      await client.query('UPDATE teacher_booking.group_seats SET status=$2,stripe_checkout_url=null WHERE id=$1', [seatId, completed ? 'confirmed' : 'expired']);
    } else if (seat.status !== 'confirmed') {
      return;
    }
    if (!completed) return;
    const { rows: [group] } = await client.query(
      'SELECT starts_at, meeting_url FROM teacher_booking.group_classes WHERE id=$1', [seat.class_id]
    );
    return group;
  });
  if (confirmed) {
    await emailGroupConfirmation(session.customer_email ?? session.customer_details?.email, confirmed, seatId);
  }
}
