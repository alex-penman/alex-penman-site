import { calendarWeek, calendarZoneChoices, calendarZoneName, calendarZoneOffset, representativeZone } from './calendar-zone.js';
import { createAuthClient } from '@neon/auth';
import { AUTH_URL, DEFAULT_PRICES, LESSON_MINUTES, OFFERS, OWNER_EMAIL, formatUsd } from '../lib/config.js';
import { groupCalendarEvent, lessonDate, lessonTime, lessonTimeline, lessonTitle, meetUrl } from './lesson-view.js';
const auth = createAuthClient(AUTH_URL);
const root = document.getElementById('booking');
const teacherSignIn = new URLSearchParams(location.search).get('teacher') === 'signin';
const $ = id => document.getElementById(id);
let groups = null;
let sessionPending = true;
let user = null, details = null, config = null, offer = 'single', selected = null, week = 0, busy = false;
let accountError = '', accountRequest = 0;
function say(message) { $('booking-status').textContent = message; }
function requireSignIn(message = 'Please sign in again.') {
  user = null;
  details = null;
  accountError = '';
  return new Error(message);
}
async function api(action, body) {
  const headers = {};
  const needsSession = ['account', 'checkout', 'redeem', 'group-book'].includes(action);
  if (needsSession) {
    if (!user) throw requireSignIn();
    const session = await auth.getSession();
    const sessionToken = session.data?.session?.token;
    const signedToken = /^[\w-]+\.[\w-]+\.[\w-]+$/.test(sessionToken ?? '') ? sessionToken : undefined;
    const token = signedToken ?? (await auth.token()).data?.token;
    if (!token) throw action === 'account' ? new Error('Could not load your booking details.') : requireSignIn();
    headers['X-Booking-Authorization'] = 'Bearer ' + token;
  }
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch('/api/booking?action=' + action, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json();
  if (needsSession && action !== 'account' && r.status === 401) throw requireSignIn(data.error);
  if (!r.ok) throw new Error(data.error || 'Please try again.');
  return data;
}
const paymentReceived = new URLSearchParams(location.search).get('payment') === 'received';
root.innerHTML = `
<div class="booking-head">
  <div class="calendar-toolbar">
    <p><strong>One-to-one</strong> <span id="individual-rate"></span></p>
    <p class="group-rate"><strong>Group lessons</strong> <span id="group-rate"></span></p>
  </div>
</div>
<p id="individual-unavailable" class="booking-note" role="status">Checking availability…</p>
<section id="schedule-panel" hidden aria-labelledby="calendar-title">
<div class="calendar-navigation">
  <div class="calendar-week">
    <button id="previous-week" aria-label="Previous week">‹</button>
    <h3 id="calendar-title">Weekly calendar</h3>
    <button id="next-week" aria-label="Next week">›</button>
  </div>
  <button type="button" id="timezone" aria-haspopup="dialog"></button>
</div>
<div class="calendar-scroll" tabindex="0" aria-label="Weekly booking calendar">
  <div id="weekly-calendar" class="weekly-calendar"></div>
</div>
<p class="booking-note" id="calendar-status" role="status"></p></section>
<div id="individual-booking"><div class="booking-checkout" id="booking-checkout" hidden><div><strong id="selection-summary"></strong><p class="booking-note" id="tax-note"></p></div><div class="checkout-buttons"><button id="redeem-credit" hidden>Use 1 credit</button><button id="pay-button" class="primary">Sign in to book</button></div></div>
</div>
<p id="booking-status" class="booking-status" role="status" aria-live="polite"></p>
<dialog id="timezone-dialog" aria-labelledby="timezone-heading">
  <div class="timezone-heading">
    <h2 id="timezone-heading">Calendar time zone</h2>
    <button type="button" id="timezone-cancel" aria-label="Close time zone picker">×</button>
  </div>
  <div id="timezone-device"></div>
  <label class="timezone-search">Find a city
    <input id="timezone-search" type="search" placeholder="e.g. Melbourne" autocomplete="off" autofocus>
  </label>
  <ul id="timezone-options" aria-label="Time zones"></ul>
  <p id="timezone-empty" role="status" hidden>No matching cities.</p>
  <p class="booking-note">GMT offsets are shown at the start of the displayed week.</p>
</dialog>
<dialog id="signin-dialog"><form id="signin-form"><button type="button" id="close-signin" class="dialog-close" aria-label="Close sign in">×</button><h2 id="auth-heading">Welcome back</h2><label id="name-label" hidden>Your name<input id="auth-name" autocomplete="name"></label><label id="email-label">Email<input id="auth-email" type="email" autocomplete="email" required></label><label id="password-label">Password<input id="auth-password" type="password" autocomplete="current-password" minlength="8" required></label><label id="otp-label" hidden>Verification code<input id="auth-otp" autocomplete="one-time-code" inputmode="numeric"></label><p id="auth-error" role="alert"></p><button class="primary" id="auth-submit">Sign in</button><button type="button" id="auth-toggle">Create an account</button><button type="button" id="forgot-password">Forgot password?</button></form></dialog>`;
let authMode = 'signin';
const verificationCallback = new URL(location.pathname, location.origin);
if (teacherSignIn) verificationCallback.searchParams.set('teacher', 'signin');
verificationCallback.searchParams.set('from', 'email-verification');
verificationCallback.hash = 'availability';
function authView(mode) { authMode=mode; $('name-label').hidden=mode!=='signup'; $('password-label').hidden=['verify','reset'].includes(mode); $('auth-password').required=!['verify','reset'].includes(mode); $('otp-label').hidden=mode!=='resetConfirm'; $('auth-otp').required=mode==='resetConfirm'; $('auth-heading').textContent=({signin:'Welcome back',signup:'Create your account',verify:'Check your inbox',reset:'Reset your password',resetConfirm:'Choose a new password'})[mode]; $('auth-submit').textContent=({signin:'Sign in',signup:'Create account',verify:'Back to sign in',reset:'Send reset code',resetConfirm:'Save new password'})[mode]; $('auth-toggle').textContent=mode==='signup'?'Already have an account?':'Create an account'; $('auth-error').textContent=mode==='verify'?'Click the verification link in your email to finish setting up your account.':''; $('email-label').hidden=mode==='verify'; $('auth-email').required=mode!=='verify'; $('auth-toggle').hidden=mode==='verify'; $('forgot-password').hidden=mode==='verify'; }
function openAccount(mode) {
  authView(mode);
  if (!$('signin-dialog').open) $('signin-dialog').showModal();
}
function scrollToLessonAnchor() {
  if (user && location.hash === '#my-lessons') $('my-lessons').scrollIntoView();
}
$('header-signin').onclick = () => openAccount('signin');
$('header-signup').onclick = () => openAccount('signup');

const headerAccount = $('header-account');
async function signOut() {
  try {
    const result = await auth.signOut();
    if (result.error) throw new Error(result.error.message);
    user = null;
    details = null;
    accountError = '';
    headerAccount.open = false;
    render();
    $('header-signin').focus();
  } catch {
    say('Could not sign out. Please try again.');
  }
}
$('header-signout').onclick = signOut;
$('header-my-lessons').onclick = () => {
  headerAccount.open = false;
  $('my-lessons-title').focus({ preventScroll: true });
};
$('my-lessons-retry').onclick = () => loadAccount();
document.addEventListener('click', event => {
  if (headerAccount.open && !headerAccount.contains(event.target)) headerAccount.open = false;
});
headerAccount.addEventListener('keydown', event => {
  if (event.key === 'Escape' && headerAccount.open) {
    headerAccount.open = false;
    $('header-profile').focus();
  }
});
$('close-signin').onclick=()=>$('signin-dialog').close();
$('auth-toggle').onclick=()=>authView(authMode==='signup'?'signin':'signup');
$('forgot-password').onclick=()=>authView('reset');
$('signin-form').onsubmit=async e=>{
  e.preventDefault();
  if (authMode === 'verify') { authView('signin'); return; }
  $('auth-submit').disabled=true;$('auth-error').textContent='';
  try {
    const email=$('auth-email').value.trim(),password=$('auth-password').value;
    let result;
    if(authMode==='signup') result=await auth.signUp.email({email,password,name:$('auth-name').value.trim()||email.split('@')[0],callbackURL:verificationCallback.href});
    else if(authMode==='reset') { result=await auth.emailOtp.sendVerificationOtp({email,type:'forget-password'}); if(result.error)throw new Error(result.error.message); authView('resetConfirm'); $('auth-password').value=''; $('auth-password').autocomplete='new-password'; $('auth-error').textContent='Enter the code from your email and a new password.'; return; }
    else if(authMode==='resetConfirm'){result=await auth.emailOtp.resetPassword({email,otp:$('auth-otp').value.trim(),password});if(result.error)throw new Error(result.error.message);authView('signin');$('auth-error').textContent='Password saved. You can sign in now.';return;}
    else result=await auth.signIn.email({email,password,callbackURL:verificationCallback.href});
    if (result.error?.code === 'EMAIL_NOT_VERIFIED') { authView('verify'); return; }
    if(result.error)throw new Error(result.error.message);
    if (authMode === 'signup' && !result.data?.user?.emailVerified) { authView('verify'); return; }
    const session = await auth.getSession();
    if (user?.id !== session.data?.user?.id) {
      details = null;
      accountError = '';
    }
    user = session.data?.user ?? null;

    if (teacherSignIn && user?.emailVerified && user.email.toLowerCase() === OWNER_EMAIL) {
      location.assign('/admin.html#students');
      return;
    }
    $('signin-dialog').close();
    render();
    await loadAccount();
    scrollToLessonAnchor();
  }catch(error){$('auth-error').textContent=error.message;}finally{$('auth-submit').disabled=false;}
};
async function loadAccount() {
  const request = ++accountRequest;
  const authId = user?.id;
  if (!authId) return;
  try {
    const result = await api('account');
    if (request !== accountRequest || user?.id !== authId) return;
    details = result;
    accountError = '';
  } catch (error) {
    if (request !== accountRequest || user?.id !== authId) return;
    accountError = error.message;
  }
  render();
}
let calendar = null;
let calendarMessage = '';
const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
let preferredZone = null;
try {
  const saved = localStorage.getItem('teacherAlexCalendarZone');
  if (saved) {
    new Intl.DateTimeFormat(undefined, { timeZone: saved });
    preferredZone = representativeZone(saved);
  }
} catch {}
let calendarZone = preferredZone ?? browserZone;
let timeOnly, dayOnly;

function updateCalendarZone() {
  timeOnly = new Intl.DateTimeFormat(undefined, { timeZone: calendarZone, hour: 'numeric', minute: '2-digit' });
  dayOnly = new Intl.DateTimeFormat(undefined, { timeZone: calendarZone, weekday: 'short', month: 'short', day: 'numeric' });
}

const zoneDialog = $('timezone-dialog');
const zoneSearch = $('timezone-search');

function chooseCalendarZone(zone) {
  preferredZone = zone;
  zoneDialog.close();
  try {
    if (zone) localStorage.setItem('teacherAlexCalendarZone', zone);
    else localStorage.removeItem('teacherAlexCalendarZone');
  } catch {}
  const nextZone = zone ?? browserZone;
  if (nextZone === calendarZone) return;
  calendarZone = nextZone;
  updateCalendarZone();
  loadTimes();
}

function zoneOption(zone, date) {
  const button = document.createElement('button');
  const name = document.createElement('span');
  const offset = document.createElement('span');
  const city = calendarZoneName(zone ?? browserZone);
  button.type = 'button';
  button.className = 'timezone-option';
  name.textContent = zone ? city : 'Use device time zone';
  offset.className = 'timezone-offset';
  offset.textContent = calendarZoneOffset(zone ?? browserZone, date);
  if (!zone) {
    const detail = document.createElement('small');
    detail.textContent = city;
    name.append(detail);
  }
  if (zone === preferredZone) {
    button.setAttribute('aria-current', 'true');
  }
  button.append(name, offset);
  button.onclick = () => chooseCalendarZone(zone);
  return button;
}

function renderZoneOptions() {
  const date = calendarWeek(calendarZone, week)[0];
  const options = calendarZoneChoices(zoneSearch.value, preferredZone).map(zone => {
    const item = document.createElement('li');
    item.append(zoneOption(zone, date));
    return item;
  });
  $('timezone-options').replaceChildren(...options);
  $('timezone-options').scrollTop = 0;
  $('timezone-empty').hidden = options.length > 0;
}

$('timezone').onclick = () => {
  zoneSearch.value = '';
  $('timezone-device').replaceChildren(zoneOption(null, calendarWeek(calendarZone, week)[0]));
  renderZoneOptions();
  zoneDialog.showModal();
};
zoneSearch.oninput = renderZoneOptions;
zoneSearch.onkeydown = event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  zoneDialog.close();
};
$('timezone-cancel').onclick = () => zoneDialog.close();

