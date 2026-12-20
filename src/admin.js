import { createTimezonePicker } from './timezone-picker.js';
import { createAuthClient } from '@neon/auth';
import { AppError, AUTH_URL, DEFAULT_PRICES, OFFERS } from '../lib/config.js';
import { lessonDate as renderLessonDate, lessonTimeline, lessonTitle, meetUrl } from './lesson-view.js';

const auth = createAuthClient(AUTH_URL);
const $ = id => document.getElementById(id);
const picker = createTimezonePicker([$('directory-zone'), $('groups-zone')], {
  onChange: () => {
    for (const time of document.querySelectorAll('#admin-controls time[datetime*="T"]')) {
      time.textContent = lessonDate(time.dateTime).textContent;
    }
  },
});
const lessonDate = value => renderLessonDate(value, picker.zone);
const currency = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'USD', currencyDisplay: 'code' });
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

async function api(action, { body, params } = {}) {
  const { data, error } = await auth.token();
  if (error || !data?.token) throw new AppError('Sign in with your teacher account to continue.', 401);
  const query = new URLSearchParams({ action, ...params });
  const headers = { 'X-Booking-Authorization': 'Bearer ' + data.token };
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/booking?' + query, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const value = await response.json();
  if (!response.ok) throw new AppError(value.error || 'Could not load the dashboard.', response.status);
  return value;
}

function el(tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function link(label, href, className) {
  const node = el('a', label, className);
  node.href = href;
  return node;
}

function meetingLink(value) {
  const url = meetUrl(value);
  if (!url) return el('span', value?.startsWith('https://example.invalid/') ? 'Test class · No live room' : 'Meet link pending', 'teacher-meta');
  const result = link('Join on Google Meet', url, 'button button-outline');
  result.target = '_blank';
  result.rel = 'noopener';
  return result;
}

function field(label, value, className) {
  const field = el('div', undefined, 'teacher-field');
  const title = el('dt', label, className);
  const description = el('dd');
  description.append(value);
  field.append(title, description);
  return field;
}

function person(student) {
  const item = el('div', undefined, 'teacher-person');
  const name = student.name?.trim() || student.email || 'Removed account';
  const id = student.id ?? student.auth_id;
  item.append(id ? link(name, '#student/' + id) : el('strong', name));
  if (student.email && student.email !== name) item.append(el('span', student.email, 'teacher-meta'));
  if (student.phone) item.append(el('span', student.phone, 'teacher-meta'));
  if (student.verified === false) item.append(el('span', 'Email unverified', 'teacher-meta'));
  return item;
}

function trial(value) {
  return value == null ? '—' : value ? 'Available' : 'Used';
}

function panel(title) {
  const section = el('section', undefined, 'teacher-panel');
  section.append(el('h2', title));
  return section;
}

function list(items, message) {
  if (!items.length) return el('p', message, 'teacher-meta');
  const list = el('ul', undefined, 'teacher-list teacher-record-list');
  list.append(...items);
  return list;
}

function record(title, date) {
  const row = el('li');
  const main = el('div');
  main.append(el('strong', title), lessonDate(date));
  row.append(main);
  return row;
}

function readError(error, status) {
  if (error.status === 401 || error.status === 403) {
    $('admin-controls').hidden = true;
    $('teacher-access').hidden = false;
    $('admin-status').textContent = error.message;
    $('teacher-signin').hidden = false;
    return;
  }
  $(status).textContent = error.message;
}

let directoryPage = 1;
function recordedDate(date) {
  const time = el('time', new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date)));
  time.dateTime = date;
  return time;
}

function lastLesson(student) {
  const { last_recorded_on: recorded, last_lesson_at: booked } = student;
  const bookedDay = booked && new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: picker.zone }).format(new Date(booked));
  if (recorded && (!bookedDay || recorded > bookedDay)) return recordedDate(recorded);
  return booked ? lessonDate(booked) : '—';
}

