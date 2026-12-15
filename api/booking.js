import { authenticate } from '../lib/auth.js';
import { AUTH_URL, OFFERS, AppError } from '../lib/config.js';
import { ready, account, availability, checkout, redeem } from '../lib/booking.js';
import { setting, saveSetting } from '../lib/db.js';
import { calendarReady, oauthStart } from '../lib/google.js';
import { validateSchedule } from '../lib/schedule.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let stage = 'route';
  try {
    const action = req.query.action || 'config';
    if (req.method === 'GET' && action === 'config') return res.json({ authUrl: AUTH_URL, offers: OFFERS, ready: await ready(), tax: process.env.STRIPE_TAX_ENABLED === 'true' });
    if (process.env.BOOKING_ENABLED !== 'true' && !action.startsWith('admin')) {
      throw new AppError('Online booking is being set up. Please check back soon.', 503);
    }
    if (req.method === 'GET' && action === 'availability') return res.json({ slots: await availability(req.query.start, req.query.offer === 'intro' ? 15 : 60) });
    stage = 'authenticate';
    const user = await authenticate(req, { admin: action.startsWith('admin'), verified: action !== 'account' });
    if (req.method === 'GET' && action === 'account') return res.json({ ...(await account(user)), email: user.email, verified: user.verified });
    if (req.method === 'POST' && action === 'checkout') return res.json(await checkout(user, req.body));
    if (req.method === 'POST' && action === 'redeem') return res.json(await redeem(user, req.body));
    if (req.method === 'GET' && action === 'admin') {
      stage = 'read schedule';
      const schedule = await setting('schedule');
      stage = 'check calendar connection';
      return res.json({ schedule, calendarReady: await calendarReady(), missing: ['DATABASE_URL','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','APP_ENCRYPTION_KEY'].filter(k => !process.env[k]) });
    }
    if (req.method === 'POST' && action === 'admin-schedule') { await saveSetting('schedule', validateSchedule(req.body)); return res.json({ saved: true }); }
    if (req.method === 'POST' && action === 'admin-google') return res.json({ url: await oauthStart(user) });
    throw new AppError('Not found.', 404);
  } catch (error) { console.error('Booking request failed', { action: req.query.action, stage, previewDbHostMatches: process.env.VERCEL_ENV === 'preview' && error.syscall === 'getaddrinfo' ? error.hostname === "ep-misty-flower-bk6mkjkk-pooler.c-2.ap-southeast-2.aws.neon.tech" : undefined, code: error.code, name: error.name, syscall: ['connect', 'getaddrinfo', 'read', 'write'].includes(error.syscall) ? error.syscall : undefined }); return res.status(error.status || 500).json({ error: error.status ? error.message : 'We could not complete that request. Please try again shortly.' }); }
}
