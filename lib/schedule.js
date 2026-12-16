import { AppError } from './config.js';
export function validateSchedule(input) {
  try { new Intl.DateTimeFormat('en', { timeZone: input.timeZone }).format(); } catch { throw new AppError('Choose a valid time zone.'); }
  if (!Array.isArray(input.windows) || input.windows.length > 28) throw new AppError('Choose weekly teaching hours.');
  for (const w of input.windows) {
    if (!Number.isInteger(w.day) || w.day < 0 || w.day > 6 || !Number.isInteger(w.start) || !Number.isInteger(w.end) || w.start < 0 || w.end > 1440 || w.start >= w.end) throw new AppError('Teaching hours must start and end on the same day.');
  }
  return { timeZone: input.timeZone, windows: input.windows, noticeHours: Math.max(2, Math.min(168, Number(input.noticeHours) || 6)) };
}
export const overlaps = (a, b) => new Date(a.start) < new Date(b.end) && new Date(a.end) > new Date(b.start);
export function generateSlots({ start, end, minutes, schedule, busy = [], now = Date.now() }) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: schedule.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const slots = [], duration = minutes * 60000;
  const step = 30 * 60_000;
  for (let t = Math.ceil(new Date(start).getTime() / step) * step; t + duration <= new Date(end).getTime(); t += step) {
    if (t < now + schedule.noticeHours * 3600000) continue;
    const parts = Object.fromEntries(format.formatToParts(t).map(p => [p.type, p.value]));
    const minute = Number(parts.hour) * 60 + Number(parts.minute), day = days.indexOf(parts.weekday);
    if (!schedule.windows.some(w => w.day === day && minute >= w.start && minute + minutes <= w.end)) continue;
    // Reject intervals crossing a DST gap/fold or local midnight.
    const finish = Object.fromEntries(format.formatToParts(t + duration - 60000).map(p => [p.type, p.value]));
    if (finish.weekday !== parts.weekday || Number(finish.hour) * 60 + Number(finish.minute) !== minute + minutes - 1) continue;
    const slot = { start: new Date(t).toISOString(), end: new Date(t + duration).toISOString() };
    if (!busy.some(b => overlaps(slot, b))) slots.push(slot);
  }
  return slots;
}
export function refundUnits(credits, refunded, total) { return Math.min(credits, Math.ceil(credits * refunded / total)); }
