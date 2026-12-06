import {
  MessageCircle,
  CalendarDays,
  FileText,
  ListChecks,
  HelpCircle,
  BookOpenCheck,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { useState } from 'react';

export type ViewId = 'dashboard' | 'chat' | 'timetable' | 'notes' | 'quiz' | 'doubts';

export const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  description: string;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: BookOpenCheck,
    description: 'Your learning overview',
  },
  {
    id: 'chat',
    label: 'AI Tutor Chat',
    icon: MessageCircle,
    description: 'Ask any academic question',
  },
  {
    id: 'timetable',
    label: 'Study Timetable',
    icon: CalendarDays,
    description: 'Daily & weekly study plan',
  },
  {
    id: 'notes',
    label: 'Notes Summarizer',
    icon: FileText,
    description: 'Summarize your notes instantly',
  },
  {
    id: 'quiz',
    label: 'Quiz Generator',
    icon: ListChecks,
    description: 'Test yourself on any topic',
  },
  {
    id: 'doubts',
    label: 'Doubt Solver',
    icon: HelpCircle,
    description: 'Clear your doubts, track answers',
  },
];

export default function Sidebar({
  active,
  onNavigate,
}: {
  active: ViewId;
  onNavigate: (v: ViewId) => void;
}) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              onNavigate(item.id);
              setOpen(false);
            }}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
              isActive
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon size={19} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-600'} />
            <span className="flex flex-col">
              <span className="text-sm font-semibold leading-tight">{item.label}</span>
              <span
                className={`text-[11px] leading-tight ${
                  isActive ? 'text-blue-100' : 'text-slate-400'
                } hidden sm:block`}
              >
                {item.description}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-6 py-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-md shadow-blue-600/30">
        <GraduationCap size={22} />
      </div>
      <div>
        <p className="text-lg font-extrabold tracking-tight text-slate-900">StudyMate AI</p>
        <p className="text-xs text-slate-500">Learn smarter, every day</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-500 text-white">
            <GraduationCap size={17} />
          </div>
          <span className="font-extrabold tracking-tight text-slate-900">StudyMate AI</span>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-[57px] z-30 border-b border-slate-200 bg-white p-3 shadow-lg lg:hidden animate-fade-up">
          {nav}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200 bg-white lg:flex">
        {brand}
        {nav}
        <div className="border-t border-slate-100 p-5">
          <div className="rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 p-4">
            <p className="text-sm font-semibold text-slate-800">Study tip of the day</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Review material within 24 hours of learning it — spaced repetition can double
              long-term recall.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
