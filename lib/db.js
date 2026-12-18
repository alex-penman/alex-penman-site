import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { requireEnv } from './config.js';
let pool;
export function database() {
  if (!pool) { pool = new pg.Pool({ connectionString: requireEnv('DATABASE_URL'), max: 5, connectionTimeoutMillis: 10000, idleTimeoutMillis: 10000 }); attachDatabasePool(pool); }
  return pool;
}
export async function transaction(fn) {
  const client = await database().connect();
  try { await client.query('BEGIN'); const result = await fn(client); await client.query('COMMIT'); return result; }
  catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
export async function setting(key, client = database()) { const r = await client.query('SELECT value FROM teacher_booking.settings WHERE key=$1', [key]); return r.rows[0]?.value; }
export async function saveSetting(key, value) { await database().query('INSERT INTO teacher_booking.settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, JSON.stringify(value)]); }
