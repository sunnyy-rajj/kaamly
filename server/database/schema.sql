-- ============================================================
-- KAAMLY database schema
-- SQLite 3 / better-sqlite3
-- All timestamps are ISO-8601 UTC strings so the API can return
-- them directly to the browser.
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('worker', 'employer', 'admin')),
  full_name     TEXT    NOT NULL,
  phone         TEXT,
  avatar_url    TEXT,
  language      TEXT    NOT NULL DEFAULT 'en',
  status        TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users (status);

-- ------------------------------------------------------------
-- Profiles
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS worker_profiles (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  age             INTEGER,
  city            TEXT,
  area            TEXT,
  pincode         TEXT,
  preferred_area  TEXT,
  bio             TEXT,
  experience_years INTEGER NOT NULL DEFAULT 0,
  expected_salary REAL,
  salary_period   TEXT    NOT NULL DEFAULT 'daily'
                  CHECK (salary_period IN ('daily', 'weekly', 'monthly')),
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_worker_profiles_city ON worker_profiles (city);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_area ON worker_profiles (area);

CREATE TABLE IF NOT EXISTS employer_profiles (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id             INTEGER NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  business_name       TEXT,
  contact_number      TEXT,
  address             TEXT,
  city                TEXT,
  area                TEXT,
  pincode             TEXT,
  description         TEXT,
  logo_url            TEXT,
  verification_status TEXT    NOT NULL DEFAULT 'unverified'
                      CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  verification_note   TEXT,
  verified_at         TEXT,
  created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_employer_profiles_status ON employer_profiles (verification_status);
CREATE INDEX IF NOT EXISTS idx_employer_profiles_city ON employer_profiles (city);

-- ------------------------------------------------------------
-- Skills
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS skills (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  category   TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category);

CREATE TABLE IF NOT EXISTS worker_skills (
  worker_id        INTEGER NOT NULL REFERENCES worker_profiles (id) ON DELETE CASCADE,
  skill_id         INTEGER NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  experience_years INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (worker_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_worker_skills_skill ON worker_skills (skill_id);

-- ------------------------------------------------------------
-- Jobs
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS jobs (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  employer_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title            TEXT    NOT NULL,
  description      TEXT    NOT NULL,
  category         TEXT    NOT NULL,
  salary_amount    REAL    NOT NULL,
  salary_period    TEXT    NOT NULL CHECK (salary_period IN ('daily', 'weekly', 'monthly', 'fixed')),
  location_city    TEXT    NOT NULL,
  location_area    TEXT,
  pincode          TEXT,
  workers_required INTEGER NOT NULL DEFAULT 1 CHECK (workers_required > 0),
  duration         TEXT,
  joining_date     TEXT,
  status           TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'completed')),
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs (employer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs (status);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs (category);
CREATE INDEX IF NOT EXISTS idx_jobs_city ON jobs (location_city);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs (created_at DESC);

CREATE TABLE IF NOT EXISTS job_skills (
  job_id   INTEGER NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_job_skills_skill ON job_skills (skill_id);

-- ------------------------------------------------------------
-- Applications and saved jobs
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS applications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id     INTEGER NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  worker_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  cover_note TEXT,
  status     TEXT    NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (job_id, worker_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_worker ON applications (worker_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications (job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications (status);

CREATE TABLE IF NOT EXISTS saved_jobs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  worker_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  job_id     INTEGER NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (worker_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_worker ON saved_jobs (worker_id);

-- ------------------------------------------------------------
-- Notifications
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type       TEXT    NOT NULL,
  title      TEXT    NOT NULL,
  body       TEXT,
  link       TEXT,
  is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read, created_at DESC);

-- ------------------------------------------------------------
-- Messaging
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS conversations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id      INTEGER NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  worker_id   INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  employer_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (job_id, worker_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_worker ON conversations (worker_id);
CREATE INDEX IF NOT EXISTS idx_conversations_employer ON conversations (employer_id);

CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_id       INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body            TEXT    NOT NULL,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  read_at         TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, created_at);

-- ------------------------------------------------------------
-- Reviews
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id      INTEGER NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  reviewer_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reviewee_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (job_id, reviewer_id, reviewee_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews (reviewee_id);
CREATE INDEX IF NOT EXISTS idx_reviews_job ON reviews (job_id);

-- ------------------------------------------------------------
-- Reports (moderation)
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS reports (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  target_type    TEXT    NOT NULL CHECK (target_type IN ('job', 'user')),
  target_job_id  INTEGER REFERENCES jobs (id) ON DELETE SET NULL,
  target_user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  reason         TEXT    NOT NULL,
  details        TEXT,
  status         TEXT    NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'resolved', 'dismissed')),
  admin_note     TEXT,
  resolved_by    INTEGER REFERENCES users (id) ON DELETE SET NULL,
  resolved_at    TEXT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status, created_at DESC);

-- ------------------------------------------------------------
-- Activity log (admin monitoring)
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS activity_logs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users (id) ON DELETE SET NULL,
  action      TEXT    NOT NULL,
  description TEXT    NOT NULL,
  entity_type TEXT,
  entity_id   INTEGER,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs (created_at DESC);

-- ------------------------------------------------------------
-- Contact / support messages submitted from the public site
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  phone      TEXT,
  subject    TEXT    NOT NULL,
  message    TEXT    NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
