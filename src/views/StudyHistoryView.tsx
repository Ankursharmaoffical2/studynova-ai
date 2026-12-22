import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/db';
import { StudySession, QuizAttempt, Note, Subject } from '../types';
import { PageHeader } from '../components/PageHeader';
import { 
  History, 
  Clock, 
  Award, 
  BookOpen, 
  CheckCircle2, 
  Filter, 
  Calendar,
  Layers,
  FileText,
  TrendingUp,
  BrainCircuit
} from 'lucide-react';

interface TimelineItem {
  id: string;
  type: 'session' | 'test' | 'note';
  title: string;
  subject: string;
  meta: string;
  date: string;
  timestamp: number;
}

export const StudyHistoryView: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id || '';

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Filters
  const [filterType, setFilterType] = useState<'all' | 'session' | 'test' | 'note'>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');

  useEffect(() => {
    loadAllHistory();
  }, [userId]);

  const loadAllHistory = async () => {
    if (!userId) {
      setSessions([]);
      setAttempts([]);
      setNotes([]);
      setSubjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [sessData, attData, noteData, subjData] = await Promise.all([
        db.getStudySessions(userId),
        db.getQuizAttempts(userId),
        db.getNotes(userId),
        db.getSubjects(userId)
      ]);
      setSessions(sessData);
      setAttempts(attData);
      setNotes(noteData);
      setSubjects(subjData);
    } catch (e) {
      console.error('Error loading history:', e);
    } finally {
      setLoading(false);
    }
  };

  // Build unified chronological timeline
  const timeline: TimelineItem[] = [];

  sessions.forEach(s => {
    timeline.push({
      id: s.id,
      type: 'session',
      title: `${s.duration_minutes}m Deep Focus Interval (${s.mode})`,
      subject: s.subject || 'General Studies',
      meta: s.notes || 'Completed focus block',
      date: s.created_at,
      timestamp: new Date(s.created_at).getTime()
    });
  });

  attempts.forEach(a => {
    timeline.push({
      id: a.id,
      type: 'test',
      title: `Practice Test: ${a.quiz_title || 'Academic Assessment'}`,
      subject: 'Computer Science',
      meta: `Score: ${a.score}/${a.total_questions} (${Math.round(a.percentage)}%)`,
      date: a.completed_at,
      timestamp: new Date(a.completed_at).getTime()
    });
  });

  notes.forEach(n => {
    timeline.push({
      id: n.id,
      type: 'note',
      title: `Created Note: ${n.title}`,
      subject: n.subject,
      meta: `${n.tags?.length || 0} tags attached`,
      date: n.created_at,
      timestamp: new Date(n.created_at).getTime()
    });
  });

  // Sort descending
  timeline.sort((a, b) => b.timestamp - a.timestamp);

  // Apply filters
  const filteredTimeline = timeline.filter(item => {
    const typeMatch = filterType === 'all' || item.type === filterType;
    const subjMatch = filterSubject === 'all' || item.subject.toLowerCase() === filterSubject.toLowerCase();
    return typeMatch && subjMatch;
  });

  // Aggregated calculations
  const totalMinutes = sessions.reduce((acc, curr) => acc + curr.duration_minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const avgTestScore = attempts.length > 0
    ? Math.round(attempts.reduce((a, b) => a + b.percentage, 0) / attempts.length)
    : 0;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Activity Audit"
        title="Study History &"
        highlight="Timeline"
        subtitle="Your real chronological log of focus intervals, evaluated practice tests, and saved smart notes."
        icon={History}
        accentClass="from-[#38BDF8] to-[#7C5CFC]"
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-[#7C5CFC]" />
            <span>Total Study Hours</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {totalHours}h
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Across all focus sessions</div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Sessions Logged</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {sessions.length}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Completed intervals</div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Award className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Tests Completed</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {attempts.length}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Mock assessments</div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <TrendingUp className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Avg Test Accuracy</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {avgTestScore}%
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Cumulative accuracy</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="nova-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Type pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-[#64748B] font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'all'
                ? 'bg-[#7C5CFC] text-white'
                : 'bg-[#F3F0FF] dark:bg-[#0D1328]/70 text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            All Types
          </button>
          <button
            onClick={() => setFilterType('session')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'session'
                ? 'bg-[#7C5CFC] text-white'
                : 'bg-[#F3F0FF] dark:bg-[#0D1328]/70 text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Focus Sessions
          </button>
          <button
            onClick={() => setFilterType('test')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'test'
                ? 'bg-[#7C5CFC] text-white'
                : 'bg-[#F3F0FF] dark:bg-[#0D1328]/70 text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Tests
          </button>
          <button
            onClick={() => setFilterType('note')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'note'
                ? 'bg-[#7C5CFC] text-white'
                : 'bg-[#F3F0FF] dark:bg-[#0D1328]/70 text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Notes
          </button>
        </div>

        {/* Subject filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#64748B] font-semibold shrink-0">Subject:</span>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="nova-input text-xs py-1.5 w-auto"
          >
            <option value="all">All Subjects</option>
            {subjects.map(s => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Timeline List */}
      <div className="space-y-3">
        {loading ? (
          <div className="nova-card p-12 text-center text-xs text-[#64748B]">Loading study records...</div>
        ) : filteredTimeline.length === 0 ? (
          <div className="nova-card p-10 text-center space-y-3 animate-fade-in">
            <img src="/images/empty-study.jpg" alt="Empty study history" className="w-40 h-28 object-cover rounded-2xl mx-auto mix-blend-multiply dark:mix-blend-normal" />
            <h4 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">No Study Records Yet</h4>
            <p className="text-xs text-[#64748B] max-w-sm mx-auto">
              Start a focus timer, take a practice test, or create a note — your real activity logs will appear here automatically.
            </p>
          </div>
        ) : (
          filteredTimeline.map(item => (
            <div
              key={item.id}
              className="nova-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#7C5CFC]/40 transition-colors"
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  item.type === 'session'
                    ? 'bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]'
                    : item.type === 'test'
                    ? 'bg-[#22C55E]/10 text-[#22C55E]'
                    : 'bg-[#38BDF8]/10 text-[#38BDF8]'
                }`}>
                  {item.type === 'session' && <Clock className="w-4 h-4" />}
                  {item.type === 'test' && <Award className="w-4 h-4" />}
                  {item.type === 'note' && <FileText className="w-4 h-4" />}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C5CFC]">
                      {item.subject}
                    </span>
                    <span className="text-[#64748B] text-xs">•</span>
                    <span className="text-[11px] text-[#64748B]">
                      {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA] mt-0.5">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#8D98B2] mt-0.5">
                    {item.meta}
                  </p>
                </div>
              </div>

              <div className="self-end sm:self-center">
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                  item.type === 'session'
                    ? 'bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]'
                    : item.type === 'test'
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                }`}>
                  {item.type === 'session' ? 'Focus Interval' : item.type === 'test' ? 'Test Evaluated' : 'Knowledge Note'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
export default StudyHistoryView;
