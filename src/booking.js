import { createAuthClient } from '@neon/auth';
import { AUTH_URL, OFFERS, OWNER_EMAIL } from '../lib/config.js';
const auth = createAuthClient(AUTH_URL);
const root = document.getElementById('booking');
const teacherSignIn = new URLSearchParams(location.search).get('teacher') === 'signin';
const $ = id => document.getElementById(id);
let groups = null;
let sessionPending = true;
let user = null, details = null, config = null, offer = 'single', selected = null, week = 0, busy = false;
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
    <p><strong>One-to-one</strong> · 60 min · US$20</p>
    <p class="group-rate"><strong>Group lessons</strong> · First lesson free, then US$10</p>
  </div>
  <button id="account-button" type="button" hidden>Sign in</button>
</div>
<div id="account-summary" class="account-summary" tabindex="-1" hidden></div>
<p id="individual-unavailable" class="booking-note" role="status">Checking availability…</p>
<section id="schedule-panel" hidden aria-labelledby="calendar-title">
<div class="calendar-navigation">
  <div class="calendar-week">
    <button id="previous-week" aria-label="Previous week">‹</button>
    <h3 id="calendar-title">Weekly calendar</h3>
    <button id="next-week" aria-label="Next week">›</button>
  </div>
  <p class="booking-note" id="timezone"></p>
</div>
<div class="calendar-scroll" tabindex="0" aria-label="Weekly booking calendar">
  <div id="weekly-calendar" class="weekly-calendar"></div>
