import test from 'node:test';
import assert from 'node:assert/strict';
import bookingApi from '../api/booking.js';
import { studentInput } from '../lib/student-records.js';
import { groupCalendarEvent, lessonTimeline, meetUrl } from '../src/lesson-view.js';

const group = {
  id: 'group-1', subject: 'english',
  starts_at: '2026-12-18T12:00:00Z', ends_at: '2026-12-18T13:00:00Z',
};

test('both booking types share one chronological upcoming list and a separate history', () => {
  const twoHours = {
    id: 'individual-1', subject: 'english', status: 'confirmed',
    starts_at: '2026-12-18T14:00:00Z', ends_at: '2026-12-18T15:00:00Z',
  };
  const previous = {
    ...twoHours, id: 'previous', status: 'completed',
    starts_at: '2026-12-16T14:00:00Z', ends_at: '2026-12-16T15:00:00Z',
  };
  const details = { bookings: [twoHours, previous], groupBookings: [group] };
  const live = lessonTimeline(details, Date.parse('2026-12-18T12:10:00Z'));
  assert.deepEqual(live.upcoming.map(lesson => lesson.kind), ['group', 'individual']);
  assert.deepEqual(live.past.map(lesson => lesson.id), ['previous']);
  const after = lessonTimeline(details, Date.parse(group.ends_at));
  assert.deepEqual(after.upcoming.map(lesson => lesson.id), ['individual-1']);
  assert.deepEqual(after.past.map(lesson => lesson.id), ['group-1', 'previous']);
});

test('real Meet links are offered to students and placeholder rooms are excluded', () => {
  const url = 'https://meet.google.com/abc-defg-hij';
  assert.equal(meetUrl(url), url);
  assert.equal(meetUrl('https://example.invalid/teacher-alex-preview'), null);
  assert.equal(meetUrl('https://meet.google.com.example.org/abc-defg-hij'), null);
  const calendar = groupCalendarEvent({ ...group, kind: 'group' }, url, new Date('2026-12-18T10:00:00Z'));
  assert.match(calendar, /DTSTART:20261218T120000Z\r\nDTEND:20261218T130000Z/);
  assert.match(calendar, /SUMMARY:English group class/);
  assert.ok(calendar.includes('URL:' + url + '\r\n'));
});

test('teacher reads and student writes require a signed-in session', async () => {
  for (const [method, action] of [
    ['GET', 'admin-students'], ['GET', 'admin-student'], ['GET', 'admin-group-roster'], ['POST', 'admin-student'],
  ]) {
    const response = {
      setHeader() {},
      status(value) { this.statusCode = value; return this; },
      json(value) { this.body = value; return this; },
    };
    await bookingApi({ method, query: { action }, headers: {} }, response);
    assert.equal(response.statusCode, 401);
    assert.deepEqual(response.body, { error: 'Please sign in to continue.' });
  }
});

test('student records only require a name and reject invalid credit counts or attendance dates', () => {
  const operationId = '42281c7e-aa90-4f00-a83a-771bbb2651cb';
  const input = { name: ' Alex ', operationId };
  assert.deepEqual(studentInput(input), {
    id: undefined, operationId, name: 'Alex', email: null, phone: null, units: 0, lessons: [],
  });
  assert.throws(() => studentInput({ ...input, name: ' ' }), { status: 400 });
  assert.throws(() => studentInput({ ...input, credits: -1 }), { status: 400 });
  assert.throws(() => studentInput({ ...input, lessons: [{ date: '2025-02-29', kind: 'group' }] }, Date.parse('2026-12-20')), { status: 400 });
});
