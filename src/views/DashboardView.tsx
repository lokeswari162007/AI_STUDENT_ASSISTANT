import {
  CalendarDays,
  CheckCircle2,
  FileText,
  HelpCircle,
  ListChecks,
  MessageCircle,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { ChatMessage, Doubt, Note, Quiz, StudyBlock, Subject, Task } from '../lib/types';
import { formatDate } from '../lib/timetable';
import { CheckToggle, EmptyState, PriorityIcon, Spinner, priorityBadge } from '../components/ui';
import type { ViewId } from '../components/Sidebar';

const FEATURE_CARDS: Array<{
  view: ViewId;
  title: string;
  desc: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  tint: string;
}> = [
  { view: 'chat', title: 'AI Tutor Chat', desc: 'Instant answers to academic questions', icon: MessageCircle, tint: 'bg-blue-50 text-blue-600' },
  { view: 'timetable', title: 'Study Timetable', desc: 'Personalized daily & weekly plans', icon: CalendarDays, tint: 'bg-teal-50 text-teal-600' },
  { view: 'notes', title: 'Notes Summarizer', desc: 'Turn long notes into key points', icon: FileText, tint: 'bg-amber-50 text-amber-600' },
  { view: 'quiz', title: 'Quiz Generator', desc: 'Auto-generated practice quizzes', icon: ListChecks, tint: 'bg-rose-50 text-rose-600' },
  { view: 'doubts', title: 'Doubt Solver', desc: 'Clear doubts, keep answers saved', icon: HelpCircle, tint: 'bg-violet-50 text-violet-600' },
];

export default function DashboardView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [blocks, setBlocks] = useState<StudyBlock[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState({ notes: 0, quizzes: 0, doubts: 0, messages: 0 });
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    (async () => {
      const today = formatDate(new Date());
      const [subRes, blockRes, taskRes, noteRes, quizRes, doubtRes, msgRes] = await Promise.all([
        supabase.from('subjects').select('*').order('id'),
        supabase.from('study_blocks').select('*').gte('day', today).order('day').order('start_time'),
        supabase.from('tasks').select('*').order('created_at', { ascending: false }).limit(8),
        supabase.from('notes').select('id', { count: 'exact', head: true }),
        supabase.from('quizzes').select('id', { count: 'exact', head: true }),
        supabase.from('doubts').select('id', { count: 'exact', head: true }),
        supabase.from('chat_messages').select('id', { count: 'exact', head: true }),
      ]);
      if (subRes.data) setSubjects(subRes.data);
      if (blockRes.data) setBlocks(blockRes.data);
      if (taskRes.data) setTasks(taskRes.data);
      setStats({
        notes: noteRes.count ?? 0,
        quizzes: quizRes.count ?? 0,
        doubts: doubtRes.count ?? 0,
        messages: msgRes.count ?? 0,
      });
      setLoading(false);
    })();
  }, []);

  async function addTask() {
    if (!newTask.trim()) return;
    const { data } = await supabase
      .from('tasks')
      .insert({ title: newTask.trim(), priority: 'medium' })
      .select()
      .single();
    if (data) {
      setTasks((t) => [data, ...t]);
      setNewTask('');
    }
  }

  async function toggleTask(t: Task) {
    const completed = !t.completed;
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, completed } : x)));
    await supabase.from('tasks').update({ completed }).eq('id', t.id);
  }

  const today = formatDate(new Date());
  const todayBlocks = useMemo(() => blocks.filter((b) => b.day === today), [blocks, today]);
  const nextBlock = todayBlocks.find((b) => !b.completed && b.kind !== 'break');
  const openTasks = tasks.filter((t) => !t.completed).length;
  const weekSessions = blocks.filter((b) => b.kind !== 'break').length;
  const weekDone = blocks.filter((b) => b.kind !== 'break' && b.completed).length;
  const progress = weekSessions === 0 ? 0 : Math.round((weekDone / weekSessions) * 100);

  if (loading) return <Spinner label="Preparing your dashboard…" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, student!
          </h1>
          <p className="text-sm text-slate-500">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · Here's your
            learning overview.
          </p>
        </div>
        <button onClick={() => onNavigate('chat')} className="btn-primary">
          <Sparkles size={16} /> Ask the AI Tutor
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Chat questions', value: stats.messages, icon: MessageCircle, tint: 'bg-blue-50 text-blue-600' },
          { label: 'Saved summaries', value: stats.notes, icon: FileText, tint: 'bg-amber-50 text-amber-600' },
          { label: 'Quizzes taken', value: stats.quizzes, icon: ListChecks, tint: 'bg-rose-50 text-rose-600' },
          { label: 'Doubts solved', value: stats.doubts, icon: HelpCircle, tint: 'bg-teal-50 text-teal-600' },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-4 p-4">
            <div className={`rounded-xl p-2.5 ${s.tint}`}>
              <s.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-slate-900">{s.value}</p>
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's plan */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <CalendarDays size={18} className="text-blue-600" /> Today's plan
            </h2>
            <button onClick={() => onNavigate('timetable')} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              View timetable
            </button>
          </div>
          {nextBlock ? (
            <div className="rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 p-4 text-white shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">Up next</p>
              <p className="mt-1 font-bold">{nextBlock.title}</p>
              <p className="text-sm text-blue-100">
                {nextBlock.start_time.slice(0, 5)} – {nextBlock.end_time.slice(0, 5)} · {todayBlocks.filter((b) => !b.completed && b.kind !== 'break').length} more
                session{todayBlocks.filter((b) => !b.completed && b.kind !== 'break').length === 1 ? '' : 's'} today
              </p>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No sessions scheduled for today yet — generate a timetable to get a plan.
            </p>
          )}
          <div className="mt-4 flex flex-col gap-2">
            {todayBlocks.slice(0, 5).map((b) => {
              const color = subjects.find((s) => s.id === b.subject_id)?.color;
              return (
                <div
                  key={b.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
                >
                  {b.kind === 'break' ? (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                  ) : (
                    <CheckToggle done={b.completed} onClick={() => supabase.from('study_blocks').update({ completed: !b.completed }).eq('id', b.id)} label="Toggle session" />
                  )}
                  <span className={`flex-1 truncate text-sm font-medium ${b.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`} style={!b.completed && color ? { color } : undefined}>
                    {b.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">{b.start_time.slice(0, 5)}</span>
                </div>
              );
            })}
            {todayBlocks.length === 0 && (
              <p className="text-sm text-slate-400">Nothing scheduled today.</p>
            )}
          </div>
        </div>

        {/* Progress + tasks */}
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <TrendingUp size={18} className="text-teal-600" /> Weekly progress
            </h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0">
                <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                  <circle
                    cx="18" cy="18" r="15.5" fill="none" stroke="#0d9488" strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${(progress / 100) * 97.4} 97.4`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-slate-800">
                  {progress}%
                </span>
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-semibold text-slate-800">{weekDone} of {weekSessions} sessions</p>
                <p>completed this week</p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Target size={18} className="text-rose-500" /> Tasks
              {openTasks > 0 && <span className="badge bg-rose-100 text-rose-600">{openTasks}</span>}
            </h2>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addTask();
              }}
            >
              <input
                className="input"
                placeholder="Add a study task…"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
              />
              <button type="submit" className="btn-primary !px-3" aria-label="Add task">
                <Plus size={17} />
              </button>
            </form>
            <div className="mt-3 flex flex-col gap-1.5">
              {tasks.slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1">
                  <CheckToggle done={t.completed} onClick={() => toggleTask(t)} label="Toggle task" />
                  <span className={`flex-1 truncate text-sm ${t.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                    {t.title}
                  </span>
                  <span className={`badge ${priorityBadge(t.priority)} flex items-center gap-1`}>
                    <PriorityIcon priority={t.priority} /> {t.priority}
                  </span>
                </div>
              ))}
              {tasks.length === 0 && <p className="text-sm text-slate-400">No tasks yet — add one above.</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Feature cards */}
      <div>
        <h2 className="mb-3 font-bold text-slate-900">Explore your tools</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FEATURE_CARDS.map((f) => (
            <button
              key={f.view}
              onClick={() => onNavigate(f.view)}
              className="card group p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`inline-flex rounded-xl p-2.5 ${f.tint}`}>
                <f.icon size={20} />
              </div>
              <p className="mt-3 font-semibold text-slate-900 group-hover:text-blue-700">{f.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{f.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
