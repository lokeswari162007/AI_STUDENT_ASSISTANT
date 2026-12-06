import { FileText, ListChecks, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Note } from '../lib/types';
import { makeKeyPoints, makeSummary } from '../lib/tutor';
import { EmptyState, Spinner } from '../components/ui';

export default function NotesView() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [raw, setRaw] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Note | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('notes').select('*').order('created_at', { ascending: false });
      if (data) setNotes(data);
      setLoading(false);
    })();
  }, []);

  async function summarize() {
    if (!raw.trim() || busy) return;
    setBusy(true);
    const summary = makeSummary(title || 'Untitled notes', raw);
    const keyPoints = makeKeyPoints(raw);
    const { data, error } = await supabase
      .from('notes')
      .insert({
        title: title.trim() || `Notes from ${new Date().toLocaleDateString()}`,
        raw_text: raw,
        summary,
        key_points: keyPoints,
      })
      .select()
      .single();
    setBusy(false);
    if (!error && data) {
      setNotes((n) => [data, ...n]);
      setTitle('');
      setRaw('');
      setSelected(data);
    }
  }

  async function remove(id: number) {
    setNotes((n) => n.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
    await supabase.from('notes').delete().eq('id', id);
  }

  if (loading) return <Spinner label="Loading notes…" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notes Summarizer</h1>
        <p className="text-sm text-slate-500">
          Paste lecture notes or a chapter — get a clean summary and key points.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card flex flex-col gap-4 p-5">
          <div>
            <label className="label" htmlFor="n-title">Title (optional)</label>
            <input
              id="n-title"
              className="input"
              placeholder="e.g. Biology — Chapter 4: Cells"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="flex flex-1 flex-col">
            <label className="label" htmlFor="n-raw">Your notes</label>
            <textarea
              id="n-raw"
              className="input flex-1 resize-none font-[inherit] leading-relaxed"
              style={{ minHeight: 260 }}
              placeholder="Paste your notes here (at least a few sentences)…"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-slate-400">{raw.trim().split(/\s+/).filter(Boolean).length} words</p>
          </div>
          <button onClick={summarize} disabled={!raw.trim() || busy} className="btn-primary w-full sm:w-auto">
            <Wand2 size={17} />
            {busy ? 'Summarizing…' : 'Summarize notes'}
          </button>
        </div>

        <div className="space-y-4">
          {selected ? (
            <div key={selected.id} className="card p-5 animate-fade-up">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-bold text-slate-900">{selected.title}</h2>
                <button onClick={() => remove(selected.id)} className="btn-danger !p-2" aria-label="Delete note">
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="mt-4 rounded-xl bg-blue-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-700">
                  <FileText size={13} /> Summary
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{selected.summary}</p>
              </div>
              <div className="mt-3">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <ListChecks size={13} /> Key points
                </p>
                <ul className="mt-2 flex flex-col gap-2">
                  {selected.key_points.map((k, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                      {k}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<FileText size={26} />}
              title="Your summary will appear here"
              hint="Paste notes on the left and press Summarize. Saved summaries are listed below."
            />
          )}

          {notes.length > 0 && (
            <div className="card divide-y divide-slate-100">
              <p className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                Saved notes ({notes.length})
              </p>
              {notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelected(n)}
                  className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-slate-50 ${
                    selected?.id === n.id ? 'bg-blue-50/60' : ''
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{n.title}</span>
                    <span className="text-xs text-slate-400">
                      {new Date(n.created_at).toLocaleDateString()} · {n.key_points.length} key points
                    </span>
                  </span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(n.id);
                    }}
                    className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                    role="button"
                    aria-label={`Delete ${n.title}`}
                  >
                    <Trash2 size={15} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
