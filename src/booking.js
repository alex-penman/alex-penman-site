import { createAuthClient } from '@neon/auth';
import { AUTH_URL, OFFERS, OWNER_EMAIL } from '../lib/config.js';
const auth = createAuthClient(AUTH_URL);
const root = document.getElementById('booking');
const teacherSignIn = new URLSearchParams(location.search).get('teacher') === 'signin';
const $ = id => document.getElementById(id);
let groups = null;
let user = null, details = null, config = null, offer = 'intro', subject = 'english', selected = null, week = 0, busy = false;
const format = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function say(message) { $('booking-status').textContent = message; }
function requireSignIn(message = 'Please sign in again.') {
  user = null;
  details = null;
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
    if (!token) throw requireSignIn();
    headers['X-Booking-Authorization'] = 'Bearer ' + token;
  }
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch('/api/booking?action=' + action, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json();
  if (needsSession && r.status === 401) throw requireSignIn(data.error);
  if (!r.ok) throw new Error(data.error || 'Please try again.');
  return data;
}
const paymentReceived = new URLSearchParams(location.search).get('payment') === 'received';
root.innerHTML = `
<div class="booking-head"><h2>Book a class</h2><button id="account-button" type="button" hidden>Sign in</button></div>
<div id="account-summary" class="account-summary" hidden></div>
<div class="subject-buttons" role="group" aria-label="Lesson language">
  <button data-subject="english" aria-pressed="true">English</button>
  <button data-subject="latin" aria-pressed="false">Latin</button>
</div>
<div class="calendar-toolbar"><label>Individual lesson <select id="lesson-offer"><option value="intro">15-minute intro · US$2</option><option value="single">60-minute lesson · US$20</option></select></label><p class="booking-note">Groups · First free, then US$10</p></div>
<p id="individual-unavailable" class="booking-note" role="status">Checking availability…</p>
<section id="schedule-panel" hidden aria-labelledby="calendar-title">
<div class="schedule-heading"><div><h3 id="calendar-title">Weekly calendar</h3><p class="booking-note" id="timezone"></p></div><div><button id="previous-week" aria-label="Previous week">‹</button> <button id="next-week" aria-label="Next week">›</button></div></div>
<ul class="cal-key"><li class="cal-open">Individual available</li><li class="cal-group">Group seats open</li><li class="cal-full">Group full</li></ul>
<div class="calendar-scroll" tabindex="0" aria-label="Weekly booking calendar"><table id="weekly-calendar" class="weekly-calendar" aria-labelledby="calendar-title"></table></div>
<p class="booking-note" id="calendar-status" role="status"></p></section>
<div id="individual-booking"><div class="booking-checkout" id="booking-checkout" hidden><div><strong id="selection-summary"></strong><p class="booking-note" id="tax-note"></p></div><div class="checkout-buttons"><button id="redeem-credit" hidden>Use 1 credit</button><button id="pay-button" class="primary">Sign in to book</button></div></div>
</div>
<details id="lesson-packs" hidden><summary>Individual lesson packs</summary><div class="pack-options"><button data-pack="five">5 lessons · US$90</button> <button data-pack="ten">10 lessons · US$170</button></div></details>
<p id="booking-status" class="booking-status" role="status" aria-live="polite"></p><div id="my-lessons"></div>
<dialog id="signin-dialog"><form id="signin-form"><button type="button" id="close-signin" class="dialog-close" aria-label="Close sign in">×</button><h2 id="auth-heading">Welcome back</h2><label id="name-label" hidden>Your name<input id="auth-name" autocomplete="name"></label><label>Email<input id="auth-email" type="email" autocomplete="email" required></label><label id="password-label">Password<input id="auth-password" type="password" autocomplete="current-password" minlength="8" required></label><label id="otp-label" hidden>Verification code<input id="auth-otp" autocomplete="one-time-code" inputmode="numeric"></label><p id="auth-error" role="alert"></p><button class="primary" id="auth-submit">Sign in</button><button type="button" id="auth-toggle">Create an account</button><button type="button" id="forgot-password">Forgot password?</button></form></dialog>`;
let authMode = 'signin';
function authView(mode) { authMode=mode; $('name-label').hidden=mode!=='signup'; $('password-label').hidden=['verify','reset'].includes(mode); $('auth-password').required=!['verify','reset'].includes(mode); $('otp-label').hidden=!['verify','resetConfirm'].includes(mode); $('auth-otp').required=['verify','resetConfirm'].includes(mode); $('auth-heading').textContent=({signin:'Welcome back',signup:'Create your account',verify:'Verify your email',reset:'Reset your password',resetConfirm:'Choose a new password'})[mode]; $('auth-submit').textContent=({signin:'Sign in',signup:'Create account',verify:'Verify email',reset:'Send reset code',resetConfirm:'Save new password'})[mode]; $('auth-toggle').textContent=mode==='signup'?'Already have an account?':'Create an account'; $('auth-error').textContent=''; }
$('account-button').onclick=async()=>{ if(user){await auth.signOut();user=null;details=null;render();return;}authView('signin');$('signin-dialog').showModal();};
$('close-signin').onclick=()=>$('signin-dialog').close();
$('auth-toggle').onclick=()=>authView(authMode==='signup'?'signin':'signup');
$('forgot-password').onclick=()=>authView('reset');
$('signin-form').onsubmit=async e=>{
  e.preventDefault();$('auth-submit').disabled=true;$('auth-error').textContent='';
  try {
    const email=$('auth-email').value.trim(),password=$('auth-password').value;
    let result;
    if(authMode==='signup') result=await auth.signUp.email({email,password,name:$('auth-name').value.trim()||email.split('@')[0]});
    else if(authMode==='verify') result=await auth.emailOtp.verifyEmail({email,otp:$('auth-otp').value.trim()});
    else if(authMode==='reset') { result=await auth.emailOtp.sendVerificationOtp({email,type:'forget-password'}); if(result.error)throw new Error(result.error.message); authView('resetConfirm'); $('auth-password').value=''; $('auth-password').autocomplete='new-password'; $('auth-error').textContent='Enter the code from your email and a new password.'; return; }
    else if(authMode==='resetConfirm'){result=await auth.emailOtp.resetPassword({email,otp:$('auth-otp').value.trim(),password});if(result.error)throw new Error(result.error.message);authView('signin');$('auth-error').textContent='Password saved. You can sign in now.';return;}
    else result=await auth.signIn.email({email,password});
    if(result.error)throw new Error(result.error.message);
    const session=await auth.getSession();user=session.data?.user;
    if(user&&!user.emailVerified){const sent=await auth.emailOtp.sendVerificationOtp({email:user.email,type:'email-verification'});if(sent.error)throw new Error(sent.error.message);authView('verify');$('auth-error').textContent='Check your inbox for the verification code.';return;}
    if (teacherSignIn && user?.emailVerified && user.email.toLowerCase() === OWNER_EMAIL) {
      location.assign('/admin.html');
      return;
    }
    $('signin-dialog').close();await loadAccount();
  }catch(error){$('auth-error').textContent=error.message;}finally{$('auth-submit').disabled=false;}
};
async function loadAccount(){try{if(user)details=await api('account');}catch(e){say(e.message);}render();}
let calendar = null;
let calendarMessage = '';
const timeOnly = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayOnly = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function dayAt(index) {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + week * 7 + index);
  return day;
}

