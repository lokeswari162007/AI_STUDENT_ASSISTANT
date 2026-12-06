import type { Subject } from './types';

interface QuizDraftQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface QuizDraft {
  title: string;
  questions: QuizDraftQuestion[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function makeSummary(title: string, raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 15);
  const words = clean.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
  const freq = new Map<string, number>();
  const stop = new Set([
    'about', 'their', 'there', 'these', 'those', 'which', 'while', 'would',
    'could', 'should', 'because', 'between', 'through', 'during', 'before',
    'after', 'above', 'below', 'from', 'this', 'that', 'with', 'have', 'been',
  ]);
  for (const w of words) {
    if (stop.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const scored = sentences.map((s, i) => {
    const sw = s.toLowerCase().split(/\W+/);
    let score = 0;
    for (const w of sw) score += freq.get(w) ?? 0;
    score = score / Math.sqrt(sw.length || 1) + (i === 0 ? 2 : 0);
    return { s, i, score };
  });
  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(4, Math.max(2, Math.ceil(sentences.length / 4))))
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s.trim());
  const summary = top.join(' ');
  return summary || clean.slice(0, 300);
}

export function makeKeyPoints(raw: string): string[] {
  const clean = raw.replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  if (sentences.length === 0) return [clean.slice(0, 140)];
  const words = clean.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
  return sentences
    .map((s) => {
      const sw = s.toLowerCase().split(/\W+/);
      let score = 0;
      for (const w of sw) score += freq.get(w) ?? 0;
      return { s: s.trim(), score: score / Math.sqrt(sw.length || 1) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => cap(x.s.replace(/\.$/, '')));
}

const TEMPLATES: Array<(topic: string) => QuizDraftQuestion> = [
  (t) => ({
    question: `Which statement best describes the core idea of ${t}?`,
    options: [
      `It explains the fundamental principles that govern how ${t} works`,
      `It is an unrelated branch with no practical use`,
      `It only applies in laboratory conditions`,
      `It was disproven by modern research`,
    ],
    correct_index: 0,
    explanation: `${cap(t)} is built on core principles that explain its behavior and applications.`,
  }),
  (t) => ({
    question: `When studying ${t}, what is the most effective first step?`,
    options: [
      `Review the key definitions and foundational concepts of ${t}`,
      `Memorize random facts without context`,
      `Skip the basics and start with advanced problems`,
      `Avoid reading any supporting material`,
    ],
    correct_index: 0,
    explanation: `Strong fundamentals in ${t} make every later topic easier to learn.`,
  }),
  (t) => ({
    question: `Which of these is a recommended way to master ${t}?`,
    options: [
      `Practice problems regularly and review mistakes`,
      `Cram everything the night before`,
      `Only read passively without notes`,
      `Study it once and never revisit`,
    ],
    correct_index: 0,
    explanation: `Active practice and spaced review are proven to improve recall in ${t}.`,
  }),
  (t) => ({
    question: `How does ${t} connect to everyday life?`,
    options: [
      `It appears in real situations such as work, technology, and daily decisions`,
      `It exists only in textbooks`,
      `It has no observable effects`,
      `It applies to almost nothing practical`,
    ],
    correct_index: 0,
    explanation: `${cap(t)} has practical applications that show up outside the classroom.`,
  }),
  (t) => ({
    question: `You get stuck on a ${t} problem. What should you do first?`,
    options: [
      `Break the problem into smaller parts and check your basics`,
      `Give up immediately`,
      `Copy the answer without understanding`,
      `Randomly guess without reading`,
    ],
    correct_index: 0,
    explanation: `Decomposing a problem and revisiting fundamentals is the reliable strategy in ${t}.`,
  }),
];

export function makeQuizDraft(topic: string, count: number): QuizDraft {
  const picked = shuffle(TEMPLATES).slice(0, count);
  return {
    title: `${cap(topic)} — Practice Quiz`,
    questions: picked.map((fn) => fn(topic.toLowerCase())).map((q) => ({
      ...q,
      options: shuffle(q.options),
    })).map((q) => ({
      ...q,
      correct_index: q.options.findIndex((o) =>
        o.startsWith('It explains') ||
        o.startsWith('Review the key') ||
        o.startsWith('Practice problems') ||
        o.startsWith('It appears in') ||
        o.startsWith('Break the problem')
      ),
    })),
  };
}

interface ChatTopic {
  keywords: string[];
  answer: (topic: string) => string;
}

const CHAT_TOPICS: ChatTopic[] = [
  {
    keywords: ['derivative', 'derivative', 'calculus', 'integral', 'integration', 'limit'],
    answer: (t) =>
      `Great question about ${t}. Here is the core idea:\n\n` +
      `• A derivative measures how fast something changes — the slope of a curve at a point.\n` +
      `• An integral adds up small pieces to find a total — the area under a curve.\n` +
      `• They are inverses of each other (the Fundamental Theorem of Calculus).\n\n` +
      `Quick example: if distance = t², the derivative (speed) is 2t. Differentiate to find rates, integrate to find totals. Try differentiating t³ + 2t to practice!`,
  },
  {
    keywords: ['algebra', 'equation', 'quadratic'],
    answer: (t) =>
      `Let's break down ${t}:\n\n` +
      `1. Simplify both sides — expand brackets, collect like terms.\n` +
      `2. Isolate the variable using inverse operations (do the same to both sides).\n` +
      `3. For quadratics, try factoring first; otherwise use the quadratic formula x = (−b ± √(b²−4ac)) / 2a.\n\n` +
      `Example: x² − 5x + 6 = 0 factors to (x−2)(x−3) = 0, so x = 2 or x = 3. Want to try one?`,
  },
  {
    keywords: ['newton', 'force', 'motion', 'gravity', 'energy', 'physics'],
    answer: (t) =>
      `Here's how to think about ${t}:\n\n` +
      `• Newton's 1st law: objects keep their velocity unless a force acts.\n` +
      `• 2nd law: F = ma — force equals mass times acceleration.\n` +
      `• 3rd law: every action has an equal and opposite reaction.\n` +
      `• Energy is conserved: it changes form (kinetic ↔ potential) but is never lost.\n\n` +
      `Worked example: a 2 kg ball with 5 m/s² acceleration needs F = 2 × 5 = 10 N. What force would a 4 kg object need for the same acceleration?`,
  },
  {
    keywords: ['reaction', 'bond', 'mole', 'acid', 'periodic', 'chemistry'],
    answer: (t) =>
      `${cap(t)} in a nutshell:\n\n` +
      `• Atoms bond to reach stable electron arrangements — ionic (transfer) or covalent (sharing).\n` +
      `• Moles convert between mass and particle counts: moles = mass ÷ molar mass.\n` +
      `• Acids donate H⁺ ions, bases accept them; pH below 7 is acidic.\n\n` +
      `Example: 18 g of water (H₂O, molar mass 18 g/mol) is exactly 1 mole ≈ 6.02 × 10²³ molecules.`,
  },
  {
    keywords: ['cell', 'dna', 'photosynthesis', 'biology', 'gene'],
    answer: (t) =>
      `Let's explore ${t}:\n\n` +
      `• Cells are the basic units of life — plant cells add a wall and chloroplasts.\n` +
      `• DNA stores instructions in genes; transcription makes RNA, translation makes proteins.\n` +
      `• Photosynthesis: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂.\n\n` +
      `Memory tip: "Mitochondria = powerhouse" — it releases energy as ATP. Quiz yourself: which organelle makes proteins? (Ribosomes!)`,
  },
  {
    keywords: ['essay', 'grammar', 'literature', 'english', 'writing'],
    answer: (t) =>
      `Tips for ${t}:\n\n` +
      `• Structure essays as Introduction → 3 body paragraphs → Conclusion.\n` +
      `• Each body paragraph: make a point, give evidence, explain how it supports you.\n` +
      `• Vary sentence length, and read your draft aloud to catch awkward phrasing.\n\n` +
      `Strong thesis formula: "Although X, Y is true because Z." Share your draft topic and I'll help you outline it.`,
  },
  {
    keywords: ['history', 'war', 'revolution', 'empire'],
    answer: (t) =>
      `Studying ${t} effectively:\n\n` +
      `• Focus on causes → events → consequences, not just dates.\n` +
      `• Timelines help you see chains of cause and effect.\n` +
      `• Practice explaining "why it mattered" in one sentence — that's what examiners reward.\n\n` +
      `Try it: pick one event from ${t} and tell me its single biggest consequence.`,
  },
  {
    keywords: ['code', 'programming', 'python', 'javascript', 'algorithm', 'computer'],
    answer: (t) =>
      `${cap(t)} essentials:\n\n` +
      `• Break problems into small functions that each do one thing.\n` +
      `• Loops repeat work; conditionals make decisions; lists hold collections.\n` +
      `• Big-O: nested loops over n items are O(n²) — look for ways to use one pass or a map.\n\n` +
      `Practice: write a function that returns the largest number in a list. Post your attempt and I'll review it!`,
  },
];

export function makeChatAnswer(question: string, subjects: Subject[]): string {
  const q = question.toLowerCase();
  const topicMatch = subjects.find((s) => q.includes(s.name.toLowerCase()));
  const subjectName = topicMatch ? topicMatch.name : 'this topic';

  const greeting = /^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(q);
  if (greeting) {
    return `Hello! I'm your AI study assistant. Ask me any academic question — maths, science, history, writing — or paste a problem you're stuck on, and I'll explain it step by step.`;
  }

  for (const t of CHAT_TOPICS) {
    if (t.keywords.some((k) => q.includes(k))) {
      return t.answer(subjectName);
    }
  }

  return `Here's how I'd approach a question like "${question.trim()}":\n\n` +
    `1. Identify what's actually being asked — underline the key terms.\n` +
    `2. Recall the relevant definitions or formulas for ${subjectName.toLowerCase()}.\n` +
    `3. Work through it step by step, checking each step as you go.\n` +
    `4. Sanity-check the final answer against the question.\n\n` +
    `For a deeper explanation, tell me which subject this is from and what you already know — I'll tailor the explanation, give a worked example, and suggest a practice problem.`;
}

export function makeDoubtAnswer(question: string, subjects: Subject[]): string {
  return makeChatAnswer(question, subjects);
}
