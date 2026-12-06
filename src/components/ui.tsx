import { Bot, CheckCircle2, Circle, Clock, Flame, Loader2 } from 'lucide-react';
import { useEffect } from 'react';

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}

export function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-2">
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500" />
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500" />
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 px-6 py-14 text-center">
      <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">{icon}</div>
      <p className="font-semibold text-slate-700">{title}</p>
      <p className="max-w-sm text-sm text-slate-500">{hint}</p>
    </div>
  );
}

export function Avatar() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-white shadow-sm">
      <Bot className="h-4.5 w-4.5" size={18} />
    </div>
  );
}

export function priorityBadge(priority: 'low' | 'medium' | 'high') {
  const map = {
    low: 'bg-slate-100 text-slate-600',
    medium: 'bg-amber-100 text-amber-700',
    high: 'bg-red-100 text-red-700',
  } as const;
  return map[priority];
}

export function PriorityIcon({ priority }: { priority: 'low' | 'medium' | 'high' }) {
  if (priority === 'high') return <Flame size={13} className="text-red-500" />;
  if (priority === 'medium') return <Clock size={13} className="text-amber-500" />;
  return <Circle size={13} className="text-slate-400" />;
}

export function CheckToggle({
  done,
  onClick,
  label,
}: {
  done: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="shrink-0 transition-transform hover:scale-110 active:scale-95"
    >
      {done ? (
        <CheckCircle2 size={22} className="text-emerald-500" />
      ) : (
        <Circle size={22} className="text-slate-300 hover:text-blue-400" />
      )}
    </button>
  );
}

export function useAutoScroll(dep: unknown, ref: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
  }, [dep, ref]);
}
