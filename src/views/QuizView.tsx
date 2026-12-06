import { CheckCircle2, ListChecks, RotateCcw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Quiz, Subject } from '../lib/types';
import { makeQuizDraft } from '../lib/tutor';
import { EmptyState, Spinner } from '../components/ui';

interface QuizWithQs extends Quiz {
  questions: Array<{
    id: number;
    question: string;
    options: string[];
    correct_index: number;
    explanation: string | null;
  }>;
}

export default function QuizView() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topic, setTopic] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<Quiz['difficulty']>('medium');
  const [count, setCount] = useState(5);
  const [quiz, setQuiz] = useState<QuizWithQs | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<Quiz[]>([]);

  useEffect(() => {
    (async () => {
      const [subRes, quizRes] = await Promise.all([
        supabase.from('subjects').select('*').order('id'),
        supabase.from('quizzes').select('*, quiz_questions(*)').order('created_at', { ascending: false }).limit(8),
      ]);
      if (subRes.data) setSubjects(subRes.data);
      if (quizRes.data) setHistory(quizRes.data);
      setLoading(false);
    })();
  }, []);

  async function generate() {
    if (!topic.trim() || busy) return;
    setBusy(true);
    setSubmitted(false);
    setAnswers({});

    const draft = makeQuizDraft(topic, count);
    const { data: qz, error } = await supabase
      .from('quizzes')
      .insert({
        title: draft.title,
        subject_id: subjectId ? Number(subjectId) : null,
        difficulty,
      })
      .select()
      .single();

    if (error || !qz) {
      setBusy(false);
      return;
    }

    const rows = draft.questions.map((q, i) => ({
      quiz_id: qz.id,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation,
      order_index: i,
    }));
    const { data: qs } = await supabase.from('quiz_questions').insert(rows).select();
    setQuiz({ ...qz, questions: qs ?? [] });
    setHistory((h) => [{ ...qz }, ...h]);
    setBusy(false);
  }

  async function openHistory(q: Quiz) {
    setSubmitted(false);
    setAnswers({});
    const { data } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('quiz_id', q.id)
      .order('order_index');
    setQuiz({ ...q, questions: data ?? [] });
  }

  const score = quiz
    ? quiz.questions.reduce((acc, q) => acc + (answers[q.id] === q.correct_index ? 1 : 0), 0)
    : 0;

  if (loading) return <Spinner label="Loading quizzes…" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quiz Generator</h1>
        <p className="text-sm text-slate-500">
          Enter any topic and get a quick multiple-choice quiz to test yourself.
        </p>
      </div>

      <div className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="q-topic">Topic</label>
          <input
            id="q-topic"
            className="input"
            placeholder="e.g. Photosynthesis, Quadratic equations, World War II"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="q-subject">Subject</label>
          <select id="q-subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">Any</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="q-diff">Level</label>
            <select
              id="q-diff"
              className="input"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Quiz['difficulty'])}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="q-count">Questions</label>
            <select id="q-count" className="input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[3, 5, 8].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <button onClick={generate} disabled={!topic.trim() || busy} className="btn-primary sm:col-span-2 lg:col-span-4">
          <ListChecks size={17} />
          {busy ? 'Creating your quiz…' : 'Generate quiz'}
        </button>
      </div>

      {quiz && (
        <div className="card p-5 sm:p-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-900">{quiz.title}</h2>
            {submitted && (
              <span
                className={`badge ${
                  score === quiz.questions.length
                    ? 'bg-emerald-100 text-emerald-700'
                    : score >= quiz.questions.length / 2
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-700'
                }`}
              >
                Score: {score} / {quiz.questions.length}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-6">
            {quiz.questions.map((q, qi) => (
              <div key={q.id}>
                <p className="font-semibold text-slate-800">
                  {qi + 1}. {q.question}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const picked = answers[q.id] === oi;
                    const correct = q.correct_index === oi;
                    let cls = 'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/50';
                    if (submitted) {
                      if (correct) cls = 'border-emerald-400 bg-emerald-50';
                      else if (picked) cls = 'border-red-300 bg-red-50';
                      else cls = 'border-slate-200 bg-white opacity-70';
                    } else if (picked) {
                      cls = 'border-blue-500 bg-blue-50';
                    }
                    return (
                      <button
                        key={oi}
                        onClick={() => !submitted && setAnswers((a) => ({ ...a, [q.id]: oi }))}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all duration-200 ${cls}`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                          {String.fromCharCode(65 + oi)}
                        </span>
                        <span className="flex-1 text-slate-700">{opt}</span>
                        {submitted && correct && <CheckCircle2 size={17} className="shrink-0 text-emerald-500" />}
                        {submitted && picked && !correct && <XCircle size={17} className="shrink-0 text-red-400" />}
                      </button>
                    );
                  })}
                </div>
                {submitted && q.explanation && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                    <strong className="text-slate-700">Why:</strong> {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-2">
            {!submitted ? (
              <button
                onClick={() => setSubmitted(true)}
                disabled={Object.keys(answers).length < quiz.questions.length}
                className="btn-primary"
              >
                Check answers
              </button>
            ) : (
              <button
                onClick={() => {
                  setSubmitted(false);
                  setAnswers({});
                }}
                className="btn-ghost"
              >
                <RotateCcw size={16} /> Retry quiz
              </button>
            )}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="card divide-y divide-slate-100">
          <p className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Recent quizzes</p>
          {history.map((q) => (
            <button
              key={q.id}
              onClick={() => openHistory(q)}
              className="flex w-full items-center justify-between px-5 py-3 text-left transition hover:bg-slate-50"
            >
              <span className="truncate text-sm font-semibold text-slate-800">{q.title}</span>
              <span className="badge bg-slate-100 capitalize text-slate-600">{q.difficulty}</span>
            </button>
          ))}
        </div>
      )}

      {!quiz && history.length === 0 && (
        <EmptyState
          icon={<ListChecks size={26} />}
          title="No quizzes yet"
          hint="Type a topic above, choose how many questions you want, and test your knowledge."
        />
      )}
    </div>
  );
}
