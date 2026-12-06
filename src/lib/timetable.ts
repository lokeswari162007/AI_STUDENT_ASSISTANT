import type { StudyBlock } from './types';

export interface SubjectWeight {
  id: number;
  name: string;
  color: string;
  hoursPerWeek: number;
}

export interface TimetableOptions {
  startDay: Date;
  dayStart: string; // "09:00"
  dayEnd: string; // "18:00"
  sessionMinutes: number;
  breakMinutes: number;
  weekly: boolean;
}

interface Slot {
  minutes: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

function toHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function mondayOf(d: Date): Date {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

interface PlannedBlock {
  title: string;
  subject_id: number | null;
  day: string;
  start_time: string;
  end_time: string;
  kind: StudyBlock['kind'];
}

export function generateTimetable(
  subjects: SubjectWeight[],
  options: TimetableOptions
): PlannedBlock[] {
  const blocks: PlannedBlock[] = [];
  const days = options.weekly ? 7 : 1;
  const dayStart = toMinutes(options.dayStart);
  const dayEnd = Math.max(dayStart + 60, toMinutes(options.dayEnd));
  const session = Math.max(20, options.sessionMinutes);
  const brk = Math.max(5, options.breakMinutes);
  const startDay = options.weekly ? mondayOf(options.startDay) : options.startDay;

  const active = subjects.filter((s) => s.hoursPerWeek > 0);
  if (active.length === 0) return blocks;

  // Convert weekly hours to minutes, per-day load.
  const perSubjectPerDay: Array<{ subject: SubjectWeight; minutes: number }> = active.map((s) => ({
    subject: s,
    minutes: (s.hoursPerWeek * 60) / (options.weekly ? 5 : 1) / 1,
  }));

  // Alternate subjects across days: round-robin subject order per day.
  for (let d = 0; d < days; d++) {
    const date = new Date(startDay);
    date.setDate(date.getDate() + d);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    if (options.weekly && isWeekend) continue;

    const day = formatDate(date);
    let cursor = dayStart;

    // Rotate subject order so each day starts with a different subject.
    const rotated = [...perSubjectPerDay];
    for (let r = 0; r < d % Math.max(1, rotated.length); r++) {
      rotated.push(rotated.shift()!);
    }

    let subjectIdx = 0;
    let guard = 0;
    while (cursor + session <= dayEnd && guard < 40) {
      guard++;
      const entry = rotated[subjectIdx % rotated.length];
      subjectIdx++;

      if (entry.minutes <= 0) continue;

      const kind: StudyBlock['kind'] =
        d % 3 === 2 ? 'practice' : d % 3 === 1 ? 'review' : 'study';

      blocks.push({
        title: `${entry.subject.name} — ${kind === 'study' ? 'Learn new concepts' : kind === 'review' ? 'Review & flashcards' : 'Practice problems'}`,
        subject_id: entry.subject.id,
        day,
        start_time: toHHMM(cursor),
        end_time: toHHMM(Math.min(cursor + session, dayEnd)),
        kind,
      });
      cursor += session;

      if (cursor + brk <= dayEnd) {
        blocks.push({
          title: 'Break — stretch & recharge',
          subject_id: null,
          day,
          start_time: toHHMM(cursor),
          end_time: toHHMM(cursor + brk),
          kind: 'break',
        });
        cursor += brk;
      }
    }
  }
  return blocks;
}
