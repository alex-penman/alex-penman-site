import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { APP_URL, PRIMARY_CALENDAR, BUSY_CALENDARS, OWNER_EMAIL, AppError, requireEnv } from './config.js';
import { database, setting, saveSetting } from './db.js';
const scopes = ['openid', 'email', 'https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/calendar.readonly'];
function cipherKey() { return Buffer.from(requireEnv('APP_ENCRYPTION_KEY'), 'base64'); }
function seal(text) { const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', cipherKey(), iv); const bytes = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]); return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString('base64'); }
function unseal(text) { const bytes = Buffer.from(text, 'base64'), cipher = createDecipheriv('aes-256-gcm', cipherKey(), bytes.subarray(0, 12)); cipher.setAuthTag(bytes.subarray(12, 28)); return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'); }
async function googleFetch(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new AppError('Google Calendar could not be reached. Please try again shortly.', 503);
  return r.json();
}
export async function calendarReady() { return !!(process.env.GOOGLE_REFRESH_TOKEN || await setting('google_refresh_token')); }
let cachedAccessToken;
async function accessToken() {
  const configuredToken = process.env.GOOGLE_REFRESH_TOKEN;
  const credential = configuredToken || await setting('google_refresh_token');
  if (cachedAccessToken?.credential === credential && cachedAccessToken.expiresAt > Date.now()) {
    return cachedAccessToken.token;
  }
  const refresh_token = configuredToken || (credential && unseal(credential));
  if (!refresh_token) throw new AppError('Online availability is being connected. Please check back shortly.', 503);
  const data = await googleFetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: requireEnv('GOOGLE_CLIENT_ID'), client_secret: requireEnv('GOOGLE_CLIENT_SECRET'), refresh_token, grant_type: 'refresh_token' }) });
  if (data.access_token && Number(data.expires_in) > 60) {
    cachedAccessToken = {
      credential,
      token: data.access_token,
      expiresAt: Date.now() + (Number(data.expires_in) - 60) * 1000
    };
  }
  return data.access_token;
}
export async function calendarRequest(path, { method = 'GET', body } = {}) {
  return googleFetch('https://www.googleapis.com/calendar/v3/' + path, { method, headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
}
export async function busyTimes(start, end) {
  const ids = (await setting('calendar_ids')) || BUSY_CALENDARS;
  const result = await calendarRequest('freeBusy', { method: 'POST', body: { timeMin: start, timeMax: end, items: ids.map(id => ({ id })) } });
  if (ids.some(id => !result.calendars?.[id] || result.calendars[id].errors?.length)) throw new AppError('A calendar could not be checked. Please try again later.', 503);
  return ids.flatMap(id => result.calendars[id].busy);
}
export const eventId = booking => 'ta' + booking.id.replaceAll('-', '');
export async function createLessonEvent(booking, user) {
  const path = 'calendars/' + encodeURIComponent(PRIMARY_CALENDAR) + '/events';
  // A stable event ID makes network/transaction retries safe.
  const token = await accessToken(), id = eventId(booking);
  const previous = await fetch('https://www.googleapis.com/calendar/v3/' + path + '/' + id, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(15000) });
  if (previous.ok) { const event = await previous.json(); if (event.status !== 'cancelled' && event.extendedProperties?.private?.bookingId === booking.id) return event; throw new AppError('This calendar event needs teacher review.', 409); }
  if (previous.status !== 404) throw new AppError('Calendar verification failed. Please try again.', 503);
  const busy = await busyTimes(new Date(booking.starts_at).toISOString(), new Date(booking.ends_at).toISOString());
  if (busy.length) throw new AppError('That time was just taken. Please choose another time.', 409);
  const r = await fetch('https://www.googleapis.com/calendar/v3/' + path + '?conferenceDataVersion=1&sendUpdates=all', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ id, summary: (booking.subject === 'latin' ? 'Latin' : 'English') + ' lesson with Alex Penman', start: { dateTime: new Date(booking.starts_at).toISOString() }, end: { dateTime: new Date(booking.ends_at).toISOString() }, attendees: [{ email: user.email }], conferenceData: { createRequest: { requestId: booking.id, conferenceSolutionKey: { type: 'hangoutsMeet' } } }, extendedProperties: { private: { bookingId: booking.id } } }) });
  if (!r.ok) throw new AppError('We could not confirm the calendar invitation. Please try again.', 503);
  return r.json();
}

export async function createGroupMeeting(group) {
  const id = 'tag' + group.id.replaceAll('-', '');
  const events = 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(PRIMARY_CALENDAR) + '/events';
  const headers = { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' };
  const request = (url, options = {}) => fetch(url, { ...options, headers, signal: AbortSignal.timeout(8000) });
  const eventUrl = events + '/' + id;
  let response = await request(eventUrl);
  if (response.status === 404) {
    response = await request(events + '?conferenceDataVersion=1&sendUpdates=none', {
      method: 'POST',
      body: JSON.stringify({
        id,
        summary: 'English group class with Alex Penman',
        start: { dateTime: new Date(group.starts_at).toISOString() },
        end: { dateTime: new Date(group.ends_at).toISOString() },
        conferenceData: { createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
        extendedProperties: { private: { teacherAlexGroupId: group.id } },
      }),
    });
    if (response.status === 409) response = await request(eventUrl);
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!response.ok) break;
    const event = await response.json();
    if (event.status === 'cancelled' || event.extendedProperties?.private?.teacherAlexGroupId !== group.id) break;
    const link = event.hangoutLink ?? event.conferenceData?.entryPoints?.find(point => point.entryPointType === 'video')?.uri;
    if (/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(link ?? '')) return link;
    const status = event.conferenceData?.createRequest?.status?.statusCode;
    if (status === 'failure' || attempt === 3) break;
    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    response = await request(eventUrl);
  }
  throw new AppError('Google Meet could not create the room. Please try again shortly.', 503);
}

export async function oauthStart(user) {
  requireEnv('APP_ENCRYPTION_KEY');
  const state = randomBytes(32).toString('hex');
  await database().query('INSERT INTO teacher_booking.oauth_states(nonce_hash,auth_subject,expires_at) VALUES($1,$2,now()+interval \'10 minutes\')', [createHash('sha256').update(state).digest('hex'), user.id]);
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: requireEnv('GOOGLE_CLIENT_ID'), redirect_uri: APP_URL() + '/api/google-callback', response_type: 'code', access_type: 'offline', prompt: 'consent', state, scope: scopes.join(' ') });
}
export async function oauthCallback(code, state) {
  if (!code || !state) throw new AppError('Google connection was cancelled.');
  const row = await database().query('DELETE FROM teacher_booking.oauth_states WHERE nonce_hash=$1 AND expires_at>now() RETURNING auth_subject', [createHash('sha256').update(state).digest('hex')]);
  if (!row.rowCount) throw new AppError('The Google connection link expired. Please start again.');
  const tokens = await googleFetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: requireEnv('GOOGLE_CLIENT_ID'), client_secret: requireEnv('GOOGLE_CLIENT_SECRET'), redirect_uri: APP_URL() + '/api/google-callback', grant_type: 'authorization_code' }) });
  const profile = await googleFetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + tokens.access_token } });
  if (!profile.email_verified || profile.email?.toLowerCase() !== OWNER_EMAIL) throw new AppError('Connect Alex’s teaching Google account.', 403);
  if (!tokens.refresh_token) throw new AppError('Google did not provide offline access. Please reconnect.');
  await saveSetting('google_refresh_token', seal(tokens.refresh_token));
}
