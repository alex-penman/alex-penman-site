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
