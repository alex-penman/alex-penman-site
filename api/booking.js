import { authenticate } from '../lib/auth.js';
import { AUTH_URL, OFFERS, AppError } from '../lib/config.js';
import { ready, account, availability, checkout, redeem, stripeClient } from '../lib/booking.js';
import { setting, saveSetting } from '../lib/db.js';
import { calendarReady, oauthStart } from '../lib/google.js';
import { validateSchedule } from '../lib/schedule.js';
import { groupAccount, groupClasses, groupStorageReady, reserveGroupSeat, scheduleGroup } from '../lib/groups.js';
import { teacherGroupRoster, teacherStudent, teacherStudents } from '../lib/teacher.js';
import { saveStudent } from '../lib/student-records.js';
import { lessonPrices, savePrices } from '../lib/pricing.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let stage = 'route';
  try {
    const action = req.query.action || 'config';
    if (req.method === 'GET' && action === 'config') {
      const [prices, bookingReady] = await Promise.all([lessonPrices(), ready()]);
      const offers = { ...OFFERS, single: { ...OFFERS.single, cents: prices.individualCents } };
      return res.json({ authUrl: AUTH_URL, offers, prices, ready: bookingReady, tax: process.env.STRIPE_TAX_ENABLED === 'true' });
    }
    if (process.env.BOOKING_ENABLED !== 'true' && action !== 'account' && !action.startsWith('admin')) {
      throw new AppError('Online booking is being set up. Please check back soon.', 503);
    }
    if (req.method === 'GET' && action === 'calendar') {
      return res.json(await availability(req.query.start, OFFERS.single.minutes, true));
    }
    if (req.method === 'GET' && action === 'availability') return res.json({ slots: await availability(req.query.start, OFFERS.single.minutes, false, req.query.end) });
    if (req.method === 'GET' && action === 'group-classes') return res.json({ classes: await groupClasses() });
    stage = 'authenticate';
    const user = await authenticate(req, { admin: action.startsWith('admin'), verified: action !== 'account' });
    if (req.method === 'GET' && action === 'account') return res.json({ ...(await account(user)), ...(await groupAccount(user.studentId)), email: user.email, verified: user.verified });
    if (req.method === 'POST' && action === 'checkout') return res.json(await checkout(user, req.body));
    if (req.method === 'POST' && action === 'redeem') return res.json(await redeem(user, req.body));
    if (req.method === 'POST' && action === 'group-book') {
      if (!(await groupStorageReady()) || !(await ready())) throw new AppError('Group bookings are unavailable.', 503);
      if (typeof req.body?.useTrial !== 'boolean') throw new AppError('Choose how to book this class.');
      return res.json(await reserveGroupSeat(user, req.body.classId, stripeClient(), req.body.useTrial, req.body.expectedCents));
    }
    if (req.method === 'POST' && action === 'admin-student') return res.json(await saveStudent(req.body));
    if (req.method === 'GET' && action === 'admin-students') return res.json(await teacherStudents(req.query));
    if (req.method === 'GET' && action === 'admin-student') return res.json(await teacherStudent(req.query.id));
    if (req.method === 'GET' && action === 'admin-group-roster') return res.json(await teacherGroupRoster(req.query.id));
    if (req.method === 'GET' && action === 'admin-groups') {
      return res.json({ groupsReady: await groupStorageReady(), classes: await groupClasses() });
    }
    if (req.method === 'POST' && action === 'admin-group') {
      if (!(await groupStorageReady())) throw new AppError('Group classes are still being connected.', 503);
      return res.json(await scheduleGroup(req.body));
    }
    if (req.method === 'GET' && action === 'admin') {
      stage = 'read schedule';
      const schedule = await setting('schedule');
      stage = 'check calendar connection';
      const [connected, prices] = await Promise.all([calendarReady(), lessonPrices()]);
      return res.json({ schedule, prices, calendarReady: connected, missing: ['DATABASE_URL','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','APP_ENCRYPTION_KEY'].filter(k => !process.env[k]) });
    }
    if (req.method === 'POST' && action === 'admin-prices') return res.json({ prices: await savePrices(req.body) });
    if (req.method === 'POST' && action === 'admin-schedule') { await saveSetting('schedule', validateSchedule(req.body)); return res.json({ saved: true }); }
    if (req.method === 'POST' && action === 'admin-google') return res.json({ url: await oauthStart(user) });
    throw new AppError('Not found.', 404);
  } catch (error) { console.error('Booking request failed', { action: req.query.action, stage, code: error.code, name: error.name, syscall: ['connect', 'getaddrinfo', 'read', 'write'].includes(error.syscall) ? error.syscall : undefined }); return res.status(error.status || 500).json({ error: error.status ? error.message : 'We could not complete that request. Please try again shortly.' }); }
}
