import { AppError } from './config.js';

const weekdaySessions = [
  { city: 'Melbourne', timeZone: 'Australia/Melbourne', hour: 18 },
  { city: 'Perth', timeZone: 'Australia/Perth', hour: 18 },
  { city: 'Paris', timeZone: 'Europe/Paris', hour: 17 }
];

function localStart(day, session) {
  const wallTime = new Date(day);
  wallTime.setUTCHours(session.hour);
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: session.timeZone,
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
  });
  const localTimestamp = time => {
    const parts = Object.fromEntries(formatter.formatToParts(time).map(part => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  };
  const estimate = +wallTime + (+wallTime - localTimestamp(wallTime));
  const start = estimate + (+wallTime - localTimestamp(estimate));
  if (localTimestamp(start) !== +wallTime) throw new AppError('The class time does not exist on that date.');
  return new Date(start);
}

export function weekdayGroupStarts(firstMonday, weeks) {
  if (typeof firstMonday !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(firstMonday)) {
    throw new AppError('Choose the first Monday.');
  }
  const first = new Date(firstMonday + 'T00:00:00Z');
  if (!Number.isFinite(+first) || first.toISOString().slice(0, 10) !== firstMonday || first.getUTCDay() !== 1) {
    throw new AppError('Choose the first Monday.');
  }
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 4) throw new AppError('Choose 1 to 4 weeks.');
  const starts = [];
  const day = new Date(first);
  for (let index = 0; index < weeks * 7; index += 1) {
    if (day.getUTCDay() >= 2 && day.getUTCDay() <= 5) {
      for (const session of weekdaySessions) {
        starts.push({ start: localStart(day, session), label: session.city });
      }
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return starts;
}
