import { CalendarDays, CheckCircle2, Clock, RefreshCw, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { StudyBlock, Subject } from '../lib/types';
import { generateTimetable, formatDate, mondayOf } from '../lib/timetable';
import { CheckToggle, EmptyState, Spinner } from '../components/ui';

const KIND_STYLES: Record<StudyBlock['kind'], string> = {
  study: 'border-l-blue-500 bg-blue-50/60 text-blue-900',
  review: 'border-l-teal-500 bg-teal-50/60 text-teal-900',
  practice: 'border-l-amber-500 bg-amber-50/60 text-amber-900',
  break: 'border-l-slate-300 bg-slate-50 text-slate-500',
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TimetableView() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [hours, setHours] = useState<Record<number, number>>({});
  const [blocks, setBlocks] = useState<StudyBlock[]>([]);
  const [weekly, setWeekly] = useState(true);
  const [dayStart, setDayStart] = useState('09:00');
  const [dayEnd, setDayEnd] = useState('18:00');
  const [session, setSession] = useState(45);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      const [subRes, blockRes] = await Promise.all([
        supabase.from('subjects').select('*').order('id'),
        supabase.from('study_blocks').select('*').order('day').order('start_time'),
      ]);
      if (subRes.data) {
        setSubjects(subRes.data);
        setHours(Object.fromEntries(subRes.data.map((s) => [s.id, 4])));
      }
      if (blockRes.data) setBlocks(blockRes.data);
      setLoading(false);
    })();
  }, []);

  const weekStart = formatDate(mondayOf(new Date()));
  const shown = useMemo(
    () => (weekly ? blocks.filter((b) => b.day >= weekStart) : blocks.filter((b) => b.day === formatDate(new Date()))),
    [blocks, weekly, weekStart]
  );

  async function generate() {
    setGenerating(true);
    const weights = subjects.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      hoursPerWeek: hours[s.id] ?? 0,
    }));
    const planned = generateTimetable(weights, {
      startDay: new Date(),
      dayStart,
      dayEnd,
      sessionMinutes: session,
      breakMinutes: 10,
      weekly,
    });

    await supabase.from('study_blocks').delete().neq('id', 0);
    let savedBlocks: StudyBlock[] = [];
    if (planned.length > 0) {
      const { data } = await supabase.from('study_blocks').insert(planned).select();
      savedBlocks = data ?? [];
    }
    setBlocks(savedBlocks);
    setSaved(true);
    setGenerating(false);
    setTimeout(() => setSaved(false), 2500);
  }

  async function toggleBlock(b: StudyBlock) {
    const completed = !b.completed;
    setBlocks((bs) => bs.map((x) => (x.id === b.id ? { ...x, completed } : x)));
    await supabase.from('study_blocks').update({ completed }).eq('id', b.id);
  }

  const byDay = useMemo(() => {
    const map = new Map<string, StudyBlock[]>();
    for (const b of shown) {
      if (!map.has(b.day)) map.set(b.day, []);
      map.get(b.day)!.push(b);
    }
    return [...map.entries()].sort(([a], [bb]) => a.localeCompare(bb));
  }, [shown]);

  const completedCount = shown.filter((b) => b.completed).length;

  if (loading) return <Spinner label="Loading your timetable…" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Study Timetable</h1>
        <p className="text-sm text-slate-500">
          Pick how many hours per week you want per subject, then generate your plan.
        </p>
      </div>

      <div className="card p-5">
        <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
          <div>
            <p className="label">Weekly hours per subject</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {subjects.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2"
                >
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="flex-1 truncate text-sm font-medium text-slate-700">{s.name}</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={hours[s.id] ?? 0}
                    onChange={(e) =>
                      setHours((h) => ({ ...h, [s.id]: Math.max(0, Number(e.target.value)) }))
                    }
                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                  <span className="text-xs text-slate-400">h/wk</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <span className="label">Plan type</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setWeekly(true)}
                  className={`btn ${weekly ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  Weekly
                </button>
                <button
                  onClick={() => setWeekly(false)}
                  className={`btn ${!weekly ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  Daily
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label" htmlFor="t-start">Starts</label>
                <input id="t-start" type="time" value={dayStart} onChange={(e) => setDayStart(e.target.value)} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="t-end">Ends</label>
                <input id="t-end" type="time" value={dayEnd} onChange={(e) => setDayEnd(e.target.value)} className="input" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="t-session">Session length: {session} min</label>
              <input
                id="t-session"
                type="range"
                min={20}
                max={90}
                step={5}
                value={session}
                onChange={(e) => setSession(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <button onClick={generate} disabled={generating} className="btn-primary w-full">
              {generating ? <RefreshCw size={17} className="animate-spin" /> : <Wand2 size={17} />}
              {generating ? 'Building your plan…' : 'Generate timetable'}
            </button>
            {saved && (
              <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 animate-fade-up">
                <CheckCircle2 size={15} /> Timetable saved!
              </p>
            )}
          </div>
        </div>
      </div>

      {byDay.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={26} />}
          title="No timetable yet"
          hint="Set your weekly hours above and press “Generate timetable” to build a personalized study schedule."
        />
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {shown.filter((b) => b.kind !== 'break').length} study sessions ·{' '}
            {completedCount} completed
          </p>
          <div className={`grid gap-4 ${weekly ? 'md:grid-cols-2 xl:grid-cols-3' : ''}`}>
            {byDay.map(([day, dayBlocks]) => {
              const date = new Date(day + 'T00:00:00');
              const label = DAYS[(date.getDay() + 6) % 7];
              const isToday = day === formatDate(new Date());
              return (
                <div
                  key={day}
                  className={`card p-4 animate-fade-up ${isToday ? 'ring-2 ring-blue-500/40' : ''}`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-semibold text-slate-800">
                      {label}
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    </p>
                    {isToday && <span className="badge bg-blue-100 text-blue-700">Today</span>}
                  </div>
                  <div className="flex flex-col gap-2">
                    {dayBlocks.map((b) => {
                      const color = subjects.find((s) => s.id === b.subject_id)?.color;
                      return (
                        <button
                          key={b.id}
                          onClick={() => toggleBlock(b)}
                          className={`flex items-start gap-3 rounded-xl border-l-4 p-3 text-left transition-all duration-200 hover:shadow-sm ${KIND_STYLES[b.kind]} ${
                            b.completed ? 'opacity-55' : ''
                          }`}
                        >
                          {b.kind === 'break' ? (
                            <Clock size={17} className="mt-0.5 shrink-0" />
                          ) : (
                            <CheckToggle done={b.completed} onClick={() => toggleBlock(b)} label="Toggle session" />
                          )}
                          <span className="min-w-0">
                            <span
                              className={`block truncate text-sm font-semibold ${b.completed ? 'line-through' : ''}`}
                              style={!b.completed && color ? { color } : undefined}
                            >
                              {b.title}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-xs opacity-80">
                              <Clock size={11} />
                              {b.start_time.slice(0, 5)} – {b.end_time.slice(0, 5)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
