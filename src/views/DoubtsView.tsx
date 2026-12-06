import { HelpCircle, Lightbulb, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Doubt, Subject } from '../lib/types';
import { makeDoubtAnswer } from '../lib/tutor';
import { EmptyState, Spinner } from '../components/ui';

export default function DoubtsView() {
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [question, setQuestion] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');

  useEffect(() => {
    (async () => {
      const [dRes, sRes] = await Promise.all([
        supabase.from('doubts').select('*').order('created_at', { ascending: false }),
        supabase.from('subjects').select('*').order('id'),
      ]);
      if (dRes.data) setDoubts(dRes.data);
      if (sRes.data) setSubjects(sRes.data);
      setLoading(false);
    })();
  }, []);

  async function ask() {
    if (!question.trim() || busy) return;
    setBusy(true);
    const { data: doubt, error } = await supabase
      .from('doubts')
      .insert({ question: question.trim(), subject_id: subjectId ? Number(subjectId) : null })
      .select()
      .single();
    if (error || !doubt) {
      setBusy(false);
      return;
    }
    setDoubts((d) => [doubt, ...d]);
    setQuestion('');

    await new Promise((r) => setTimeout(r, 700));
    const answer = makeDoubtAnswer(doubt.question, subjects);
    const { data: updated } = await supabase
      .from('doubts')
      .update({ answer, status: 'resolved' })
      .eq('id', doubt.id)
      .select()
      .single();
    setBusy(false);
    if (updated) setDoubts((d) => d.map((x) => (x.id === updated.id ? updated : x)));
  }

  async function remove(id: number) {
    setDoubts((d) => d.filter((x) => x.id !== id));
    await supabase.from('doubts').delete().eq('id', id);
  }

  const shown = doubts.filter((d) => (filter === 'all' ? true : d.status === filter));

  if (loading) return <Spinner label="Loading your doubts…" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Doubt Solver</h1>
        <p className="text-sm text-slate-500">
          Ask a doubt in any subject — the assistant answers and keeps it saved for revision.
        </p>
      </div>

      <div className="card p-5">
        <div className="flex flex-col gap-3">
          <textarea
            className="input resize-none"
            style={{ minHeight: 90 }}
            placeholder="What are you stuck on? e.g. “Why does ice float on water?”"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <select className="input sm:max-w-xs" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-label="Subject">
              <option value="">Pick a subject (optional)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button onClick={ask} disabled={!question.trim() || busy} className="btn-primary sm:ml-auto">
              <Send size={16} />
              {busy ? 'Solving…' : 'Ask doubt'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {(['all', 'open', 'resolved'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`badge capitalize transition ${
              filter === f ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f} ({f === 'all' ? doubts.length : doubts.filter((d) => d.status === f).length})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<HelpCircle size={26} />}
          title="No doubts here"
          hint="Ask your first doubt above — answers are saved so you can revise them later."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {shown.map((d) => {
            const color = subjects.find((s) => s.id === d.subject_id)?.color;
            return (
              <div key={d.id} className="card p-5 animate-fade-up">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        d.status === 'resolved' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'
                      }`}
                    >
                      <Lightbulb size={15} />
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{d.question}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {d.subject_id && color ? (
                          <span className="font-semibold" style={{ color }}>
                            {subjects.find((s) => s.id === d.subject_id)?.name} ·{' '}
                          </span>
                        ) : null}
                        {new Date(d.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className={`badge ${
                        d.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {d.status}
                    </span>
                    <button onClick={() => remove(d.id)} className="btn-danger !p-2" aria-label="Delete doubt">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                {d.answer && (
                  <div className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                    {d.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
