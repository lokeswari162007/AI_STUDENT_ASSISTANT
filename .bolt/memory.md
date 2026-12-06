# Project memory

## Product intent & audience

- **StudyMate AI** — AI student assistant web app for students (study help, revision, planning).
- Core features: AI tutor chat (step-by-step academic answers), daily/weekly study timetable generator, notes summarizer (saved summaries), quiz generator (MCQs with difficulty + explanations), doubt solver (saved doubts with open/resolved filters).
- Dashboard overview: stats (questions, summaries, quizzes, doubts), today's plan, weekly progress ring, quick task list with add.
- Data persistence: all chats, notes, quizzes, timetable, tasks stored in Supabase (schema applied); survives refreshes.

## Brand personality & voice

- Helpful, encouraging study companion; clear step-by-step explanations.
- Product name: StudyMate AI.

## Visual design & UX direction

- Clean, modern dashboard shell; blue/teal color theme.
- Smooth animations; fully responsive (phone → desktop).
- Timetable: color-coded sessions, tap-to-complete tracking, built-in breaks.
- Quiz: score + explanations view after completion.
- Doubt solver: open/resolved filter list pattern.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`; see authoritative instructions there).
- No extra UI/icon packages installed beyond defaults.
- Tutor/quiz answers come from a **built-in study engine** (rule-based, topic-aware for maths, physics, chemistry, biology, English, history, coding) — not a live AI service. Works best on common academic topics.
- Supabase used for persistence (client, types, schema in place).

## Open questions & assumptions

- Live AI backend (LLM API) not integrated — may be desired later to replace built-in engine.
- No auth/user accounts yet; persistence assumed single-user.
- Quiz/tutor coverage limited to common academic topics; depth of explanations may need expansion.
- Subjects list is hardcoded; user-configurable subject sets not yet supported.