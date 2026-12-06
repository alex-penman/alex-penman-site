export const AUTH_URL = process.env.NEON_AUTH_BASE_URL || 'https://ep-bold-cloud-bkz5epdb.neonauth.c-2.ap-southeast-2.aws.neon.tech/teacher_alex/auth';
export const OFFERS = Object.freeze({
  intro: { label: '15-minute intro', cents: 200, minutes: 15, credits: 0 },
  single: { label: '60-minute lesson', cents: 2000, minutes: 60, credits: 0 },
  five: { label: '5-lesson pack', cents: 9000, minutes: 60, credits: 5 },
  ten: { label: '10-lesson pack', cents: 17000, minutes: 60, credits: 10 },
});
export const OWNER_EMAIL = 'apenman1991@gmail.com';
export const PRIMARY_CALENDAR = OWNER_EMAIL;
export const BUSY_CALENDARS = [PRIMARY_CALENDAR, '3d52eec05d495e13cad655a61a35fcecdd3d80cd2ea52e37317627da1ece1153@group.calendar.google.com', '78ssb6cvm69liul7h7bj20gnvbtca9u1@import.calendar.google.com'];
export const APP_URL = () => process.env.APP_URL || 'https://latinteacheralex.vercel.app';
export class AppError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
export function requireEnv(name) { if (!process.env[name]) throw new AppError('This service is being connected. Please try again shortly.', 503); return process.env[name]; }
export function validSubject(value) { if (!['english', 'latin'].includes(value)) throw new AppError('Choose English or Latin.'); return value; }
