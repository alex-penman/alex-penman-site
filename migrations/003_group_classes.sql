CREATE TABLE IF NOT EXISTS teacher_booking.group_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL CHECK (subject IN ('english', 'latin')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
  capacity integer NOT NULL CHECK (capacity BETWEEN 2 AND 50),
  meeting_url text NOT NULL
);
CREATE INDEX IF NOT EXISTS group_classes_start ON teacher_booking.group_classes(starts_at);

CREATE TABLE IF NOT EXISTS teacher_booking.group_seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES teacher_booking.group_classes(id),
  student_id uuid NOT NULL REFERENCES teacher_booking.students(id),
  free_trial boolean NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'expired')),
  stripe_session_id text UNIQUE,
  stripe_checkout_url text,
  CHECK (NOT free_trial OR (status = 'confirmed' AND stripe_session_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS group_seats_one_active_per_class
  ON teacher_booking.group_seats(class_id, student_id) WHERE status IN ('pending', 'confirmed');
CREATE UNIQUE INDEX IF NOT EXISTS group_seats_one_free_class
  ON teacher_booking.group_seats(student_id) WHERE free_trial;
