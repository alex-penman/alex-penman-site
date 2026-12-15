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
<div class="booking-columns">
  <section class="group-section" aria-labelledby="group-heading">
    <h3 id="group-heading">Group classes</h3>
    <dl class="group-prices">
      <div><dt>First group class</dt><dd>Free</dd></div>
      <div><dt>After your first class</dt><dd>$10 per class</dd></div>
    </dl>
    <details class="group-options">
      <summary class="primary booking-action">See group classes</summary>
      <p class="booking-note" id="group-availability" role="status"></p><ul id="group-classes" class="group-classes"></ul>
    </details>
  </section>
  <section aria-labelledby="individual-heading">
    <h3 id="individual-heading">Individual lessons</h3>
    <div class="offers" role="group" aria-label="Individual lesson options">
      ${Object.entries(OFFERS).map(([code, option]) => `
        <button class="offer" data-offer="${code}" aria-pressed="${code === 'intro'}">
          <span>${option.label}${code === 'intro' ? '<small>One per student</small>' : option.credits ? `<small>${option.credits} × 60 minutes</small>` : ''}</span>
          <strong>$${option.cents / 100}</strong>
        </button>`).join('')}
    </div>
    <button id="individual-options" class="primary booking-action" aria-controls="individual-booking" aria-expanded="false" hidden>See available times</button>
    <p id="individual-unavailable" class="booking-note" role="status">Checking booking availability…</p>
  </section>
</div>
<p class="booking-note booking-currency">Prices in USD</p>
<div id="individual-booking" hidden>
<div class="schedule-panel" id="schedule-panel">
<div id="schedule-controls" hidden>
<div class="schedule-heading"><h3>Choose a time</h3><div><button id="previous-week" aria-label="Previous week">‹</button><button id="next-week" aria-label="Next week">›</button></div></div>
<p class="booking-note" id="timezone"></p>
<div id="lesson-times" class="lesson-times" aria-live="polite"></div>
</div>
</div>
<div class="booking-checkout" id="booking-checkout" hidden><div><strong id="selection-summary"></strong><p class="booking-note" id="tax-note"></p></div><div class="checkout-buttons"><button id="redeem-credit" hidden>Use 1 credit</button><button id="pay-button" class="primary">Sign in to book</button></div></div>
</div>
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
const individualBooking = $('individual-booking');
const individualOptions = $('individual-options');
individualOptions.onclick = () => {
  individualBooking.hidden = !individualBooking.hidden;
  individualOptions.setAttribute('aria-expanded', String(!individualBooking.hidden));
  if (!individualBooking.hidden) {
    loadTimes();
    individualBooking.scrollIntoView({ block: 'nearest' });
  }
};
if (paymentReceived) {
  individualBooking.hidden = false;
  individualOptions.setAttribute('aria-expanded', 'true');
}

