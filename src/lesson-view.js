export const lessonTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function lessonTimeline(details, now = Date.now()) {
  const lessons = [
    ...details.bookings.map(lesson => ({ ...lesson, kind: 'individual' })),
    ...details.groupBookings.map(lesson => ({ ...lesson, kind: 'group' })),
  ].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const upcoming = [];
  const past = [];
  for (const lesson of lessons) {
    if (lesson.status !== 'completed' && Date.parse(lesson.ends_at) > now) upcoming.push(lesson);
    else past.push(lesson);
  }
  return { upcoming, past: past.reverse() };
}

export function lessonTitle(lesson) {
  const subject = lesson.subject === 'latin' ? 'Latin' : 'English';
  return lesson.kind === 'group' ? subject + ' group class' : 'One-to-one ' + subject + ' lesson';
}

export function lessonDate(value, timeZone) {
  const time = document.createElement('time');
  time.dateTime = value;
  const formatter = timeZone ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone }) : lessonTime;
  time.textContent = formatter.format(new Date(value));
  return time;
}

export function meetUrl(value) {
  return /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?(?:\?[^\s]*)?$/i.test(value ?? '') ? value : null;
}

export function groupCalendarEvent(lesson, url, now = new Date()) {
  const utc = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const description = 'Join on Google Meet: ' + url.replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Teacher Alex Online//Lessons//EN',
    'BEGIN:VEVENT',
    'UID:group-' + lesson.id + '@teacheralex.online',
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(lesson.starts_at),
    'DTEND:' + utc(lesson.ends_at),
    'SUMMARY:' + lessonTitle(lesson),
    'DESCRIPTION:' + description,
    'URL:' + url,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(line => line.replace(/(.{70})(?=.)/g, '$1\r\n ')).join('\r\n');
}