function render(){
  const o=OFFERS[offer],pack=o.credits>0;
  $('account-button').textContent=user?'Sign out':'Sign in';
  $('account-summary').hidden=!user;$('account-summary').textContent=user?`${user.name||user.email} · ${details?.credits??'—'} lesson credits`:'';
  document.querySelectorAll('[data-subject]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.subject===subject)));
  const intro = $('lesson-offer').querySelector('option[value="intro"]');
  intro.disabled = !!details?.introUsed;
  if (intro.disabled && $('lesson-offer').value === 'intro') {
    $('lesson-offer').value = 'single';
    if (offer === 'intro') offer = 'single';
    if (calendar) queueMicrotask(loadTimes);
  }
  const ready = config?.ready === true;
  $('account-button').hidden = !ready && !teacherSignIn;
  $('individual-unavailable').hidden = ready;
  $('individual-unavailable').textContent = config ? 'Online booking opens soon.' : 'Checking availability…';
  $('schedule-panel').hidden = config?.ready === false;
  $('lesson-packs').hidden = !ready;
  $('booking-checkout').hidden = !ready || (!pack && !selected);
  renderCalendar();
  $('selection-summary').textContent=`${o.label} · US$${o.cents/100}${pack?'':` · ${subject==='latin'?'Latin':'English'}`}`;
  $('tax-note').textContent=config?.tax?'Applicable tax is calculated at checkout.':'Prices in US dollars.';
  $('pay-button').textContent=user?`Continue to payment · US$${o.cents/100}`:'Sign in to book';
  $('pay-button').disabled=busy||(!!user&&(!config?.ready||(!pack&&!selected)));
  $('redeem-credit').hidden=offer!=='single'||!(details?.credits>0);
  $('redeem-credit').disabled=busy||!selected||!config?.ready;
  $('previous-week').disabled=week===0;$('next-week').disabled=week>=3;
  const lessons = $('my-lessons');
  lessons.replaceChildren();
  const individual = (details?.bookings ?? []).map(entry => ({ ...entry, kind: 'lesson' }));
  const group = (details?.groupBookings ?? []).map(entry => ({ ...entry, kind: 'group class' }));
  const all = [...individual, ...group];
  if (all.length) {
    const title = document.createElement('h3');
    title.textContent = 'Your classes and lessons';
    lessons.append(title);
    for (const entry of all) {
      const row = document.createElement('p');
      row.textContent = `${entry.subject === 'latin' ? 'Latin' : 'English'} ${entry.kind} · ${format.format(new Date(entry.starts_at))}`;
      if (entry.meeting_url) {
        const link = document.createElement('a');
        link.href = entry.meeting_url;
        link.textContent = 'Join ' + entry.kind;
        link.rel = 'noopener';
        link.target = '_blank';
        row.append(' · ', link);
      }
      lessons.append(row);
    }
  }
}
function calendarEntry(entry, when) {
  const group = entry.kind === 'group' || entry.kind === 'full';
  const blocked = entry.kind === 'blocked';
  const row = document.createElement(blocked || entry.kind === 'full' ? 'span' : 'button');
  row.className = 'calendar-entry cal-' + entry.kind;
  if (blocked) {
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', 'Unavailable · ' + when);
    return row;
  }
  if (!group) {
    row.textContent = entry.exactTime ? entry.exactTime + ' · Individual' : 'Individual';
    row.setAttribute('aria-label', 'Individual · ' + when);
    row.setAttribute('aria-pressed', String(selected?.start === entry.start));
    row.disabled = busy || !config?.ready;
    row.onclick = () => {
      offer = $('lesson-offer').value;
      selected = entry;
      render();
      $('pay-button').focus();
    };
    return row;
  }

  const booked = details?.groupBookings?.some(booking => booking.id === entry.id);
  const free = details?.groupTrialUsed === false;
  const status = booked ? 'Booked' : entry.kind === 'full' ? 'Full' :
    entry.remaining + (entry.remaining === 1 ? ' seat left' : ' seats left');
  const price = !booked && entry.kind !== 'full' && user && details ? (free ? ' · Free' : ' · US$10') : '';
  row.textContent = (entry.exactTime ? entry.exactTime + ' · ' : '') + 'Group · ' + status + price;
  if (entry.kind === 'group') {
    row.setAttribute('aria-label', row.textContent + ' · ' + when);
    row.disabled = !config?.ready || !!booked || busy || (!!user && !details);
    row.onclick = () => bookGroup(entry.id, free);
  }
  return row;
}

function renderCalendar() {
  const grid = $('weekly-calendar');
  const days = Array.from({ length: 8 }, (_, index) => +dayAt(index));
  $('calendar-title').textContent = dayOnly.format(days[0]) + ' – ' + dayOnly.format(days[6]);
  $('calendar-status').textContent = calendarMessage;
  grid.replaceChildren();
  if (config?.ready === false) return;

  const heading = grid.createTHead().insertRow();
  for (const label of ['Time', ...days.slice(0, 7).map(day => dayOnly.format(day))]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    heading.append(cell);
  }

  const entries = [
    ...(calendar?.slots ?? []).map(slot => ({ ...slot, kind: 'open' })),
    ...(calendar?.blocked ?? []).map(slot => ({ ...slot, kind: 'blocked' })),
    ...(groups ?? []).filter(group => group.subject === subject)
      .map(group => ({ ...group, start: group.starts_at, kind: group.remaining > 0 ? 'group' : 'full' }))
  ];
  const rows = new Map();
  for (const entry of entries) {
    const date = new Date(entry.start);
    const day = days.findIndex((start, index) => +date >= start && +date < days[index + 1]);
    if (day < 0) continue;
    const offset = date.getMinutes() % 30;
    const minute = date.getHours() * 60 + date.getMinutes() - offset;
    const rowTime = new Date(date);
    rowTime.setMinutes(date.getMinutes() - offset);
    if (!rows.has(minute)) rows.set(minute, { time: timeOnly.format(rowTime), columns: Array.from({ length: 7 }, () => []) });
    rows.get(minute).columns[day].push({ ...entry, exactTime: offset ? timeOnly.format(date) : '' });
  }

  const body = grid.createTBody();
  for (const [, { time, columns }] of [...rows].sort(([a], [b]) => a - b)) {
    const line = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = time;
    line.append(label);
    for (const [day, items] of columns.entries()) {
      const cell = line.insertCell();
      const group = items.some(item => item.kind === 'group' || item.kind === 'full');
      if (group) cell.className = 'group-time';
      for (const item of items) {
        if (item.kind === 'blocked' && group) continue;
        cell.append(calendarEntry(item, dayOnly.format(days[day]) + ' ' + (item.exactTime || time)));
      }
    }
  }
  if (!rows.size && calendar && groups && !calendarMessage) {
    $('calendar-status').textContent = 'No classes or individual openings this week.';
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
    const result = await api('group-book', { classId, useTrial });
    if (result.url) {
      location.assign(result.url);
      return;
    }
    await loadAccount();
    await loadGroups();
    say('Your seat is confirmed. Find the Meet link under Your classes and lessons.');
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
    const result = await api('calendar&start=' + encodeURIComponent(dayAt(0).toISOString()) + '&offer=' + $('lesson-offer').value);
    if (request !== timesRequest) return;
    calendar = result;
    calendarMessage = '';
  } catch (error) {
    if (request !== timesRequest) return;
    calendarMessage = error.message;
  }
  render();
}
$('lesson-offer').onchange = () => { offer = $('lesson-offer').value; loadTimes(); };
root.addEventListener('click', event => {
  const language = event.target.closest('[data-subject]');
  const pack = event.target.closest('[data-pack]');
  if (language) { subject = language.dataset.subject; render(); }
  if (pack) {
    offer = pack.dataset.pack;
    selected = null;
    render();
    $('pay-button').focus();
  }
});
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
    const data = await api(useCredit ? 'redeem' : 'checkout', { offer, subject, start: selected?.start });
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
$('timezone').textContent='Times shown in '+Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' ');
const calendarLoads = Promise.all([loadTimes(), loadGroups()]);
try{config=await api('config');}catch{config={ready:false,tax:false};}
render();
if (config.ready || teacherSignIn) {
  try { const session = await auth.getSession(); user = session.data?.user || null; } catch {}
}
if (teacherSignIn && user?.emailVerified && user.email.toLowerCase() === OWNER_EMAIL) {
  location.assign('/admin.html');
} else {
  await Promise.all([loadAccount(), calendarLoads]);
}
if(paymentReceived && config.ready){say('Checking your payment. Your credits or lesson will appear after confirmation.');let checks=0;const timer=setInterval(async()=>{await loadAccount();if(++checks>=12){clearInterval(timer);say('Check your lessons and credits above. If confirmation is still pending, contact Alex.');}},5000);}
if(user?.email?.toLowerCase()===OWNER_EMAIL){const link=document.createElement('a');link.href='/admin.html';link.textContent='Teacher settings';root.append(link);}
