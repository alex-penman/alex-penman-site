import { AppError, OWNER_EMAIL } from './config.js';
import { account } from './booking.js';
import { database } from './db.js';
import { groupAccount, groupStorageReady } from './groups.js';
import { directory, isUuid } from './student-records.js';

const pageSize = 25;
export async function teacherStudents(input) {
  const search = typeof input.search === 'string' ? input.search.trim().slice(0, 120) : '';
  const filter = ['upcoming', 'unbooked'].includes(input.filter) ? input.filter : 'all';
  const requestedPage = Number(input.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 ? Math.min(requestedPage, 10000) : 1;
  const groupsReady = await groupStorageReady();
  const { rows } = await database().query(
    `WITH students_page AS (
       SELECT d.*, lessons.next_lesson_at, lessons.last_lesson_at, attendance.last_recorded_on
       FROM (${directory}) d
       LEFT JOIN LATERAL (
         SELECT max(lesson_date)::text AS last_recorded_on
         FROM teacher_booking.student_attendance WHERE student_id = d.student_id
       ) attendance ON true
       LEFT JOIN LATERAL (
         SELECT min(starts_at) FILTER (WHERE ends_at > now() AND status = 'confirmed') AS next_lesson_at,
                max(starts_at) FILTER (WHERE ends_at <= now() OR status = 'completed') AS last_lesson_at
         FROM (
           SELECT starts_at, ends_at, status FROM teacher_booking.bookings
           WHERE student_id = d.student_id AND status IN ('confirmed', 'completed')
           ${groupsReady ? `UNION ALL SELECT c.starts_at, c.ends_at, gs.status
             FROM teacher_booking.group_seats gs JOIN teacher_booking.group_classes c ON c.id = gs.class_id
             WHERE gs.student_id = d.student_id AND gs.status = 'confirmed'` : ''}
         ) lessons_for_student
       ) lessons ON true
       WHERE ($2 = '' OR strpos(lower(coalesce(d.name, '')), lower($2)) > 0
                  OR strpos(lower(coalesce(d.email, '')), lower($2)) > 0
                  OR strpos(coalesce(d.phone, ''), $2) > 0)
         AND ($3 = 'all'
            OR ($3 = 'upcoming' AND lessons.next_lesson_at IS NOT NULL)
            OR ($3 = 'unbooked' AND lessons.next_lesson_at IS NULL AND lessons.last_lesson_at IS NULL AND attendance.last_recorded_on IS NULL))
       ORDER BY lower(coalesce(nullif(d.name, ''), d.email)), lower(d.email), d.id
       LIMIT $4 OFFSET $5
     )
     SELECT id, auth_id, name, email, phone, verified, registered, next_lesson_at, last_lesson_at, last_recorded_on,
            (SELECT coalesce(sum(units), 0)::integer FROM teacher_booking.credit_ledger
             WHERE student_id = students_page.student_id) AS credits,
            ${groupsReady ? `NOT EXISTS (SELECT 1 FROM teacher_booking.group_seats
              WHERE student_id = students_page.student_id AND free_trial) AND registered` : 'NULL::boolean'} AS group_trial_available
     FROM students_page
     ORDER BY lower(coalesce(nullif(name, ''), email)), lower(email), id`,
    [OWNER_EMAIL, search, filter, pageSize + 1, (page - 1) * pageSize]
  );
  return { students: rows.slice(0, pageSize), page, hasMore: rows.length > pageSize };
}

export async function teacherStudent(id) {
  if (!isUuid(id)) throw new AppError('Student not found.', 404);
  const { rows: [identity] } = await database().query(
    `SELECT * FROM (${directory}) d WHERE id=$2 OR student_id::text=$2 LIMIT 1`,
    [OWNER_EMAIL, id]
  );
  if (!identity) throw new AppError('Student not found.', 404);
  const { student_id: studentId, ...student } = identity;
  const [lessons, groups, ledger, attendance] = await Promise.all([
    account({ studentId }),
    groupAccount(studentId),
    database().query(
      'SELECT units, reason, created_at FROM teacher_booking.credit_ledger WHERE student_id = $1 ORDER BY created_at DESC, id DESC LIMIT 25',
      [studentId]
    ),
    database().query(
      'SELECT lesson_date::text AS date, lesson_kind AS kind FROM teacher_booking.student_attendance WHERE student_id=$1 ORDER BY lesson_date DESC, id DESC',
      [studentId]
    ),
  ]);
  return { student, ...lessons, ...groups, ledger: ledger.rows, attendance: attendance.rows };
}

export async function teacherGroupRoster(classId) {
  if (!isUuid(classId) || !(await groupStorageReady())) throw new AppError('Group class not found.', 404);
  const { rows: [group] } = await database().query(
    `SELECT c.id, c.subject, c.starts_at, c.ends_at, c.capacity, c.meeting_url,
            count(gs.id) FILTER (WHERE gs.status = 'confirmed')::integer AS confirmed,
            count(gs.id) FILTER (WHERE gs.status = 'pending')::integer AS pending,
            coalesce(jsonb_agg(
              jsonb_build_object('auth_id', u.id, 'name', u.name, 'email', u.email, 'status', gs.status, 'free_trial', gs.free_trial)
              ORDER BY gs.status, lower(coalesce(u.name, u.email)), gs.id
            ) FILTER (WHERE gs.id IS NOT NULL), '[]'::jsonb) AS reservations
     FROM teacher_booking.group_classes c
     LEFT JOIN teacher_booking.group_seats gs ON gs.class_id = c.id AND gs.status IN ('confirmed', 'pending')
     LEFT JOIN teacher_booking.students s ON s.id = gs.student_id
     LEFT JOIN neon_auth."user" u ON u.id::text = s.auth_subject
     WHERE c.id = $1
     GROUP BY c.id`,
    [classId]
  );
  if (!group) throw new AppError('Group class not found.', 404);
  return group;
}