async function showStudents(request) {
  const search = $('student-query').value.trim();
  const filter = $('student-filter').value;
  $('student-search-status').textContent = 'Loading students…';
  $('student-directory').hidden = true;
  $('student-pagination').hidden = true;
  const { students, page, hasMore } = await api('admin-students', {
    params: { search, filter, page: directoryPage },
  });
  if (request !== viewRequest) return;
  $('student-search-status').textContent = students.length ? '' :
    search || filter !== 'all' ? 'No students match these filters.' : 'No students yet.';
  $('student-directory').hidden = students.length === 0;
  $('student-results').replaceChildren(...students.map(student => {
    const row = el('li', undefined, 'teacher-directory-grid');
    row.append(person(student));
    const facts = el('dl', undefined, 'teacher-directory-fields');
    facts.append(
      field('Next lesson', student.next_lesson_at ? lessonDate(student.next_lesson_at) : student.last_lesson_at || student.last_recorded_on ? 'None scheduled' : 'No lessons yet', 'teacher-field-label'),
      field('Last lesson', lastLesson(student), 'teacher-field-label'),
      field('Individual credits', String(student.credits), 'teacher-field-label'),
      field('Group trial', student.registered ? trial(student.group_trial_available) : '—', 'teacher-field-label'),
      field('Registered', student.registered ? 'Yes' : 'No', 'teacher-field-label'),
    );
    row.append(facts);
    return row;
  }));
  $('student-pagination').hidden = page === 1 && !hasMore;
  $('student-page').textContent = 'Page ' + page;
  $('student-previous').disabled = page === 1;
  $('student-next').disabled = !hasMore;
  directoryPage = page;
}

function studentLesson(lesson, upcoming) {
  const row = record(lessonTitle(lesson), lesson.starts_at);
  const actions = el('div', undefined, 'teacher-row-actions');
  if (lesson.kind === 'group') actions.append(link('Class roster', '#group/' + lesson.id));
  if (upcoming) actions.append(meetingLink(lesson.meeting_url));
  if (actions.childElementCount) row.append(actions);
  return row;
}

async function showStudent(authId, request) {
  $('student-record-status').textContent = 'Loading student…';
  $('student-record').replaceChildren();
  $('student-title').textContent = 'Student';
  const data = await api('admin-student', { params: { id: authId } });
  if (request !== viewRequest) return;
  const { student, credits, groupCredits, orders, ledger, attendance } = data;
  const { upcoming, past } = lessonTimeline(data);
  $('student-title').textContent = student.name?.trim() || student.email;
  $('student-record-status').textContent = [
    student.name?.trim() ? student.email : '',
    student.phone,
    student.registered ? (student.verified ? 'Registered' : 'Registered · Email unverified') : 'Not registered',
  ].filter(Boolean).join(' · ');
  const stats = el('dl', undefined, 'teacher-stats');
  stats.append(
    field('Next lesson', upcoming[0] ? lessonDate(upcoming[0].starts_at) : 'None scheduled'),
    field('Individual credits', String(credits)),
    field('Group trial', trial(!student.registered || groupCredits == null ? null : groupCredits > 0)),
  );

  const lessons = panel('Lessons');
  lessons.append(
    el('h3', 'Upcoming'), list(upcoming.map(lesson => studentLesson(lesson, true)), 'No upcoming lessons.'),
    el('h3', 'Past site bookings'), list(past.map(lesson => studentLesson(lesson, false)), 'No past site bookings.'),
    el('h3', 'Recorded attendance'), list(attendance.map(({ date, kind }) => {
      const row = el('li');
      row.append(el('strong', kind === 'group' ? 'Group lesson' : 'One-to-one lesson'), recordedDate(date));
      return row;
    }), 'No recorded attendance.'),
  );
  const payments = panel('Individual orders');
  payments.append(list(orders.map(order => {
    const label = order.offer_code === 'single' ? 'Individual lesson' : OFFERS[order.offer_code]?.label ?? 'Lesson order';
    const row = record(label, order.created_at);
    const status = [order.status.replaceAll('_', ' '), 'Lesson price ' + currency.format(order.expected_usd_cents / 100)];
    if (order.refunded_cents > 0) status.push('Refunded ' + currency.format(order.refunded_cents / 100));
    row.append(el('span', status.join(' · '), 'teacher-meta'));
    return row;
  }), 'No individual orders.'));
  const creditsPanel = panel('Individual credit history');
  const creditReasons = { purchase: 'Pack purchased', lesson: 'Credit used', refund: 'Refund', adjustment: 'Teacher adjustment' };
  creditsPanel.append(list(ledger.map(entry => {
    const row = record(creditReasons[entry.reason] ?? entry.reason.replaceAll('_', ' '), entry.created_at);
    row.append(el('strong', (entry.units > 0 ? '+' : '') + entry.units));
    return row;
  }), 'No credit activity.'));
  const columns = el('div', undefined, 'teacher-columns');
  const secondary = el('div', undefined, 'teacher-secondary');
  secondary.append(payments, creditsPanel);
  columns.append(lessons, secondary);
  const edit = el('button', 'Edit student', 'button button-outline');
  edit.type = 'button';
  edit.setAttribute('aria-haspopup', 'dialog');
  edit.onclick = () => openStudentForm(student, credits);
  $('student-record').append(edit, stats, columns);
}

