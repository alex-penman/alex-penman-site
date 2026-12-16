import test from 'node:test';
import assert from 'node:assert/strict';
import { weekdayGroupStarts } from '../lib/group-schedule.js';

test('Tuesday–Friday series keeps Mondays free and handles DST', () => {
  const dates = [
    ['2026-12-21', ['07:00', '10:00', '16:00']],
    ['2027-07-12', ['08:00', '10:00', '15:00']]
  ];
  for (const [firstMonday, expected] of dates) {
    const starts = weekdayGroupStarts(firstMonday, 2);
    assert.equal(starts.length, 24);
    assert.deepEqual(starts.slice(0, 3).map(slot => slot.start.toISOString().slice(11, 16)), expected);
    assert.ok(starts.every(slot => slot.start.getUTCDay() >= 2 && slot.start.getUTCDay() <= 5));
  }
});

test('weekday series rejects invalid dates, non-Mondays and more than four weeks', () => {
  assert.throws(() => weekdayGroupStarts('2026-02-30', 1));
  assert.throws(() => weekdayGroupStarts('2026-12-22', 1));
  assert.throws(() => weekdayGroupStarts('2026-12-21', 5));
});
