import { Send, Trash2, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { ChatMessage, Subject } from '../lib/types';
import { makeChatAnswer } from '../lib/tutor';
import { Avatar, TypingDots } from '../components/ui';

const STARTERS = [
  'Explain photosynthesis step by step',
  'How do I solve quadratic equations?',
  'Explain Newton’s three laws with examples',
  'Tips to write a strong essay conclusion',
];

export default function ChatView() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    (async () => {
      const [msgRes, subRes] = await Promise.all([
        supabase.from('chat_messages').select('*').order('created_at'),
        supabase.from('subjects').select('*').order('id'),
      ]);
      if (msgRes.data) setMessages(msgRes.data);
      if (subRes.data) setSubjects(subRes.data);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || thinking) return;
    setInput('');

    const { data: userMsg, error } = await supabase
      .from('chat_messages')
      .insert({ role: 'user', content })
      .select()
      .single();
    if (error || !userMsg) return;
    setMessages((m) => [...m, userMsg]);
    setThinking(true);

    // Simulated thinking delay so the assistant feels responsive.
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 500));
    const answer = makeChatAnswer(content, subjects);

    const { data: aiMsg } = await supabase
      .from('chat_messages')
      .insert({ role: 'assistant', content: answer, subject_id: userMsg.subject_id ?? null })
      .select()
      .single();
    setThinking(false);
    if (aiMsg) setMessages((m) => [...m, aiMsg]);
    inputRef.current?.focus();
  }

  async function clearChat() {
    await supabase.from('chat_messages').delete().neq('id', 0);
    setMessages([]);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-1 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Tutor Chat</h1>
          <p className="text-sm text-slate-500">
            Ask anything academic — get clear, step-by-step explanations.
          </p>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat} className="btn-ghost !px-3" title="Clear conversation">
            <Trash2 size={16} />
            <span className="hidden sm:inline">Clear</span>
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className="card flex-1 overflow-y-auto p-4 sm:p-6"
        style={{ minHeight: '55vh', maxHeight: 'calc(100vh - 240px)' }}
      >
        {loading ? null : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <Avatar />
            <div>
              <p className="font-semibold text-slate-800">Hi! I'm your AI study buddy.</p>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Ask a question from any subject and I'll explain it step by step, with examples
                you can practice.
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="badge border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Sparkles size={12} className="text-blue-500" />
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end animate-fade-up">
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2.5 animate-fade-up">
                  <Avatar />
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-md bg-slate-100 px-4 py-2.5 text-sm leading-relaxed text-slate-800">
                    {m.content}
                  </div>
                </div>
              )
            )}
            {thinking && (
              <div className="flex items-start gap-2.5">
                <Avatar />
                <div className="rounded-2xl rounded-tl-md bg-slate-100 px-2">
                  <TypingDots />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <form
        className="flex items-end gap-2 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          placeholder="Type your question… e.g. “Explain photosynthesis”"
          className="input resize-none py-3"
          style={{ minHeight: 48 }}
        />
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="btn-primary h-12 !px-5"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
