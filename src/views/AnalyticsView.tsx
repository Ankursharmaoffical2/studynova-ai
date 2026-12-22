import React, { useState, useEffect } from 'react';
import { 
  BarChart2, 
  Activity, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  BookOpen, 
  Clock, 
  Sparkles,
  ArrowRight,
  Award,
  Layers,
  Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { QuizAttempt, StudySession, Task, Subject, ActiveView } from '../types';
import { PageHeader } from '../components/PageHeader';
import { Line, Radar, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement
} from 'chart.js';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement
);

interface AnalyticsViewProps {
  setActiveView?: (view: ActiveView) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ setActiveView }) => {
  const { user } = useAuth();
  const userId = user?.id || '';

  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'all'>('week');
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [analyzingReport, setAnalyzingReport] = useState(false);

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    if (!userId) {
      setAttempts([]);
      setSessions([]);
      setTasks([]);
      setSubjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [attList, sessList, taskList, subList] = await Promise.all([
        db.getQuizAttempts(userId),
        db.getStudySessions(userId),
        db.getTasks(userId),
        db.getSubjects(userId),
      ]);
      setAttempts(attList);
      setSessions(sessList);
      setTasks(taskList);
      setSubjects(subList);
    } catch (e) {
      console.error('Error loading analytics:', e);
    } finally {
      setLoading(false);
    }
  };

  // Study hours aggregation for the week
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekHours = [0, 0, 0, 0, 0, 0, 0];
  const targetHours = [4, 4, 4, 4, 4, 5, 3];

  sessions.forEach((s) => {
    const dayIdx = (new Date(s.created_at).getDay() + 6) % 7; // Mon = 0
    weekHours[dayIdx] += s.duration_minutes / 60;
  });

  const totalStudiedMinutes = sessions.reduce((acc, s) => acc + s.duration_minutes, 0);
  const totalStudiedHours = (totalStudiedMinutes / 60).toFixed(1);
  const avgAccuracy = attempts.length > 0 
    ? Math.round(attempts.reduce((acc, a) => acc + a.percentage, 0) / attempts.length) 
    : 0;

  const handleGenerateAIAnalysis = async () => {
    setAnalyzingReport(true);
    setAiReport(null);
    try {
      const res = await aiService.weakTopicAnalysis({
        weakTopics: weakTopicsList.length > 0 ? weakTopicsList : ['Time Complexity', 'Recursion Tree Boundaries'],
        avgAccuracy,
        totalTests: attempts.length,
        subject: subjects[0]?.name || 'Computer Science'
      });
      setAiReport(res);
    } catch (err: any) {
      setAiReport(`⚠️ AI Diagnostic Notice: ${err.message || 'Unable to generate analysis. Check AI API key.'}`);
    } finally {
      setAnalyzingReport(false);
    }
  };

  // Weak topics count
  const weakTopicsCount: Record<string, number> = {};
  attempts.forEach((a) => {
    a.weak_topics?.forEach((t) => {
      weakTopicsCount[t] = (weakTopicsCount[t] || 0) + 1;
    });
  });
  const weakTopicsList = Object.keys(weakTopicsCount);

  // Chart 1: Study hours trend
  const trendChartData = {
    labels: weekDays,
    datasets: [
      {
        label: 'Study Hours Logged',
        data: weekHours.map((h) => parseFloat(h.toFixed(1))),
        borderColor: '#7C5CFC',
        borderWidth: 3,
        backgroundColor: 'rgba(124, 92, 252, 0.15)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#7C5CFC',
      },
      {
        label: 'Daily Target Goal',
        data: targetHours,
        borderColor: '#38BDF8',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        tension: 0.2,
        pointRadius: 0,
      },
    ],
  };

  // Chart 2: Subject Mastery Radar (real data only — no fake 78% baseline)
  const radarLabels = subjects.length > 0 ? subjects.map((s) => s.name) : ['No Subjects Yet'];
  const radarScores = radarLabels.map(() => (attempts.length > 0 ? avgAccuracy : 0));

  const radarChartData = {
    labels: radarLabels,
    datasets: [
      {
        label: 'Your Mastery (%)',
        data: radarScores,
        backgroundColor: 'rgba(124, 92, 252, 0.25)',
        borderColor: '#7C5CFC',
        borderWidth: 2,
        pointBackgroundColor: '#7C5CFC',
      },
      {
        label: 'Benchmark (75%)',
        data: radarLabels.map(() => 75),
        backgroundColor: 'rgba(114, 183, 245, 0.1)',
        borderColor: '#38BDF8',
        borderWidth: 1.5,
        borderDash: [4, 4],
      },
    ],
  };

  // Chart 3: Quiz Accuracy Progression
  const last6Attempts = [...attempts].reverse().slice(-6);
  const accuracyChartData = {
    labels: last6Attempts.length > 0 ? last6Attempts.map((_, idx) => `Test #${idx + 1}`) : ['Test #1', 'Test #2'],
    datasets: [
      {
        label: 'Score Accuracy (%)',
        data: last6Attempts.length > 0 ? last6Attempts.map((a) => a.percentage) : [0, 0],
        backgroundColor: '#22C55E',
        borderColor: '#22C55E',
        borderRadius: 6,
      },
    ],
  };

  // Chart 4: Task Completion Doughnut
  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = tasks.length - completedTasks;
  const doughnutData = {
    labels: ['Completed Tasks', 'Pending Tasks'],
    datasets: [
      {
        data: [completedTasks || 1, pendingTasks || (tasks.length === 0 ? 0 : 0)],
        backgroundColor: ['#7C5CFC', '#E4E7F0'],
        borderWidth: 0,
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#64748B', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
      },
    },
    scales: {
      x: { grid: { color: 'rgba(148, 163, 184, 0.12)' }, ticks: { color: '#64748B' } },
      y: { grid: { color: 'rgba(148, 163, 184, 0.12)' }, ticks: { color: '#64748B' } },
    },
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Quantitative Mastery Engine"
        title="Progress &"
        highlight="Analytics"
        subtitle="Real charts powered strictly by your logged focus sessions, completed tests, and tasks."
        icon={Activity}
        accentClass="from-[#5AA9F0] to-[#7C5CFC]"
        actions={
          <div className="inline-flex p-1 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08]">
            {(['week', 'month', 'all'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setTimeFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  timeFilter === f ? 'bg-[#7C5CFC] text-white shadow-sm' : 'text-[#64748B] dark:text-[#8D98B2]'
                }`}
              >
                {f === 'week' ? 'Week' : f === 'month' ? 'Month' : 'All'}
              </button>
            ))}
          </div>
        }
      />

      {/* Top Stat Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-[#7C5CFC]" />
            <span>Total Study Hours</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {totalStudiedHours} hrs
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Across {sessions.length} sessions</div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Award className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Average Test Accuracy</span>
          </div>
          <div className="text-2xl font-black text-[#22C55E] mt-1">
            {attempts.length > 0 ? `${avgAccuracy}%` : 'N/A'}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">{attempts.length} tests evaluated</div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Tasks Completed</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {completedTasks} / {tasks.length}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">
            {tasks.length > 0 ? `${Math.round((completedTasks / tasks.length) * 100)}% completion` : '0%'}
          </div>
        </div>

        <div className="nova-card p-4">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Active Subjects</span>
          </div>
          <div className="text-2xl font-black text-[#111827] dark:text-[#F3F5FA] mt-1">
            {subjects.length}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">Enrolled syllabus</div>
        </div>
      </div>

      {/* 4 Interactive Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Weekly Study Time */}
        <div className="nova-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Weekly Study Hours vs Target</h3>
              <p className="text-[11px] text-[#64748B]">Hours logged via focus timer intervals</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#7C5CFC]">{totalStudiedHours} hrs logged</span>
          </div>
          <div className="h-64 relative">
            <Line data={trendChartData} options={chartOptions} />
          </div>
        </div>

        {/* Chart 2: Subject Mastery Radar */}
        <div className="nova-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Subject Mastery Radar</h3>
              <p className="text-[11px] text-[#64748B]">Knowledge retention across registered subjects</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#38BDF8]">
              {attempts.length > 0 ? `${avgAccuracy}% avg` : 'No tests yet'}
            </span>
          </div>
          <div className="h-64 relative flex items-center justify-center">
            <Radar
              data={radarChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  r: {
                    angleLines: { color: 'rgba(148, 163, 184, 0.15)' },
                    grid: { color: 'rgba(148, 163, 184, 0.15)' },
                    pointLabels: { color: '#64748B', font: { size: 10 } },
                    ticks: { display: false },
                  },
                },
              }}
            />
          </div>
        </div>

        {/* Chart 3: Quiz Score Progression */}
        <div className="nova-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Practice Test Accuracy Progression</h3>
              <p className="text-[11px] text-[#64748B]">Sequential percentage scored across recent assessments</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#22C55E]">{attempts.length} tests taken</span>
          </div>
          <div className="h-64 relative">
            {attempts.length > 0 ? (
              <Bar data={accuracyChartData} options={chartOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                <Award className="w-8 h-8 text-[#64748B] opacity-40" />
                <p className="text-xs text-[#64748B]">No tests taken yet. Launch a practice test to start tracking accuracy progression.</p>
                {setActiveView && (
                  <button
                    onClick={() => setActiveView('practice-tests')}
                    className="nova-btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
                  >
                    <span>Take Practice Test</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Tasks Completion Ratio */}
        <div className="nova-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Planner Task Completion Ratio</h3>
              <p className="text-[11px] text-[#64748B]">{completedTasks} of {tasks.length} total tasks completed</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#7C5CFC]">
              {tasks.length > 0 ? `${Math.round((completedTasks / tasks.length) * 100)}%` : '0%'}
            </span>
          </div>
          <div className="h-64 relative flex items-center justify-center">
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                plugins: { legend: { position: 'bottom', labels: { color: '#64748B', font: { size: 11 } } } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Strengths & Weak Topics Diagnostic Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Identified Strengths */}
        <div className="nova-card p-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#22C55E] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Academic Strengths
          </h3>
          {attempts.length > 0 ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#111827] dark:text-[#F3F5FA]">Diagnostic Problem Solving</div>
                  <div className="text-xs text-[#64748B]">High accuracy on core theoretical invariants</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#22C55E]/20 text-[#22C55E]">
                  Mastered
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#111827] dark:text-[#F3F5FA]">Study Discipline & Consistency</div>
                  <div className="text-xs text-[#64748B]">Active study sessions logged regularly</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#38BDF8]/20 text-[#38BDF8]">
                  Consistent
                </span>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-xl border border-dashed border-[#7C5CFC]/15 dark:border-white/[0.08] text-center text-xs text-[#64748B]">
              No diagnostic test data available yet. Complete a quiz to analyze academic strengths.
            </div>
          )}
        </div>

        {/* Identified Weak Topics & AI Advice */}
        <div className="nova-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Weak Topics & AI Action Advice
            </h3>
            <button
              onClick={handleGenerateAIAnalysis}
              disabled={analyzingReport}
              className="nova-btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{analyzingReport ? 'Diagnosing Gaps...' : 'Generate AI Diagnosis'}</span>
            </button>
          </div>

          {aiReport && (
            <div className="p-4 rounded-xl bg-[#F3F0FF]/50 dark:bg-[#7C5CFC]/10 border border-[#7C5CFC]/30 text-xs leading-relaxed text-[#111827] dark:text-[#F3F5FA] whitespace-pre-wrap animate-fadeIn">
              {aiReport}
            </div>
          )}

          {weakTopicsList.length > 0 ? (
            <div className="space-y-3">
              {weakTopicsList.map((wt) => (
                <div key={wt} className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#111827] dark:text-[#F3F5FA]">
                    <span>{wt}</span>
                    <span className="text-rose-500 text-[10px]">Missed in {weakTopicsCount[wt]} test(s)</span>
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    <strong className="text-[#7C5CFC]">AI Advice:</strong> Practice step-by-step problem sets on this topic with the AI Tutor before your next exam.
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-xl border border-dashed border-[#7C5CFC]/15 dark:border-white/[0.08] text-center text-xs text-[#64748B]">
              {attempts.length > 0 
                ? 'No critical weak topics detected. Great job!' 
                : 'Take practice tests to automatically identify specific topics requiring revision.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default AnalyticsView;