const headerPhoto = $('header-photo');
headerPhoto.addEventListener('error', () => { headerPhoto.hidden = true; });
headerPhoto.addEventListener('load', () => { headerPhoto.hidden = false; });

function renderHeaderAccount() {
  $('header-guest').hidden = sessionPending || Boolean(user);
  $('header-credits').hidden = !user;
  $('header-group-credits').textContent = user ? details?.groupCredits ?? '—' : '—';
  $('header-individual-credits').textContent = user ? details?.credits ?? '—' : '—';
  $('header-teacher').hidden = !user?.emailVerified || user.email.toLowerCase() !== OWNER_EMAIL;
  headerAccount.hidden = !user;
  if (!user) headerAccount.open = false;
  const profile = $('header-profile');

  const name = user?.name?.trim();
  profile.setAttribute('aria-label', name ? 'Account for ' + name : 'My account');
  const words = (name || user?.email?.split('@')[0] || '?').split(/\s+/);
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words.at(-1))[0] : '';
  $('header-initials').textContent = (first + last).toLocaleUpperCase();

  let photo = null;
  if (user?.image) {
    try {
      const url = new URL(user.image, location.origin);
      if (url.protocol === 'https:' || url.origin === location.origin) photo = url.href;
    } catch {
      // An invalid profile URL leaves the initials visible.
    }
  }
  if (headerPhoto.getAttribute('src') === photo) return;
  headerPhoto.hidden = true;
  if (photo) headerPhoto.src = photo;
  else headerPhoto.removeAttribute('src');
}

