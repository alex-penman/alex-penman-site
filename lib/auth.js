import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AUTH_URL, OWNER_EMAIL, AppError } from './config.js';
import { database } from './db.js';
const jwks = createRemoteJWKSet(new URL(AUTH_URL + '/.well-known/jwks.json'));
export async function authenticate(req, { admin = false, verified = true } = {}) {
  const token = (req.headers['x-booking-authorization'] ?? req.headers.authorization)?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new AppError('Please sign in to continue.', 401);
  let payload;
  try { ({ payload } = await jwtVerify(token, jwks, { issuer: new URL(AUTH_URL).origin, algorithms: ['EdDSA'] })); }
  catch { throw new AppError('Your session has expired. Please sign in again.', 401); }
  if (!payload.sub || payload.role === 'anonymous') throw new AppError('Please sign in to continue.', 401);
  const result = await database().query('SELECT id, email, name, "emailVerified" AS verified FROM neon_auth."user" WHERE id=$1', [payload.sub]);
  const user = result.rows[0];
  if (!user) throw new AppError('Please sign in again.', 401);
  if (verified && !user.verified) throw new AppError('Verify your email before booking or purchasing lessons.', 403);
  if (admin) {
    if (!user.verified || user.email.toLowerCase() !== OWNER_EMAIL) throw new AppError('Teacher access only.', 403);
    return user;
  }
  const student = await database().query('INSERT INTO teacher_booking.students(auth_subject) VALUES($1) ON CONFLICT(auth_subject) DO UPDATE SET auth_subject=excluded.auth_subject RETURNING id', [user.id]);
  return { ...user, studentId: student.rows[0].id };
}
