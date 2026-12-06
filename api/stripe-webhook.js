import { stripeClient, paymentEvent } from '../lib/booking.js';
import { requireEnv } from '../lib/config.js';
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  let event;
  try { const chunks = []; let size = 0; for await (const chunk of req) { size += chunk.length; if (size > 1048576) return res.status(413).end(); chunks.push(Buffer.from(chunk)); } event = stripeClient().webhooks.constructEvent(Buffer.concat(chunks), req.headers['stripe-signature'], requireEnv('STRIPE_WEBHOOK_SECRET')); }
  catch { return res.status(400).json({ error: 'Invalid webhook signature.' }); }
  try { await paymentEvent(event); return res.json({ received: true }); }
  catch (e) { console.error('Payment fulfilment needs retry', { eventId: event.id, code: e.code, name: e.name }); return res.status(500).json({ error: 'Fulfilment pending; retry required.' }); }
}