function lessonRow(lesson, next = false, join = true) {
  const row = document.createElement(next ? 'article' : 'li');
  row.className = next ? 'my-lesson-next' : 'my-lesson-row';
  const text = document.createElement('div');
  if (next) {
    const label = document.createElement('p');
    label.className = 'my-lessons-meta';
    label.textContent = 'Next up';
    text.append(label);
  }
  const title = document.createElement(next ? 'h3' : 'strong');
  title.textContent = lessonTitle(lesson);
  text.append(title, lessonDate(lesson.starts_at));
  row.append(text);

  if (join) {
    const url = meetUrl(lesson.meeting_url);
    if (url) {
      const actions = document.createElement('div');
      actions.className = 'my-lesson-actions';
      const link = document.createElement('a');
      link.className = 'button ' + (next ? 'button-dark' : 'button-outline');
      link.href = url;
      link.textContent = 'Join on Google Meet';
      link.rel = 'noopener';
      link.target = '_blank';
      actions.append(link);
      if (lesson.kind === 'group') {
        const calendar = document.createElement('a');
        calendar.className = 'button button-outline';
        calendar.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(groupCalendarEvent(lesson, url));
        calendar.download = 'teacher-alex-group-class.ics';
        calendar.textContent = 'Add to calendar';
        actions.append(calendar);
      }
      row.append(actions);
    } else {
      const note = document.createElement('span');
      note.className = 'my-lessons-meta';
      note.textContent = lesson.meeting_url?.startsWith('https://example.invalid/') ? 'Test class · No live room' : 'Meet link pending';
      row.append(note);
    }
  }
  return row;
}

