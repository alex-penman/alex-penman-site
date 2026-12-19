const dayMs = 86_400_000;

export function calendarWeek(timeZone, week, now = Date.now()) {
  const dateKey = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const today = Date.parse(dateKey.format(now) + 'T00:00:00Z');

  return Array.from({ length: 8 }, (_, index) => {
    const day = today + (week * 7 + index) * dayMs;
    const key = new Date(day).toISOString().slice(0, 10);
    // Find the first instant of the local date, even when midnight is skipped.
    let before = day - dayMs;
    let after = day + dayMs;
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2);
      if (dateKey.format(middle) < key) before = middle;
      else after = middle;
    }
    return after;
  });
}

// Group representative cities only when their modern scheduling rules match.
const commonZones = [
  ['Pacific/Honolulu', 'Honolulu'],
  ['America/Los_Angeles', 'Los Angeles'],
  ['America/Denver', 'Denver'],
  ['America/Chicago', 'Chicago'],
  ['America/New_York', 'New York'],
  ['America/Sao_Paulo', 'São Paulo'],
  ['UTC', 'UTC'],
  ['Europe/London', 'London'],
  ['Europe/Paris', 'Paris'],
  ['Africa/Johannesburg', 'Johannesburg'],
  ['Asia/Dubai', 'Dubai'],
  ['Asia/Kolkata', 'Kolkata'],
  ['Asia/Ho_Chi_Minh', 'Ho Chi Minh City'],
  ['Asia/Singapore', 'Singapore'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Australia/Perth', 'Perth'],
  ['Australia/Adelaide', 'Adelaide'],
  ['Australia/Brisbane', 'Brisbane'],
  ['Australia/Sydney', 'Sydney / Melbourne'],
  ['Pacific/Auckland', 'Auckland'],
];
const cityNames = new Map(commonZones);
const aliases = new Map([
  ['Australia/Melbourne', 'Australia/Sydney'],
  ['Australia/Canberra', 'Australia/Sydney'],
  ['Australia/NSW', 'Australia/Sydney'],
  ['Australia/Victoria', 'Australia/Sydney'],
  ['Asia/Saigon', 'Asia/Ho_Chi_Minh'],
  ['Asia/Calcutta', 'Asia/Kolkata'],
  ['Asia/Katmandu', 'Asia/Kathmandu'],
  ['Asia/Rangoon', 'Asia/Yangon'],
  ['Europe/Kiev', 'Europe/Kyiv'],
  ['Etc/UTC', 'UTC'],
  ['Etc/GMT', 'UTC'],
  ['GMT', 'UTC'],
]);
export const representativeZone = zone => aliases.get(zone) ?? zone;

export function calendarZoneName(zone) {
  const key = representativeZone(zone);
  return cityNames.get(key) ?? key.split('/').at(-1).replaceAll('_', ' ');
}

export function calendarZoneOffset(zone, date) {
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' });
  const offset = formatter.formatToParts(date).find(part => part.type === 'timeZoneName').value;
  return offset === 'GMT' ? 'GMT+00:00' : offset;
}

const searchKey = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('_', ' ');
const knownZones = Intl.supportedValuesOf?.('timeZone') ?? [];

export function calendarZoneChoices(query, currentZone) {
  const search = searchKey(query.trim());
  const zones = new Set([...cityNames.keys(), ...(currentZone ? [representativeZone(currentZone)] : [])]);
  if (!search) return [...zones];

  for (const zone of knownZones) zones.add(representativeZone(zone));
  const matches = new Set([...aliases].filter(([alias]) => searchKey(alias).includes(search)).map(([, zone]) => zone));
  return [...zones].filter(zone =>
    matches.has(zone) || searchKey(calendarZoneName(zone)).includes(search) || searchKey(zone).includes(search)
  ).slice(0, 8);
}
