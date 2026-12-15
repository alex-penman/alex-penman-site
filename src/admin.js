import {createAuthClient} from '@neon/auth';
import {AUTH_URL} from '../lib/config.js';
const auth=createAuthClient(AUTH_URL),$=id=>document.getElementById(id);
async function api(action,body){const {data,error}=await auth.token();if(error||!data?.token)throw Error('Sign in on the lesson page using your teacher account, then return here.');const r=await fetch('/api/booking?action='+action,{method:body?'POST':'GET',headers:{'X-Booking-Authorization':'Bearer '+data.token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const value=await r.json();if(!r.ok)throw Error(value.error);return value;}
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
try{const data=await api('admin');$('admin-controls').hidden=false;$('admin-status').textContent='Teacher access verified.';$('setup-status').textContent=data.missing.length?'Deployment settings still needed: '+data.missing.join(', '):data.calendarReady?'Google Calendar connected.':'Connect Google Calendar to open availability.';const s=data.schedule;$('schedule-zone').value=s.timeZone;$('schedule-notice').value=s.noticeHours;$('schedule-windows').value=s.windows.map(w=>`${days[w.day]}, ${clock(w.start)}, ${clock(w.end)}`).join('\n');}catch(e){$('admin-status').textContent=e.message;}
$('connect-google').onclick=async()=>{try{location.assign((await api('admin-google',{})).url);}catch(e){$('admin-status').textContent=e.message;}};
$('schedule-form').onsubmit=async e=>{e.preventDefault();try{const windows=$('schedule-windows').value.split('\n').filter(s=>s.trim()).map(line=>{const [day,start,end]=line.split(',').map(s=>s.trim());const minutes=s=>{if(!/^\d{2}:\d{2}$/.test(s))throw Error('Use times such as 17:00.');const [h,m]=s.split(':').map(Number);if(h>23||m>59)throw Error('Use times between 00:00 and 23:59.');return h*60+m;};return{day:days.indexOf(day),start:minutes(start),end:minutes(end)};});await api('admin-schedule',{timeZone:$('schedule-zone').value,noticeHours:Number($('schedule-notice').value),windows});$('admin-status').textContent='Teaching hours saved.';}catch(error){$('admin-status').textContent=error.message;}};

const groupFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
async function showGroups() {
  const { groupsReady, classes } = await api('admin-groups');
  $('group-form').hidden = !groupsReady;
  $('admin-groups').replaceChildren(...classes.map(entry => {
    const item = document.createElement('li');
    const language = entry.subject === 'latin' ? 'Latin' : 'English';
    item.textContent = `${language} · ${groupFormat.format(new Date(entry.starts_at))} · ${entry.remaining} of ${entry.capacity} seats open`;
    return item;
  }));
}

$('group-zone').textContent = `Start times use your device time zone (${groupFormat.resolvedOptions().timeZone}).`;
$('group-form').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    await api('admin-group', {
      subject: $('group-subject').value,
      start: new Date($('group-start').value).toISOString(),
      minutes: Number($('group-minutes').value),
      capacity: Number($('group-capacity').value),
      meetingUrl: $('group-meeting').value
    });
    $('group-form').reset();
    await showGroups();
    $('group-status').textContent = 'Group class scheduled.';
  } catch (error) {
    $('group-status').textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

if (!$('admin-controls').hidden) {
  try { await showGroups(); }
  catch (error) { $('group-status').textContent = error.message; }
}
