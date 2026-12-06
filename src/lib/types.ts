export interface Subject {
  id: number;
  name: string;
  color: string;
  description: string | null;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  subject_id: number | null;
  created_at: string;
}

export interface Note {
  id: number;
  title: string;
  raw_text: string;
  summary: string | null;
  key_points: string[];
  created_at: string;
}

export interface QuizQuestion {
  id: number;
  quiz_id: number;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
  order_index: number;
}

export interface Quiz {
  id: number;
  title: string;
  subject_id: number | null;
  difficulty: 'easy' | 'medium' | 'hard';
  created_at: string;
  quiz_questions?: QuizQuestion[];
}

export interface Doubt {
  id: number;
  question: string;
  subject_id: number | null;
  status: 'open' | 'resolved';
  answer: string | null;
  created_at: string;
}

export interface StudyBlock {
  id: number;
  title: string;
  subject_id: number | null;
  day: string;
  start_time: string;
  end_time: string;
  kind: 'study' | 'break' | 'review' | 'practice';
  completed: boolean;
}

export interface Task {
  id: number;
  title: string;
  subject_id: number | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  created_at: string;
}
