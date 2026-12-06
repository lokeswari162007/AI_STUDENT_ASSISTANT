import { useState } from 'react';
import Sidebar, { type ViewId } from './components/Sidebar';
import DashboardView from './views/DashboardView';
import ChatView from './views/ChatView';
import TimetableView from './views/TimetableView';
import NotesView from './views/NotesView';
import QuizView from './views/QuizView';
import DoubtsView from './views/DoubtsView';

function App() {
  const [view, setView] = useState<ViewId>('dashboard');

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar active={view} onNavigate={setView} />
      <main className="lg:pl-72">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          {view === 'dashboard' && <DashboardView onNavigate={setView} />}
          {view === 'chat' && <ChatView />}
          {view === 'timetable' && <TimetableView />}
          {view === 'notes' && <NotesView />}
          {view === 'quiz' && <QuizView />}
          {view === 'doubts' && <DoubtsView />}
        </div>
      </main>
    </div>
  );
}

export default App;