async function showGroups(request) {
  $('group-list-status').textContent = 'Loading group classes…';
  const { groupsReady, classes } = await api('admin-groups');
  if (request !== viewRequest) return;
  $('group-form').hidden = !groupsReady;
  $('group-list-status').textContent = !groupsReady ? 'Group scheduling is still being connected.' : classes.length ? '' : 'No upcoming group classes.';
  $('admin-groups').replaceChildren(...classes.map(entry => {
    const row = record('English group class', entry.starts_at);
    const actions = el('div', undefined, 'teacher-row-actions');
    actions.append(el('span', entry.remaining + ' of ' + entry.capacity + ' seats open', 'teacher-meta'));
    actions.append(link('View roster', '#group/' + entry.id));
    row.append(actions);
    return row;
  }));
}

async function showRoster(classId, request) {
  $('group-roster-status').textContent = 'Loading class roster…';
  $('group-roster').replaceChildren();
  const group = await api('admin-group-roster', { params: { id: classId } });
  if (request !== viewRequest) return;
  $('group-roster-status').textContent = '';
  const heading = el('div', undefined, 'teacher-roster-header');
  const description = el('div');
  description.append(el('strong', lessonTitle({ ...group, kind: 'group' })), lessonDate(group.starts_at));
  heading.append(description);
  if (Date.parse(group.ends_at) > Date.now()) heading.append(meetingLink(group.meeting_url));
  const stats = el('dl', undefined, 'teacher-stats');
  stats.append(field('Confirmed', String(group.confirmed)), field('Pending payment', String(group.pending)), field('Seats open', String(group.capacity - group.confirmed - group.pending)));
  const roster = panel('Class reservations');
  roster.append(list(group.reservations.map(student => {
    const row = el('li');
    const status = student.status === 'pending' ? 'Pending payment' : student.free_trial ? 'Confirmed · Free trial' : 'Confirmed · Paid';
    row.append(person(student), el('span', status, 'teacher-meta'));
    return row;
  }), 'No reservations yet.'));
  roster.classList.add('teacher-roster-list');
  $('group-roster').append(heading, stats, roster);
}

const views = {
  students: { status: 'student-search-status', title: 'students-title', tab: 'students' },
  student: { status: 'student-record-status', title: 'student-title', tab: 'students' },
  groups: { status: 'group-list-status', title: 'groups-title', tab: 'groups' },
  group: { status: 'group-roster-status', title: 'group-title', tab: 'groups' },
  hours: { status: 'schedule-status', title: 'hours-title', tab: 'hours' },
  prices: { status: 'prices-status', title: 'prices-title', tab: 'prices' },
};
let viewRequest = 0;