let shownLessonsUser, shownLessonsDetails, shownLessonsError;
function renderMyLessons() {
  if (shownLessonsUser === user && shownLessonsDetails === details && shownLessonsError === accountError) return;
  shownLessonsUser = user;
  shownLessonsDetails = details;
  shownLessonsError = accountError;
  const section = $('my-lessons');
  const hidden = !user;
  if (section.hidden !== hidden) section.hidden = hidden;
  $('nav-my-lessons').hidden = !user;
  const { upcoming, past } = user && details ? lessonTimeline(details) : { upcoming: [], past: [] };
  const [next, ...otherLessons] = upcoming;
  $('my-lessons-status').textContent = !user ? '' : accountError || (!details ? 'Loading your lessons…' : next ? '' : 'No upcoming lessons.');
  $('my-lessons-retry').hidden = !user || !accountError;
  const zone = $('my-lessons-zone');
  zone.hidden = !next && !past.length;
  zone.textContent = 'Times shown in ' + lessonTime.resolvedOptions().timeZone.replaceAll('_', ' ');
  $('my-next-lesson').replaceChildren(...(next ? [lessonRow(next, true)] : []));
  $('my-upcoming-lessons').hidden = !otherLessons.length;
  $('my-upcoming-list').replaceChildren(...otherLessons.map(lesson => lessonRow(lesson)));
  $('my-past-lessons').hidden = !past.length;
  $('my-past-list').replaceChildren(...past.map(lesson => lessonRow(lesson, false, false)));
}