</div>
<p class="booking-note" id="calendar-status" role="status"></p></section>
<div id="individual-booking"><div class="booking-checkout" id="booking-checkout" hidden><div><strong id="selection-summary"></strong><p class="booking-note" id="tax-note"></p></div><div class="checkout-buttons"><button id="redeem-credit" hidden>Use 1 credit</button><button id="pay-button" class="primary">Sign in to book</button></div></div>
</div>
<p id="booking-status" class="booking-status" role="status" aria-live="polite"></p><div id="my-lessons"></div>
<dialog id="signin-dialog"><form id="signin-form"><button type="button" id="close-signin" class="dialog-close" aria-label="Close sign in">×</button><h2 id="auth-heading">Welcome back</h2><label id="name-label" hidden>Your name<input id="auth-name" autocomplete="name"></label><label id="email-label">Email<input id="auth-email" type="email" autocomplete="email" required></label><label id="password-label">Password<input id="auth-password" type="password" autocomplete="current-password" minlength="8" required></label><label id="otp-label" hidden>Verification code<input id="auth-otp" autocomplete="one-time-code" inputmode="numeric"></label><p id="auth-error" role="alert"></p><button class="primary" id="auth-submit">Sign in</button><button type="button" id="auth-toggle">Create an account</button><button type="button" id="forgot-password">Forgot password?</button></form></dialog>`;
let authMode = 'signin';
const verificationCallback = new URL(location.pathname, location.origin);
if (teacherSignIn) verificationCallback.searchParams.set('teacher', 'signin');
verificationCallback.searchParams.set('from', 'email-verification');
verificationCallback.hash = 'availability';
function authView(mode) { authMode=mode; $('name-label').hidden=mode!=='signup'; $('password-label').hidden=['verify','reset'].includes(mode); $('auth-password').required=!['verify','reset'].includes(mode); $('otp-label').hidden=mode!=='resetConfirm'; $('auth-otp').required=mode==='resetConfirm'; $('auth-heading').textContent=({signin:'Welcome back',signup:'Create your account',verify:'Check your inbox',reset:'Reset your password',resetConfirm:'Choose a new password'})[mode]; $('auth-submit').textContent=({signin:'Sign in',signup:'Create account',verify:'Back to sign in',reset:'Send reset code',resetConfirm:'Save new password'})[mode]; $('auth-toggle').textContent=mode==='signup'?'Already have an account?':'Create an account'; $('auth-error').textContent=mode==='verify'?'Click the verification link in your email to finish setting up your account.':''; $('email-label').hidden=mode==='verify'; $('auth-email').required=mode!=='verify'; $('auth-toggle').hidden=mode==='verify'; $('forgot-password').hidden=mode==='verify'; }
function openAccount(mode) {
  authView(mode);
  $('signin-dialog').showModal();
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
    headerAccount.open = false;
    render();
    $('header-signin').focus();
  } catch {
    say('Could not sign out. Please try again.');
  }
}
$('header-signout').onclick = signOut;
$('account-button').onclick = () => user ? signOut() : openAccount('signin');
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
    const session=await auth.getSession();user=session.data?.user;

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

const headerPhoto = $('header-photo');
headerPhoto.addEventListener('error', () => { headerPhoto.hidden = true; });
headerPhoto.addEventListener('load', () => { headerPhoto.hidden = false; });

function renderHeaderAccount() {
  $('header-guest').hidden = sessionPending || Boolean(user);
  $('header-credits').hidden = !user;
  $('header-group-credits').textContent = user ? details?.groupCredits ?? '—' : '—';
  $('header-individual-credits').textContent = user ? details?.credits ?? '—' : '—';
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

function render(){
  const o=OFFERS[offer],pack=o.credits>0;
  $('account-button').textContent=user?'Sign out':'Sign in';
  $('account-summary').hidden=!user;$('account-summary').textContent=user?`${user.name||user.email} · ${details?.credits??'—'} lesson credits`:'';
  const ready = config?.ready === true;
  renderHeaderAccount();
  $('account-button').hidden = sessionPending || (!ready && !teacherSignIn && !user);
  $('individual-unavailable').hidden = ready;
  $('individual-unavailable').textContent = config ? 'Online booking opens soon.' : 'Checking availability…';
  $('schedule-panel').hidden = config?.ready === false;
  $('booking-checkout').hidden = !ready || (!pack && !selected);
  renderCalendar();
  $('selection-summary').textContent=`${o.label} · US$${o.cents/100}${pack?'':` · English`}`;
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
  text.textContent = group ? (booked ? 'Booked · ' : 'Group · ') + seats + ' left' : 'Book';
  button.append(clock, text);
  button.disabled = booked || busy || !config?.ready || (group && !!user && !details);
  if (group) {
    const price = !booked && user && details ? (free ? ' · Free' : ' · US$10') : '';
    button.setAttribute('aria-label', (booked ? 'Group class booked' : 'Group class') + ' · ' + seats + ' left · ' + day + ' ' + time + price);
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
  const days = Array.from({ length: 8 }, (_, index) => +dayAt(index));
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
    const result = await api('group-book', { classId, useTrial });
    if (result.url) {
      location.assign(result.url);
      return;
    }
    await loadAccount();
    await loadGroups();
    say(result.emailSent ? 'Your seat is confirmed. Check your email for the class details.' : 'Your seat is confirmed. Find it under Your classes and lessons.');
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
    const result = await api('availability&start=' + encodeURIComponent(dayAt(0).toISOString()));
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
    const data = await api(useCredit ? 'redeem' : 'checkout', { offer, subject: 'english', start: selected?.start });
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
  location.assign('/admin.html');
} else {
  await Promise.all([loadAccount(), calendarLoads]);
}
if(paymentReceived && config.ready){say('Checking your payment. Your credits or lesson will appear after confirmation.');let checks=0;const timer=setInterval(async()=>{const previousGroups = details?.groupBookings?.length; await loadAccount(); if (checks === 0 || previousGroups !== details?.groupBookings?.length) await loadGroups(); if(++checks>=12){clearInterval(timer);say('Check your lessons and credits above. If confirmation is still pending, contact Alex.');}},5000);}
if(user?.email?.toLowerCase()===OWNER_EMAIL){const link=document.createElement('a');link.href='/admin.html';link.textContent='Teacher settings';root.append(link);}