async function showView(focus = false) {
  const [hash, id = ''] = location.hash.slice(1).split('/');
  const viewName = Object.hasOwn(views, hash) ? hash : 'students';
  const { status, title, tab } = views[viewName];
  const request = ++viewRequest;
  for (const view of Object.keys(views)) $(view).hidden = view !== viewName;
  for (const nav of document.querySelectorAll('.teacher-nav a')) {
    if (nav.hash === '#' + tab) nav.setAttribute('aria-current', 'location');
    else nav.removeAttribute('aria-current');
  }
  if (focus) $(title).focus();
  try {
    if (viewName === 'students') await showStudents(request);
    else if (viewName === 'student') await showStudent(id, request);
    else if (viewName === 'groups') await showGroups(request);
    else if (viewName === 'group') await showRoster(id, request);
  } catch (error) {
    if (request === viewRequest) readError(error, status);
  }
}

$('student-search').addEventListener('submit', event => {
  event.preventDefault();
  directoryPage = 1;
  showView();
});
$('student-filter').addEventListener('change', () => {
  directoryPage = 1;
  showView();
});
$('student-previous').onclick = () => { directoryPage -= 1; showView(); };
$('student-next').onclick = () => { directoryPage += 1; showView(); };

const studentDialog = $('student-dialog');
const studentForm = $('student-form');
let studentEditId;
let studentOperationId;

function openStudentForm(student = {}, credits = 0) {
  studentForm.reset();
  studentEditId = student.id;
  studentOperationId = crypto.randomUUID();
  $('student-lesson-rows').replaceChildren();
  $('student-dialog-title').textContent = studentEditId ? 'Edit student' : 'Add student';
  $('student-name').value = student.name ?? '';
  $('student-email').value = student.email ?? '';
  $('student-phone').value = student.phone ?? '';
  $('student-credits').min = studentEditId ? Math.max(-32767, -credits) : 0;
  $('student-credit-label').textContent = studentEditId ? 'Individual credit adjustment' : 'Starting individual credits';
  $('student-credit-note').textContent = studentEditId ? `Current balance ${credits}. Enter a positive or negative amount to adjust it.` : '';
  $('student-save').textContent = studentEditId ? 'Save changes' : 'Add student';
  $('student-save-status').textContent = '';
  studentDialog.showModal();
}

$('add-student').onclick = () => openStudentForm();
$('student-cancel').onclick = () => studentDialog.close();
studentDialog.oncancel = event => { if ($('student-save').disabled) event.preventDefault(); };
$('student-add-lesson').onclick = () => {
  const row = $('student-lesson-template').content.firstElementChild.cloneNode(true);
  const date = row.querySelector('input');
  date.max = new Intl.DateTimeFormat('en-CA', { timeZone: picker.zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  row.querySelector('button').onclick = () => {
    row.remove();
    $('student-add-lesson').focus();
  };
  $('student-lesson-rows').append(row);
  date.focus();
};
studentForm.onsubmit = async event => {
  event.preventDefault();
  const save = $('student-save');
  const cancel = $('student-cancel');
  const status = $('student-save-status');
  const body = {
    id: studentEditId,
    operationId: studentOperationId,
    name: $('student-name').value,
    email: $('student-email').value,
    phone: $('student-phone').value,
    credits: $('student-credits').valueAsNumber || 0,
    lessons: [...$('student-lesson-rows').children].map(row => ({
      date: row.querySelector('input').value,
      kind: row.querySelector('select').value,
    })).filter(lesson => lesson.date),
  };
  save.disabled = cancel.disabled = true;
  status.textContent = 'Saving student…';
  try {
    await api('admin-student', { body });
    studentDialog.close();
    if (!studentEditId) {
      $('student-query').value = body.name.trim();
      $('student-filter').value = 'all';
      directoryPage = 1;
    }
    await showView();
    if (!studentEditId) $('student-search-status').textContent = 'Student added.';
    else $('student-title').focus();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    save.disabled = cancel.disabled = false;
  }
};

function showPrices({ individualCents, groupCents }) {
  $('individual-price').value = (individualCents / 100).toFixed(2);
  $('group-price').value = (groupCents / 100).toFixed(2);
}

$('prices-form').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  $('prices-status').textContent = 'Saving prices…';
  try {
    const { prices } = await api('admin-prices', { body: {
      individualCents: Math.round($('individual-price').valueAsNumber * 100),
      groupCents: Math.round($('group-price').valueAsNumber * 100),
    } });
    showPrices(prices);
    $('prices-status').textContent = 'Prices saved.';
  } catch (error) {
    readError(error, 'prices-status');
  } finally {
    button.disabled = false;
  }
};

function clock(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}

function parseClock(value) {
  if (!/^\d{2}:\d{2}$/.test(value ?? '')) throw new Error('Use times such as 17:00.');
  const [hour, minute] = value.split(':').map(Number);
  if (hour > 23 || minute > 59) throw new Error('Use times between 00:00 and 23:59.');
  return hour * 60 + minute;
}

$('connect-google').onclick = async () => {
  try {
    location.assign((await api('admin-google', { body: {} })).url);
  } catch (error) {
    readError(error, 'connection-status');
  }
};

$('schedule-form').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    const windows = $('schedule-windows').value.split('\n').filter(line => line.trim()).map(line => {
      const [day, start, end] = line.split(',').map(part => part.trim());
      const dayIndex = dayNames.indexOf(day);
      if (dayIndex < 0) throw new Error('Use a day such as Tue or Fri.');
      return { day: dayIndex, start: parseClock(start), end: parseClock(end) };
    });
    await api('admin-schedule', { body: {
      timeZone: $('schedule-zone').value, noticeHours: Number($('schedule-notice').value), windows,
    } });
    $('schedule-status').textContent = 'Teaching hours saved.';
  } catch (error) {
    readError(error, 'schedule-status');
  } finally {
    button.disabled = false;
  }
};