function render(){
  const o=config?.offers?.[offer] ?? OFFERS[offer],pack=o.credits>0;
  const ready = config?.ready === true;
  renderHeaderAccount();
  renderMyLessons();
  $('individual-unavailable').hidden = ready;
  $('individual-unavailable').textContent = config ? 'Online booking opens soon.' : 'Checking availability…';
  $('schedule-panel').hidden = config?.ready === false;
  $('booking-checkout').hidden = !ready || (!pack && !selected);
  renderCalendar();
  $('selection-summary').textContent=`${o.label} · ${formatUsd(o.cents)}${pack?'':` · English`}`;
  $('tax-note').textContent=config?.tax?'Applicable tax is calculated at checkout.':'Prices in US dollars.';
  $('pay-button').textContent=user?`Continue to payment · ${formatUsd(o.cents)}`:'Sign in to book';
  $('pay-button').disabled=busy||(!!user&&(!config?.ready||(!pack&&!selected)));
  $('redeem-credit').hidden=offer!=='single'||!(details?.credits>0);
  $('redeem-credit').disabled=busy||!selected||!config?.ready;
  $('previous-week').disabled=week===0;$('next-week').disabled=week>=3;
}
function calendarEntry(entry, day) {
  const group = entry.kind === 'group';
  const booked = group && entry.booked;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'calendar-entry ' + (group ? 'cal-group' : 'cal-open');
  const time = timeOnly.format(new Date(entry.start));
  const clock = document.createElement('strong');
  clock.textContent = time;
  const text = document.createElement('span');
  const free = details?.groupTrialUsed === false;
  const seats = group ? entry.remaining + (entry.remaining === 1 ? ' seat' : ' seats') : '';
  text.textContent = group ? (booked ? 'Booked' : 'Group') : 'Book';
  button.append(clock, text);
  button.disabled = booked || busy || !config?.ready || (group && !!user && !details);
  if (group) {
    const minutes = Math.round((Date.parse(entry.ends_at) - Date.parse(entry.starts_at)) / 60_000);
    const price = !booked && user && details ? (free ? ' · Free' : ' · ' + formatUsd(config?.prices?.groupCents ?? DEFAULT_PRICES.groupCents)) : '';
    const remaining = document.createElement('span');
    remaining.className = 'calendar-seats';
    remaining.textContent = seats + ' left';
    button.append(remaining);
    const label = (booked ? 'Group class booked' : 'Group class') + ' · ' + seats + ' left · ' + day + ' ' + time + ` · ${minutes} min` + price;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.onclick = () => {
      if (free && user && !window.confirm('Use your free group class credit for ' + day + ' at ' + time + '?')) return;
      bookGroup(entry.id, free);
    };
  } else {
    button.setAttribute('aria-label', 'Book one-to-one lesson · ' + day + ' ' + time);
    button.setAttribute('aria-pressed', String(selected?.start === entry.start));
    button.onclick = () => {
      offer = 'single';
      selected = entry;
      render();
      $('pay-button').focus();
    };
  }
  return button;
}

