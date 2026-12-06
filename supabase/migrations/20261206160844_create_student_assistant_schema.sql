/*
# AI Student Assistant — core schema (single-tenant, no sign-in)

1. Purpose
- Persistence for the AI Student Assistant: study content (subjects/topics),
  AI chat messages, timetable (generated plan + scheduled blocks), notes with
  AI summaries, quizzes with questions, and a doubt-solving board.

2. New Tables
- `subjects`          : name, color, description. Seeds: Mathematics, Physics, Chemistry, Biology, History, English, Computer Science.
- `chat_messages`     : role ('user'|'assistant'), content, subject_id (nullable), created_at.
- `notes`             : title, raw text, summary, key_points (jsonb array), created_at.
- `quizzes`           : title, subject_id, difficulty, created_at.
- `quiz_questions`    : question, options (jsonb array), correct_index, explanation, order.
- `doubts`            : question text, subject_id, status ('open'|'resolved'), answer text, asked_at.
- `study_blocks`      : title, subject_id, day (date), start_time, end_time, kind ('study'|'break'|'review'|'practice'), completed.
- `tasks`             : title, subject_id, due_date, priority ('low'|'medium'|'high'), completed, created_at.

3. Security
- RLS enabled on all tables; policies TO anon, authenticated (app has no sign-in,
  data is intentionally shared single-user) with USING/WITH CHECK (true).
- CRUD grants to anon + authenticated; sequence grants for tasks.order_index.

4. Notes
- No user_id columns: single-tenant app without authentication.
*/
CREATE TABLE IF NOT EXISTS subjects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  color text NOT NULL DEFAULT '#2563eb',
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  subject_id bigint REFERENCES subjects(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  raw_text text NOT NULL,
  summary text,
  key_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quizzes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  subject_id bigint REFERENCES subjects(id) ON DELETE SET NULL,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  quiz_id bigint NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL DEFAULT 0,
  explanation text,
  order_index integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS doubts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  question text NOT NULL,
  subject_id bigint REFERENCES subjects(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  answer text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS study_blocks (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  subject_id bigint REFERENCES subjects(id) ON DELETE SET NULL,
  day date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  kind text NOT NULL DEFAULT 'study' CHECK (kind IN ('study','break','review','practice')),
  completed boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS tasks (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  subject_id bigint REFERENCES subjects(id) ON DELETE SET NULL,
  due_date date,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages (created_at);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions (quiz_id, order_index);
CREATE INDEX IF NOT EXISTS idx_study_blocks_day ON study_blocks (day, start_time);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks (completed, due_date);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doubts ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON subjects, chat_messages, notes, quizzes, quiz_questions, doubts, study_blocks, tasks TO anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['subjects','chat_messages','notes','quizzes','quiz_questions','doubts','study_blocks','tasks'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "st_public_select" ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS "st_public_insert" ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS "st_public_update" ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS "st_public_delete" ON %I', t);
    EXECUTE format('CREATE POLICY "st_public_select" ON %I FOR SELECT TO anon, authenticated USING (true)', t);
    EXECUTE format('CREATE POLICY "st_public_insert" ON %I FOR INSERT TO anon, authenticated WITH CHECK (true)', t);
    EXECUTE format('CREATE POLICY "st_public_update" ON %I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true)', t);
    EXECUTE format('CREATE POLICY "st_public_delete" ON %I FOR DELETE TO anon, authenticated USING (true)', t);
  END LOOP;
END $$;
