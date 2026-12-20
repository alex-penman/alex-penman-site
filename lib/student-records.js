import { AppError, OWNER_EMAIL } from './config.js';
import { database, transaction } from './db.js';

export const isUuid = value => typeof value === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
export const studentFilter = "lower(u.email) <> $1 AND u.role IS DISTINCT FROM 'anonymous'";

// Include registered students who have yet to make a booking.
export const directory = `
  SELECT u.id::text AS id, u.id AS auth_id, s.id AS student_id,
         coalesce(p.name, u.name) AS name, coalesce(p.email, u.email) AS email,
         p.phone, u."emailVerified" AS verified, true AS registered
  FROM neon_auth."user" u
  LEFT JOIN teacher_booking.students s ON s.auth_subject = u.id::text
  LEFT JOIN teacher_booking.student_profiles p ON p.student_id = s.id
  WHERE ${studentFilter}
  UNION ALL
  SELECT s.id::text, NULL, s.id, p.name, p.email, p.phone, NULL, false
  FROM teacher_booking.student_profiles p
  JOIN teacher_booking.students s ON s.id = p.student_id
  WHERE s.auth_subject LIKE 'manual:%'`;

function contact(value, max, label) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > max) throw new AppError('Enter a valid ' + label + '.');
  return value.trim() || null;
}

export function studentInput(input, now = Date.now()) {
  const { id, operationId, name, email, phone, credits, lessons = [] } = input ?? {};
  if (id != null && !isUuid(id)) throw new AppError('Student not found.', 404);
  if (!isUuid(operationId)) throw new AppError('Close the form and try again.');
  const displayName = contact(name, 120, 'name');
  if (!displayName) throw new AppError('Enter the student’s name.');
  const address = contact(email, 254, 'email address')?.toLowerCase() ?? null;
  if (address && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address === OWNER_EMAIL)) {
    throw new AppError('Enter a valid student email address.');
  }
  const number = contact(phone, 40, 'phone number');
  const units = credits ?? 0;
  if (!Number.isInteger(units) || units > 32767 || units < (id ? -32767 : 0)) {
    throw new AppError('Enter a valid whole number of credits.');
  }
  const latestDay = new Date(now + 14 * 3600000).toISOString().slice(0, 10);
  if (!Array.isArray(lessons) || lessons.length > 100) throw new AppError('Record up to 100 lessons at a time.');
  for (const lesson of lessons) {
    const { date, kind } = lesson ?? {};
    const parsed = new Date(date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date ||
        date > latestDay || date < '0001-01-01' || !['individual', 'group'].includes(kind)) {
      throw new AppError('Enter a valid date and type for every past lesson.');
    }
  }
  return { id, operationId, name: displayName, email: address, phone: number, units, lessons };
}

export async function bookingStudent(user) {
  const getStudent = client => client.query('SELECT id FROM teacher_booking.students WHERE auth_subject=$1', [user.id]);
  const existing = (await getStudent(database())).rows[0];
  if (existing || !user.verified) return existing?.id ?? null;
  return transaction(async client => {
    await client.query('SELECT pg_advisory_xact_lock(74813840)');
    const linked = (await getStudent(client)).rows[0];
    if (linked) return linked.id;
    // Verification proves the account owns the email entered by the teacher.
    const manual = await client.query(
      `UPDATE teacher_booking.students s SET auth_subject=$1
       FROM teacher_booking.student_profiles p
       WHERE p.student_id=s.id AND s.auth_subject LIKE 'manual:%' AND lower(p.email)=lower($2)
       RETURNING s.id`,
      [user.id, user.email],
    );
    if (manual.rowCount) return manual.rows[0].id;
    return (await client.query('INSERT INTO teacher_booking.students(auth_subject) VALUES($1) RETURNING id', [user.id])).rows[0].id;
  });
}

export async function saveStudent(input) {
  const student = studentInput(input);
  const operation = 'student-record:' + student.operationId;
  return transaction(async client => {
    await client.query('SELECT pg_advisory_xact_lock(74813840)');
    const receipt = await client.query('SELECT value FROM teacher_booking.settings WHERE key=$1', [operation]);
    if (receipt.rowCount) return receipt.rows[0].value;

    const found = student.id ? (await client.query(
      `SELECT * FROM (${directory}) d WHERE id=$2 OR student_id::text=$2 LIMIT 1`,
      [OWNER_EMAIL, student.id],
    )).rows[0] : null;
    if (student.id && !found) throw new AppError('Student not found.', 404);
    const matching = student.email ? (await client.query(
      `SELECT u.id FROM neon_auth."user" u WHERE ${studentFilter} AND lower(u.email)=$2 LIMIT 1`,
      [OWNER_EMAIL, student.email],
    )).rows[0] : null;
    if (found && matching && matching.id !== found.auth_id) {
      throw new AppError('That email belongs to another site account. Open that student’s record instead.', 409);
    }
    const authId = found?.auth_id ?? matching?.id ?? null;

    const match = student.email ? (await client.query(
      'SELECT student_id FROM teacher_booking.student_profiles WHERE lower(email)=$1',
      [student.email],
    )).rows[0] : null;
    if (match && match.student_id !== found?.student_id) {
      throw new AppError('That email is already in the directory. Open that student’s record instead.', 409);
    }

    let studentId = found?.student_id;
    if (!studentId && authId) {
      const registered = await client.query(
        'INSERT INTO teacher_booking.students(auth_subject) VALUES($1) ON CONFLICT(auth_subject) DO UPDATE SET auth_subject=excluded.auth_subject RETURNING id',
        [authId],
      );
      studentId = registered.rows[0].id;
      const profile = await client.query('SELECT 1 FROM teacher_booking.student_profiles WHERE student_id=$1', [studentId]);
      if (!found && profile.rowCount) throw new AppError('That student already has a directory record.', 409);
    }
    if (!studentId) {
      const created = await client.query('INSERT INTO teacher_booking.students(auth_subject) VALUES($1) RETURNING id', ['manual:' + student.operationId]);
      studentId = created.rows[0].id;
    }

    await client.query(
      `INSERT INTO teacher_booking.student_profiles(student_id,name,email,phone) VALUES($1,$2,$3,$4)
       ON CONFLICT(student_id) DO UPDATE SET name=excluded.name,email=excluded.email,phone=excluded.phone`,
      [studentId, student.name, student.email, student.phone],
    );
    if (student.units) {
      if (student.units < 0) {
        const { rows: [balance] } = await client.query(
          'SELECT coalesce(sum(units),0)::integer AS credits FROM teacher_booking.credit_ledger WHERE student_id=$1',
          [studentId],
        );
        if (balance.credits + student.units < 0) throw new AppError('The adjustment would leave a negative credit balance.');
      }
      await client.query(
        "INSERT INTO teacher_booking.credit_ledger(student_id,units,reason,source_key) VALUES($1,$2,'adjustment',$3)",
        [studentId, student.units, operation],
      );
    }
    if (student.lessons.length) {
      await client.query(
        `INSERT INTO teacher_booking.student_attendance(student_id,lesson_date,lesson_kind)
         SELECT $1, date, kind FROM jsonb_to_recordset($2::jsonb) AS attendance(date date, kind text)`,
        [studentId, JSON.stringify(student.lessons)],
      );
    }
    const result = { id: authId ?? studentId };
    await client.query('INSERT INTO teacher_booking.settings(key,value) VALUES($1,$2)', [operation, JSON.stringify(result)]);
    return result;
  });
}