function render(){
  const o=OFFERS[offer],pack=o.credits>0;
  $('account-button').textContent=user?'Sign out':'Sign in';
  $('account-summary').hidden=!user;$('account-summary').textContent=user?`${user.name||user.email} · ${details?.credits??'—'} lesson credits`:'';
  document.querySelectorAll('[data-subject]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.subject===subject)));
  document.querySelectorAll('[data-offer]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.offer===offer));b.disabled=b.dataset.offer==='intro'&&details?.introUsed;});
  const ready = config?.ready === true;
  $('account-button').hidden = !ready && !teacherSignIn;
  individualOptions.hidden = !ready;
  individualOptions.textContent = pack ? 'Continue with pack' : 'See available times';
  $('individual-unavailable').hidden = ready;
  $('individual-unavailable').textContent = config ? 'Online booking opens soon.' : 'Checking booking availability…';
  renderGroups();
  $('schedule-panel').hidden = !ready || pack;
  $('schedule-controls').hidden = !ready;
  $('booking-checkout').hidden = !ready;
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
function renderGroups() {
  const list = $('group-classes');
  const note = $('group-availability');
  list.replaceChildren();
  const classes = groups?.filter(entry => entry.subject === subject) ?? [];
  if (!config?.ready || !classes.length) {
    note.textContent = groups === null && config?.ready ? 'Checking group classes…' : 'No upcoming group classes for this language.';
    return;
  }
  note.textContent = 'Times shown in ' + format.resolvedOptions().timeZone.replaceAll('_', ' ');
  for (const entry of classes) {
    const row = document.createElement('li');
    const time = document.createElement('strong');
    time.textContent = format.format(new Date(entry.starts_at));
    const duration = Math.round((Date.parse(entry.ends_at) - Date.parse(entry.starts_at)) / 60_000);
    const caption = document.createElement('span');
    caption.textContent = `${duration} min · ${entry.remaining} ${entry.remaining === 1 ? 'seat' : 'seats'} left`;
    const button = document.createElement('button');
    button.type = 'button';
    const booked = details?.groupBookings?.some(booking => booking.id === entry.id);
    const free = details?.groupTrialUsed === false;
    button.textContent = booked ? 'Seat booked' : entry.remaining <= 0 ? 'Full' :
      !user ? 'Sign in to book' : !details ? 'Checking account…' : free ? 'Book free class' : 'Book · US$10';
    button.disabled = !!booked || entry.remaining <= 0 || busy || (!!user && !details);
    button.onclick = () => bookGroup(entry.id, free);
    row.append(time, caption, button);
    list.append(row);
  }
}

async function loadGroups() {
  if (!config?.ready) return;
  try { groups = (await api('group-classes')).classes; }
  catch {
    $('group-availability').textContent = 'Group classes could not load. Refresh the page to try again.';
    return;
  }
  renderGroups();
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
async function loadTimes(){const request=++timesRequest;selected=null;render();if(individualBooking.hidden||!config?.ready||OFFERS[offer].credits)return;$('lesson-times').textContent='Checking availability…';try{const start=new Date();start.setUTCHours(0,0,0,0);start.setUTCDate(start.getUTCDate()+week*7);const data=await api('availability&start='+encodeURIComponent(start.toISOString())+'&offer='+offer);if(request!==timesRequest)return;$('lesson-times').replaceChildren();if(!data.slots.length)$('lesson-times').textContent='No lesson times are available this week.';for(const slot of data.slots){const button=document.createElement('button');button.textContent=format.format(new Date(slot.start));button.onclick=()=>{selected=slot;for(const el of $('lesson-times').children)el.setAttribute('aria-pressed',String(el===button));render();};button.setAttribute('aria-pressed','false');$('lesson-times').append(button);}}catch(e){if(request===timesRequest)$('lesson-times').textContent=e.message;}}
root.addEventListener('click',e=>{const s=e.target.closest('[data-subject]'),o=e.target.closest('[data-offer]');if(s){subject=s.dataset.subject;render();}if(o&&!o.disabled){offer=o.dataset.offer;loadTimes();}});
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
try{config=await api('config');}catch{config={ready:false,tax:false};}
render();
if (config.ready || teacherSignIn) {
  try { const session = await auth.getSession(); user = session.data?.user || null; } catch {}
}
if (teacherSignIn && user?.emailVerified && user.email.toLowerCase() === OWNER_EMAIL) {
  location.assign('/admin.html');
} else {
  await loadAccount();
  await Promise.all([loadTimes(), loadGroups()]);
}
if(paymentReceived && config.ready){say('Checking your payment. Your credits or lesson will appear after confirmation.');let checks=0;const timer=setInterval(async()=>{await loadAccount();if(++checks>=12){clearInterval(timer);say('Check your lessons and credits above. If confirmation is still pending, contact Alex.');}},5000);}
if(user?.email?.toLowerCase()===OWNER_EMAIL){const link=document.createElement('a');link.href='/admin.html';link.textContent='Teacher settings';root.append(link);}