function renderCalendar() {
  const grid = $('weekly-calendar');
  const days = calendarWeek(calendarZone, week);
  const offset = calendarZoneOffset(calendarZone, days[0]);
  $('timezone').textContent = calendarZoneName(calendarZone) + ' · ' + offset;
  $('timezone').setAttribute('aria-label', 'Calendar time zone: ' + $('timezone').textContent);
  $('calendar-title').textContent = dayOnly.format(days[0]) + ' – ' + dayOnly.format(days[6]);
  $('calendar-status').textContent = calendarMessage;
  grid.replaceChildren();
  if (config?.ready === false) return;

  const bookedGroups = new Set((details?.groupBookings ?? []).map(booking => booking.id));
  const entries = [
    ...(calendar?.slots ?? []).map(slot => ({ ...slot, kind: 'open' })),
    ...(groups ?? []).filter(group => group.remaining > 0 || bookedGroups.has(group.id))
      .map(group => ({ ...group, start: group.starts_at, kind: 'group', booked: bookedGroups.has(group.id) }))
  ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

  let hasOpenings = false;
  for (let index = 0; index < 7; index += 1) {
    const column = document.createElement('section');
    const day = dayOnly.format(days[index]);
    const title = document.createElement('h4');
    title.textContent = day;
    column.append(title);
    for (const entry of entries) {
      const start = Date.parse(entry.start);
      if (start < days[index] || start >= days[index + 1]) continue;
      column.append(calendarEntry(entry, day));
      hasOpenings = true;
    }
    if (column.childElementCount === 1 && calendar && groups && !calendarMessage) {
      column.classList.add('calendar-day-empty');
      const note = document.createElement('p');
      note.className = 'calendar-empty';
      note.textContent = 'No times';
      column.append(note);
    }
    grid.append(column);
  }
  if (!hasOpenings && calendar && groups && !calendarMessage) {
    $('calendar-status').textContent = 'No bookable times this week.';
  }
}

async function loadGroups() {
  if (config?.ready === false) return;
  try { groups = (await api('group-classes')).classes; }
  catch {
    say('Group classes could not load. Refresh the page to try again.');
    return;
  }
  renderCalendar();
}

async function bookGroup(classId, useTrial) {
  if (!user) {
    authView('signin');
    $('signin-dialog').showModal();
    return;
  }
  busy = true;
  render();
  try {
    const result = await api('group-book', { classId, useTrial, expectedCents: config.prices?.groupCents });
    if (result.url) {
      location.assign(result.url);
      return;
    }
    await loadAccount();
    await loadGroups();
    say(result.emailSent ? 'Your seat is confirmed. Check your email or open My lessons.' : 'Your seat is confirmed. Find it in My lessons.');
  } catch (error) {
    say(error.message);
    if (!user) {
      authView('signin');
      $('auth-error').textContent = error.message;
      $('signin-dialog').showModal();
    } else {
      await loadAccount();
      await loadGroups();
    }
  } finally {
    busy = false;
    render();
  }
}

let timesRequest=0;
async function loadTimes() {
  const request = ++timesRequest;
  selected = null;
  calendar = null;
  calendarMessage = 'Checking individual availability…';
  render();
  if (config?.ready === false) return;
  try {
    const days = calendarWeek(calendarZone, week);
    const query = new URLSearchParams({ start: new Date(days[0]).toISOString(), end: new Date(days[7]).toISOString() });
    const result = await api('availability&' + query);
    if (request !== timesRequest) return;
    calendar = result;
    calendarMessage = '';
  } catch (error) {
    if (request !== timesRequest) return;
    calendarMessage = error.message;
  }
  render();
}
$('previous-week').onclick=()=>{week--;loadTimes();};$('next-week').onclick=()=>{week++;loadTimes();};
async function purchase(useCredit) {
  if (!user) {
    authView('signin');
    $('signin-dialog').showModal();
    return;
  }
  busy = true;
  render();
  say(useCredit ? 'Confirming your lesson…' : 'Opening secure checkout…');
  try {
    const data = await api(useCredit ? 'redeem' : 'checkout', {
      offer, subject: 'english', start: selected?.start, expectedCents: config.offers?.[offer]?.cents,
    });
    if (data.url) {
      location.assign(data.url);
    } else {
      say('Your lesson is confirmed. Check your calendar invitation.');
      await loadAccount();
      await loadTimes();
    }
  } catch (error) {
    say(error.message);
    if (!user) {
      authView('signin');
      $('auth-error').textContent = error.message;
      $('signin-dialog').showModal();
    }
  } finally {
    busy = false;
    render();
  }
}
$('pay-button').onclick=()=>purchase(false);$('redeem-credit').onclick=()=>purchase(true);
updateCalendarZone();
const calendarLoads = Promise.all([loadTimes(), loadGroups()]);
try {
  config = await api('config');
  const prices = config.prices ?? DEFAULT_PRICES;
  const individual = formatUsd(prices.individualCents);
  const group = formatUsd(prices.groupCents);
  $('intro-individual-price').textContent = individual;
  $('intro-group-price').textContent = group;
  $('intro-rates').hidden = false;
  $('individual-rate').textContent = `· ${LESSON_MINUTES} min · ${individual}`;
  $('group-rate').textContent = `· ${LESSON_MINUTES} min · First lesson free, then ${group}`;
} catch { config = { ready: false, tax: false }; }
render();
try { const session = await auth.getSession(); user = session.data?.user || null; } catch {}
sessionPending = false;
render();
const returnUrl = new URL(location.href);
if (returnUrl.searchParams.get('from') === 'email-verification') {
  returnUrl.searchParams.delete('from');
  history.replaceState(history.state, '', returnUrl);
  if (!user) {
    openAccount('signin');
    $('auth-error').textContent = 'Sign in with your email and password to continue.';
  }
}
if (teacherSignIn && user?.emailVerified && user.email.toLowerCase() === OWNER_EMAIL) {
  location.assign('/admin.html#students');
} else {
  if (teacherSignIn || (location.hash === '#my-lessons' && !user)) openAccount('signin');
  await Promise.all([loadAccount(), calendarLoads]);
  scrollToLessonAnchor();
}
if(paymentReceived && config.ready){say('Checking your payment. Your credits or lesson will appear after confirmation.');let checks=0;const timer=setInterval(async()=>{const previousGroups = details?.groupBookings?.length; await loadAccount(); if (checks === 0 || previousGroups !== details?.groupBookings?.length) await loadGroups(); if(++checks>=12){clearInterval(timer);say('Check your lessons and credits above. If confirmation is still pending, contact Alex.');}},5000);}