function updateGroupMode() {
  const repeats = $('group-mode').value === 'weekdays';
  $('group-repeat').hidden = !repeats;
  $('group-single').hidden = repeats;
  $('group-start').required = !repeats;
  $('group-monday').required = repeats;
  $('group-weeks').required = repeats;
}
$('group-mode').onchange = updateGroupMode;
updateGroupMode();

$('group-form').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    const mode = $('group-mode').value;
    const timing = mode === 'weekdays'
      ? { firstMonday: $('group-monday').value, weeks: Number($('group-weeks').value) }
      : { start: new Date($('group-start').value).toISOString() };
    const result = await api('admin-group', { body: {
      mode,
      ...timing,
      subject: 'english',
      minutes: Number($('group-minutes').value),
      capacity: Number($('group-capacity').value),
      meetingUrl: $('group-meeting').value,
    } });
    $('group-skipped').replaceChildren(...result.skipped.map(slot => {
      const row = el('li', slot.label + ' · ');
      row.append(lessonDate(slot.start));
      return row;
    }));
    $('group-status').textContent = result.scheduled + (result.scheduled === 1 ? ' class scheduled.' : ' classes scheduled.') +
      (result.skipped.length ? ' ' + result.skipped.length + ' skipped because of conflicts or existing classes.' : '');
    if (!$('groups').hidden) await showView();
  } catch (error) {
    readError(error, 'group-status');
  } finally {
    button.disabled = false;
  }
};

try {
  const data = await api('admin');
  showPrices(data.prices ?? DEFAULT_PRICES);
  const schedule = data.schedule;
  if (schedule) {
    $('schedule-zone').value = schedule.timeZone;
    $('schedule-notice').value = schedule.noticeHours;
    $('schedule-windows').value = schedule.windows.map(window =>
      [dayNames[window.day], clock(window.start), clock(window.end)].join(', ')
    ).join('\n');
  }
  $('setup-status').textContent = data.missing.length ? 'Deployment settings still needed: ' + data.missing.join(', ') :
    data.calendarReady ? 'Google Calendar connected.' : 'Connect Google Calendar to open availability.';
  $('teacher-access').hidden = true;
  $('admin-controls').hidden = false;
  window.addEventListener('hashchange', () => showView(true));
  await showView();
} catch (error) {
  readError(error, 'admin-status');
}
