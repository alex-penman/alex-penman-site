import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';
import { OFFERS, APP_URL, AppError, requireEnv, validSubject } from './config.js';
import { database, transaction, setting } from './db.js';
import { busyTimes, createLessonEvent, calendarReady } from './google.js';
import { generateSlots } from './schedule.js';
import { groupBlocks, groupPaymentEvent } from './groups.js';
import { checkQuotedPrice, lessonPrices } from './pricing.js';
export function stripeClient() { return new Stripe(requireEnv('STRIPE_SECRET_KEY')); }
export async function ready() {
  if (process.env.BOOKING_ENABLED !== 'true' || !process.env.DATABASE_URL || !process.env.STRIPE_SECRET_KEY ||
      !process.env.STRIPE_WEBHOOK_SECRET || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return false;
  const [connected, schedule] = await Promise.all([calendarReady(), setting('schedule')]);
  return !!(connected && schedule?.windows?.length);
}
export async function availability(start, minutes, includeBlocked = false, endAt) {
  const first = new Date(start), end = endAt === undefined ? new Date(+first + 7 * 86400000) : new Date(endAt);
  if (!Number.isFinite(+first) || !Number.isFinite(+end) || +end <= +first || +end - +first > 8 * 86400000 || +first < Date.now() - 26 * 3600000 || +end > Date.now() + 35 * 86400000) throw new AppError('Choose a date within the next four weeks.');
  const schedule = await setting('schedule');
  if (!schedule?.windows?.length) return includeBlocked ? { slots: [], blocked: [] } : [];
  const [busy, held, group] = await Promise.all([
    busyTimes(first.toISOString(), end.toISOString()),
    database().query("SELECT starts_at AS start,ends_at AS end FROM teacher_booking.bookings WHERE starts_at<$2 AND ends_at>$1 AND (status IN ('confirmed','completed') OR (status='held' AND hold_until>now()))", [first, end]),
    groupBlocks(first, end)
  ]);
  const range = { start: first, end, minutes, schedule };
  const slots = generateSlots({ ...range, busy: [...busy, ...held.rows, ...group] });
  if (!includeBlocked) return slots;
  const open = new Set(slots.map(slot => slot.start));
  const candidates = generateSlots({ ...range, schedule: { ...schedule, noticeHours: 0 } });
  return { slots, blocked: candidates.filter(slot => !open.has(slot.start)) };
}
async function lock(client, user) {
  await client.query('SELECT pg_advisory_xact_lock(74813840)');
  await client.query('SELECT id FROM teacher_booking.students WHERE id=$1 FOR UPDATE', [user.studentId]);
  await client.query("UPDATE teacher_booking.bookings SET status='expired' WHERE status='held' AND hold_until<now()");
}
async function reserve(client, user, subject, startsAt) {
  validSubject(subject);
  const start = new Date(startsAt);
  if (!Number.isFinite(+start)) throw new AppError('Choose a lesson time.');
  const slots = await availability(new Date(Math.floor(+start / 86400000) * 86400000).toISOString(), OFFERS.single.minutes);
  if (!slots.some(s => s.start === start.toISOString())) throw new AppError('That time is no longer available. Please choose another.', 409);
  const id = randomUUID(), end = new Date(+start + OFFERS.single.minutes * 60000);
  const result = await client.query("INSERT INTO teacher_booking.bookings(id,student_id,subject,offer_code,starts_at,ends_at,status,hold_until) VALUES($1,$2,$3,$4,$5,$6,'held',now()+interval '32 minutes') RETURNING *", [id, user.studentId, subject, 'single', start, end]);
  return result.rows[0];
}
async function confirm(client, booking, user) {
  const event = await createLessonEvent(booking, user);
  const meeting = event.hangoutLink || event.conferenceData?.entryPoints?.find(e => e.entryPointType === 'video')?.uri || null;
  await client.query("UPDATE teacher_booking.bookings SET status='confirmed',calendar_event_id=$2,meeting_url=$3,hold_until=null WHERE id=$1", [booking.id, event.id, meeting]);
}
export async function account(user) {
  const [balance, bookings, orders] = await Promise.all([
    database().query('SELECT COALESCE(sum(units),0)::integer AS credits FROM teacher_booking.credit_ledger WHERE student_id=$1', [user.studentId]),
    database().query(
      `SELECT id, subject, offer_code, starts_at, ends_at, status, meeting_url FROM teacher_booking.bookings
       WHERE student_id=$1 AND status IN ('confirmed','completed')
       ORDER BY (status='confirmed' AND ends_at>now()) DESC,
                CASE WHEN status='confirmed' AND ends_at>now() THEN starts_at END, starts_at DESC
       LIMIT 50`,
      [user.studentId]
    ),
    database().query(
      `SELECT o.id, o.offer_code, o.status, b.status AS booking_status, o.expected_usd_cents, o.refunded_cents, o.created_at
       FROM teacher_booking.orders o LEFT JOIN teacher_booking.bookings b ON b.id=o.booking_id
       WHERE o.student_id=$1 ORDER BY o.created_at DESC LIMIT 20`,
      [user.studentId]
    )
  ]);
  return { credits: balance.rows[0].credits, bookings: bookings.rows, orders: orders.rows };
}
export async function checkout(user, input) {
  const offer = Object.hasOwn(OFFERS, input.offer) ? OFFERS[input.offer] : null;
  if (!offer) throw new AppError('Choose a lesson or pack.');
  validSubject(input.subject ?? 'english');
  if (!(await ready())) throw new AppError('Online payments are being connected. Please check back shortly.', 503);
  const order = await transaction(async client => {
    await lock(client, user);
    const cents = offer.credits ? offer.cents : (await lessonPrices(client)).individualCents;
    checkQuotedPrice(input.expectedCents, cents);
    const booking = offer.credits ? null : await reserve(client, user, input.subject, input.start);
    const r = await client.query("INSERT INTO teacher_booking.orders(student_id,offer_code,expected_usd_cents,booking_id,status) VALUES($1,$2,$3,$4,'pending') RETURNING *", [user.studentId, input.offer, cents, booking?.id]);
    return r.rows[0];
  });
  try {
    const session = await stripeClient().checkout.sessions.create({ mode: 'payment', customer_email: user.email, client_reference_id: order.id, metadata: { order_id: order.id }, payment_intent_data: { metadata: { order_id: order.id } }, integration_identifier: 'teacher_alex_booking_kqvpxzra', allowed_payment_method_types: ['card'], billing_address_collection: 'required', automatic_tax: { enabled: process.env.STRIPE_TAX_ENABLED === 'true' }, line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: order.expected_usd_cents, tax_behavior: 'exclusive', product_data: { name: offer.label + ' — English with Alex', ...(process.env.STRIPE_TAX_CODE ? { tax_code: process.env.STRIPE_TAX_CODE } : {}) } } }], expires_at: Math.floor(Date.now() / 1000) + 31 * 60, success_url: APP_URL() + '/?payment=received#booking', cancel_url: APP_URL() + '/?payment=cancelled#booking' }, { idempotencyKey: order.id });
    await database().query('UPDATE teacher_booking.orders SET stripe_checkout_session=$2 WHERE id=$1', [order.id, session.id]);
    return { url: session.url };
  } catch (e) {
    await transaction(async c => { await c.query("UPDATE teacher_booking.orders SET status='payment_failed' WHERE id=$1 AND status='pending'", [order.id]); if (order.booking_id) await c.query("UPDATE teacher_booking.bookings SET status='expired' WHERE id=$1 AND status='held'", [order.booking_id]); });
    throw e;
  }
}
export async function redeem(user, input) {
  if (!(await ready())) throw new AppError('Online booking is being connected. Please check back shortly.', 503);
  return transaction(async client => {
    await lock(client, user);
    const balance = await client.query('SELECT COALESCE(sum(units),0)::integer AS credits FROM teacher_booking.credit_ledger WHERE student_id=$1', [user.studentId]);
    if (balance.rows[0].credits < 1) throw new AppError('You need a lesson credit to book this time.');
    const booking = await reserve(client, user, input.subject, input.start);
    await client.query("INSERT INTO teacher_booking.credit_ledger(student_id,units,reason,source_key) VALUES($1,-1,'lesson',$2)", [user.studentId, 'booking:' + booking.id]);
    await confirm(client, booking, user);
    return { booked: true };
  });
}
export async function paymentEvent(event) {
  const session = event.data.object;
  const events = ['checkout.session.completed','checkout.session.expired','checkout.session.async_payment_failed'];
  if (session.metadata?.group_seat_id) events.push('checkout.session.async_payment_succeeded');
  if (!events.includes(event.type)) return;
  if (!session.metadata?.order_id && !session.metadata?.group_seat_id) return;
  if (event.livemode !== process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_')) throw new AppError('Payment environment mismatch.');
  if (session.metadata.group_seat_id) return groupPaymentEvent(event);
  await transaction(async client => {
    await client.query('SELECT pg_advisory_xact_lock(74813840)');
    const done = await client.query('SELECT 1 FROM teacher_booking.processed_stripe_events WHERE stripe_event_id=$1', [event.id]);
    if (done.rowCount) return;
    const r = await client.query('SELECT o.*,s.auth_subject FROM teacher_booking.orders o JOIN teacher_booking.students s ON s.id=o.student_id WHERE o.id=$1 FOR UPDATE OF o', [session.metadata.order_id]);
    const order = r.rows[0];
    if (!order) throw new AppError('Order not found.');
    if (order.stripe_checkout_session && order.stripe_checkout_session !== session.id) throw new AppError('Payment session mismatch.');
    if (order.status !== 'paid') {
      if (event.type !== 'checkout.session.completed') {
        await client.query("UPDATE teacher_booking.orders SET status=$2 WHERE id=$1 AND status='pending'", [order.id, event.type.endsWith('expired') ? 'expired' : 'payment_failed']);
        if (order.booking_id) await client.query("UPDATE teacher_booking.bookings SET status='expired' WHERE id=$1 AND status='held'", [order.booking_id]);
      } else {
        if (session.payment_status !== 'paid' || session.currency !== 'usd' || session.amount_subtotal !== order.expected_usd_cents) throw new AppError('Payment could not be verified.');
        await client.query("UPDATE teacher_booking.orders SET status='paid',stripe_checkout_session=$2,stripe_payment_intent=$3 WHERE id=$1", [order.id, session.id, session.payment_intent]);
        const offer = OFFERS[order.offer_code];
        if (!offer && order.offer_code !== 'intro') throw new AppError('Order offer not recognized.');
        if (offer?.credits) await client.query("INSERT INTO teacher_booking.credit_ledger(student_id,units,reason,source_key) VALUES($1,$2,'purchase',$3) ON CONFLICT(source_key) DO NOTHING", [order.student_id, offer.credits, 'order:' + order.id]);
        else {
          const b = (await client.query('SELECT * FROM teacher_booking.bookings WHERE id=$1 FOR UPDATE', [order.booking_id])).rows[0];
          const user = (await client.query('SELECT email FROM neon_auth."user" WHERE id=$1', [order.auth_subject])).rows[0];
          // A late payment never claims a taken slot. Retrying a failed calendar call is safe via stable event ID.
          await client.query("UPDATE teacher_booking.bookings SET status='held',hold_until=now()+interval '5 minutes' WHERE id=$1", [b.id]);
          await confirm(client, b, user);
          if (order.offer_code === 'intro') await client.query('INSERT INTO teacher_booking.intro_redemptions(student_id,booking_id) VALUES($1,$2)', [order.student_id, b.id]);
        }
      }
    }
    await client.query('INSERT INTO teacher_booking.processed_stripe_events(stripe_event_id) VALUES($1)', [event.id]);
  });
}
