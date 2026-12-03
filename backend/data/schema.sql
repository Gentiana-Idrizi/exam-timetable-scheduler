SET client_min_messages = warning;

BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(190) NOT NULL UNIQUE,
    full_name     VARCHAR(190),
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'student'
                  CHECK (role IN ('admin', 'staff', 'student')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT users_email_domain CHECK (
        email ILIKE '%@uni-pr.edu' OR email ILIKE '%@student.uni-pr.edu'
    )
);

CREATE TABLE IF NOT EXISTS import_batches (
    id           SERIAL PRIMARY KEY,
    source       VARCHAR(20)  NOT NULL CHECK (source IN ('csv', 'generator')),
    file_name    VARCHAR(255),
    students     INTEGER      NOT NULL DEFAULT 0,
    courses      INTEGER      NOT NULL DEFAULT 0,
    enrollments  INTEGER      NOT NULL DEFAULT 0,
    created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
    id           SERIAL PRIMARY KEY,
    student_code VARCHAR(50) NOT NULL UNIQUE,
    program      VARCHAR(20),
    year         SMALLINT
);

CREATE TABLE IF NOT EXISTS courses (
    id      SERIAL PRIMARY KEY,
    code    VARCHAR(50)  NOT NULL UNIQUE,
    name    VARCHAR(255) NOT NULL,
    program VARCHAR(20),
    year    SMALLINT
);

CREATE TABLE IF NOT EXISTS enrollments (
    batch_id   INTEGER NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    course_id  INTEGER NOT NULL REFERENCES courses(id)  ON DELETE CASCADE,
    PRIMARY KEY (batch_id, student_id, course_id)
);
CREATE INDEX IF NOT EXISTS enrollments_course_idx ON enrollments (course_id);

CREATE TABLE IF NOT EXISTS schedules (
    id           SERIAL PRIMARY KEY,
    batch_id     INTEGER     NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
    algorithm    VARCHAR(30) NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    num_slots    INTEGER     NOT NULL,
    time_ms      NUMERIC(12, 4),
    created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS schedules_one_published
    ON schedules (status) WHERE status = 'published';

CREATE TABLE IF NOT EXISTS schedule_slots (
    schedule_id INTEGER  NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
    slot_index  INTEGER  NOT NULL,
    exam_date   DATE     NOT NULL,
    exam_time   TIME     NOT NULL,
    PRIMARY KEY (schedule_id, slot_index)
);

CREATE TABLE IF NOT EXISTS schedule_assignments (
    schedule_id INTEGER NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
    course_id   INTEGER NOT NULL REFERENCES courses(id)   ON DELETE CASCADE,
    slot_index  INTEGER NOT NULL,
    PRIMARY KEY (schedule_id, course_id),
    FOREIGN KEY (schedule_id, slot_index) REFERENCES schedule_slots(schedule_id, slot_index) ON DELETE CASCADE
);

COMMIT;

ALTER TABLE schedules ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS times      VARCHAR(100);
CREATE INDEX IF NOT EXISTS schedule_assignments_slot_idx ON schedule_assignments (schedule_id, slot_index);

ALTER TABLE schedules ADD COLUMN IF NOT EXISTS excluded_dates TEXT;
ALTER TABLE users     ADD COLUMN IF NOT EXISTS student_code   VARCHAR(50);
CREATE UNIQUE INDEX IF NOT EXISTS users_student_code_unique ON users (student_code) WHERE student_code IS NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone          VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS birthplace     VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS faculty        VARCHAR(150);
ALTER TABLE users ADD COLUMN IF NOT EXISTS program        VARCHAR(120);
ALTER TABLE users ADD COLUMN IF NOT EXISTS study_year     SMALLINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS academic_title VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS department     VARCHAR(120);

CREATE TABLE IF NOT EXISTS staff_courses (
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code VARCHAR(50) NOT NULL,
    PRIMARY KEY (user_id, course_code)
);
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS one_per_day BOOLEAN NOT NULL DEFAULT FALSE;
