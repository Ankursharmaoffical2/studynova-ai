import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  Clock,
  FileText,
  Flame,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  UploadCloud,
  Zap,
  History,
  Activity,
  Pencil,
  Check,
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { db } from '../lib/db';
import {
  Chip,
  EmptyState,
  GlassCard,
  GradientButton,
  ProgressBar,
  ProgressRing,
  StatCard,
  StatusBadge,
} from '../components/ui/Primitives';
import { ActiveView, Subject, Exam, Task, StudySession, Note, QuizAttempt } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const EXAMPLE_PROMPTS = [
  'Explain Dijkstra’s algorithm step by step…',
  'Schrödinger समीकरण आसान भाषा में समझाओ…',
  'DBMS normalization 1NF to BCNF in Hinglish…',
  'Debug my JavaScript async/await code…',
  'Create a 7-day study plan for my finals…',
];

interface DashboardViewProps {
  setActiveView: (view: ActiveView) => void;
  openTutorWithPrompt: (prompt: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActiveView,
  openTutorWithPrompt,
}) => {
  const { user, profile, updateProfile } = useAuth();
  const { theme } = useTheme();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [quickAsk, setQuickAsk] = useState('');

  // Rotating typed placeholder for hero Ask AI input
  const [placeholder, setPlaceholder] = useState('');
  const [promptIdx, setPromptIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  // Subtle mouse-move parallax for hero illustration
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLDivElement>(null);

  // Inline editable daily study goal
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState<string>(String(profile?.daily_goal_hours || 4));
  const celebratedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPlaceholder(EXAMPLE_PROMPTS[0]);
      return;
    }
    const target = EXAMPLE_PROMPTS[promptIdx];
    const delay = deleting ? 26 : charIdx === target.length ? 1700 : 48;

    const timer = window.setTimeout(() => {
      if (!deleting && charIdx < target.length) {
        setCharIdx((c) => c + 1);
        setPlaceholder(target.slice(0, charIdx + 1));
      } else if (!deleting && charIdx === target.length) {
        setDeleting(true);
      } else if (deleting && charIdx > 0) {
        setCharIdx((c) => c - 1);
        setPlaceholder(target.slice(0, charIdx - 1));
      } else {
        setDeleting(false);
        setPromptIdx((i) => (i + 1) % EXAMPLE_PROMPTS.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charIdx, deleting, promptIdx]);

  useEffect(() => {
    if (!user) {
      setSubjects([]);
      setExams([]);
      setTasks([]);
      setSessions([]);
      setNotes([]);
      setAttempts([]);
      return;
    }
    async function loadData() {
      const [subList, exList, taskList, sessList, noteList, attList] = await Promise.all([
        db.getSubjects(user!.id),
        db.getExams(user!.id),
        db.getTasks(user!.id),
        db.getStudySessions(user!.id),
        db.getNotes(user!.id),
        db.getQuizAttempts(user!.id),
      ]);
      setSubjects(subList);
      setExams(exList);
      setTasks(taskList);
      setSessions(sessList);
      setNotes(noteList);
      setAttempts(attList);
    }
    loadData();
  }, [user]);

  useEffect(() => {
    if (profile?.daily_goal_hours) {
      setGoalDraft(String(profile.daily_goal_hours));
    }
  }, [profile?.daily_goal_hours]);

  // Real calculated metrics
  const todayStr = new Date().toISOString().split('T')[0];
  const todayMinutes = sessions
    .filter((s) => s.created_at.startsWith(todayStr))
    .reduce((acc, s) => acc + s.duration_minutes, 0);
  const todayHours = todayMinutes / 60;
  const dailyGoal = profile?.daily_goal_hours || 4.0;
  const goalPct = Math.min(100, Math.round((todayHours / dailyGoal) * 100));

  const now = Date.now();
  const weekCutoff = now - 7 * 86400000;
  const weeklyMinutes = sessions
    .filter((s) => new Date(s.created_at).getTime() >= weekCutoff)
    .reduce((acc, s) => acc + s.duration_minutes, 0);
  const weeklyHours = weeklyMinutes / 60;
  const weeklyGoalHours = dailyGoal * 7;
  const weeklyPct = Math.min(100, Math.round((weeklyHours / weeklyGoalHours) * 100));

  // One-time celebration when daily goal hits 100%
  useEffect(() => {
    if (goalPct >= 100 && todayMinutes > 0 && !celebratedRef.current) {
      celebratedRef.current = true;
      confetti({ particleCount: 65, spread: 70, origin: { y: 0.6 } });
    }
  }, [goalPct, todayMinutes]);

  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = tasks.filter((t) => !t.completed).length;

  const xp = profile?.xp || 0;
  const xpToNextLevel = 500;
  const xpPct = Math.min(100, Math.round(((xp % xpToNextLevel) / xpToNextLevel) * 100));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const nextExam = exams.find((e) => new Date(e.exam_date).getTime() >= now - 86400000) || null;
  const daysToNextExam = nextExam
    ? Math.max(0, Math.ceil((new Date(nextExam.exam_date).getTime() - now) / 86400000))
    : null;

  const handleSaveGoal = async () => {
    const val = Math.min(16, Math.max(0.5, parseFloat(goalDraft) || 4));
    if (user) {
      await updateProfile({ daily_goal_hours: val });
    }
    setGoalDraft(String(val));
    setEditingGoal(false);
  };

  const handleHeroMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width - 0.5) * 16;
    const ry = ((e.clientY - rect.top) / rect.height - 0.5) * 12;
    setParallax({ x: rx, y: ry });
  };

  const handleQuickAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAsk.trim()) return;
    openTutorWithPrompt(quickAsk.trim());
    setQuickAsk('');
  };

  // Weekly Area Chart with Aurora Gradient Fill
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayHours = [0, 0, 0, 0, 0, 0, 0];
  sessions
    .filter((s) => new Date(s.created_at).getTime() >= weekCutoff)
    .forEach((s) => {
      const idx = (new Date(s.created_at).getDay() + 6) % 7;
      dayHours[idx] += s.duration_minutes / 60;
    });

  const isDark = theme === 'dark';
  const chartData = {
    labels: dayLabels,
    datasets: [
      {
        label: 'Study Hours',
        data: dayHours.map((h) => Number(h.toFixed(2))),
        borderColor: '#A855F7',
        borderWidth: 2.5,
        tension: 0.4,
        fill: true,
        backgroundColor: (context: any) => {
          const { ctx, chartArea } = context.chart;
          if (!chartArea) return 'rgba(124,92,255,0.22)';
          const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          grad.addColorStop(0, 'rgba(124, 92, 255, 0.36)');
          grad.addColorStop(0.55, 'rgba(34, 211, 238, 0.14)');
          grad.addColorStop(1, 'rgba(236, 72, 153, 0.0)');
          return grad;
        },
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: '#22D3EE',
        pointBorderColor: isDark ? '#070B1A' : '#FFFFFF',
        pointBorderWidth: 2,
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 650 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? 'rgba(9,14,32,0.95)' : '#14172D',
        borderColor: 'rgba(168,85,247,0.4)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        titleColor: '#F8FAFC',
        bodyColor: '#CBD5E1',
        callbacks: {
          label: (ctx: any) => `${ctx.parsed.y.toFixed(1)} hrs logged`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: isDark ? '#94A3B8' : '#687096', font: { size: 11, family: 'JetBrains Mono' } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: Math.max(2, Math.ceil(dailyGoal)),
        border: { display: false },
        grid: { color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(124,92,252,0.08)' },
        ticks: { color: isDark ? '#94A3B8' : '#687096', font: { size: 11, family: 'JetBrains Mono' }, stepSize: 1 },
      },
    },
  };

  // Unified real Recent Activity feed
  const recentActivity = [
    ...sessions.slice(0, 4).map((s) => ({
      id: s.id,
      title: `${s.duration_minutes}m focus session`,
      sub: s.subject,
      time: s.created_at,
      dot: 'bg-[#7C5CFF]',
      view: 'focus-timer' as ActiveView,
    })),
    ...attempts.slice(0, 3).map((a) => ({
      id: a.id,
      title: `Quiz scored ${Math.round(a.percentage)}%`,
      sub: a.quiz_title || 'Practice Test',
      time: a.completed_at,
      dot: 'bg-[#22C55E]',
      view: 'practice-tests' as ActiveView,
    })),
    ...notes.slice(0, 3).map((n) => ({
      id: n.id,
      title: n.title,
      sub: `Note • ${n.subject}`,
      time: n.updated_at || n.created_at,
      dot: 'bg-[#38BDF8]',
      view: 'notes' as ActiveView,
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 5);

  const formatRelTime = (iso: string) => {
    const diffMin = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  };

  const quickActions = [
    {
      label: 'Generate Quiz',
      icon: CheckSquare,
      view: 'practice-tests' as ActiveView,
      cls: 'bg-[#7C5CFF]/12 border-[#7C5CFF]/30 text-[#6D4DF5] dark:text-[#C4B5FD] hover:shadow-[0_0_22px_-6px_rgba(124,92,255,0.65)]',
    },
    {
      label: 'Upload PDF Notes',
      icon: UploadCloud,
      view: 'notes' as ActiveView,
      cls: 'bg-[#38BDF8]/12 border-[#38BDF8]/30 text-[#0284C7] dark:text-[#7DD3FC] hover:shadow-[0_0_22px_-6px_rgba(56,189,248,0.65)]',
    },
    {
      label: 'Start Focus',
      icon: Clock,
      view: 'focus-timer' as ActiveView,
      cls: 'bg-[#22C55E]/12 border-[#22C55E]/30 text-[#15803D] dark:text-[#86EFAC] hover:shadow-[0_0_22px_-6px_rgba(34,197,94,0.65)]',
    },
    {
      label: 'Create Notes',
      icon: FileText,
      view: 'notes' as ActiveView,
      cls: 'bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#B45309] dark:text-[#FCD34D] hover:shadow-[0_0_22px_-6px_rgba(245,158,11,0.65)]',
    },
    {
      label: 'Practice Tests',
      icon: Sparkles,
      view: 'tools' as ActiveView,
      cls: 'bg-[#EC4899]/12 border-[#EC4899]/30 text-[#BE185D] dark:text-[#F9A8D4] hover:shadow-[0_0_22px_-6px_rgba(236,72,153,0.65)]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* ============================================================
          AURORA HERO CARD (3D STUDY SCENE + PARALLAX + ROTATING ASK AI)
          ============================================================ */}
      <motion.section
        ref={heroRef}
        onMouseMove={handleHeroMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[24px] border border-[#7C5CFF]/25 dark:border-white/10 bg-white/75 dark:bg-[#0B1024]/75 backdrop-blur-2xl shadow-[0_18px_56px_-18px_rgba(124,92,255,0.42)]"
      >
        {/* Blended 3D Isometric Aurora Background Image with Float & Parallax */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-[56%] overflow-hidden"
          style={{
            transform: `translate3d(${parallax.x * -0.7}px, ${parallax.y * -0.7}px, 0)`,
            transition: 'transform 0.25s ease-out',
          }}
        >
          <img
            src={isDark ? '/images/aurora-hero.jpg' : '/images/hero-study.jpg'}
            alt=""
            className="w-full h-full object-cover object-center hero-img-mask animate-hero-float opacity-90 dark:opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent dark:from-[#0B1024] dark:via-[#0B1024]/35 dark:to-transparent" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-2xl space-y-5">
          {/* Status chips */}
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="violet" pulse>
              {profile?.education_level || 'Student'} Track
            </Chip>
            {nextExam && (
              <Chip tone={daysToNextExam !== null && daysToNextExam <= 3 ? 'pink' : 'amber'}>
                <Calendar className="w-3 h-3" />
                {nextExam.title} in {daysToNextExam === 0 ? 'today' : `${daysToNextExam}d`}
              </Chip>
            )}
          </div>

          {/* Time-based Greeting with Aurora Gradient Name */}
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-[40px] sm:leading-[48px] font-bold tracking-tight text-[#14172D] dark:text-[#F8FAFC]">
              {greeting},{' '}
              <span className="nova-gradient-text">{profile?.full_name || 'Scholar'}</span>
            </h1>
            <p className="text-sm sm:text-[15px] sm:leading-[24px] text-[#434A6E] dark:text-[#CBD5E1] max-w-xl">
              Ask any question in English, Hindi, or Hinglish — powered by real streaming AI, grounded notes, and spaced repetition.
            </p>
          </div>

          {/* Glowing Gradient-Border Ask AI Bar */}
          <form onSubmit={handleQuickAskSubmit} className="max-w-xl pt-1">
            <div className="aurora-input-ring">
              <div className="flex items-center gap-2 rounded-[12.5px] bg-white/95 dark:bg-[#070B1A]/95 px-3 py-2">
                <Bot className="w-5 h-5 text-[#A855F7] shrink-0" />
                <input
                  type="text"
                  value={quickAsk}
                  onChange={(e) => setQuickAsk(e.target.value)}
                  placeholder={placeholder || 'Ask AI Tutor anything…'}
                  aria-label="Ask AI Tutor"
                  className="bg-transparent border-none outline-none flex-1 text-sm text-[#14172D] dark:text-white placeholder:text-[#687096] dark:placeholder:text-[#94A3B8] py-1"
                />
                <GradientButton type="submit" size="md" className="shrink-0">
                  <span>Ask AI</span>
                  <ArrowRight className="w-4 h-4" />
                </GradientButton>
              </div>
            </div>
          </form>

          {/* Accent Quick-Action Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <motion.button
                  key={action.label}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveView(action.view)}
                  className={`group inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-xs font-semibold backdrop-blur-md transition-shadow ${action.cls}`}
                >
                  <Icon className="w-3.5 h-3.5 transition-transform group-hover:rotate-6" />
                  <span>{action.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* ============================================================
          6 STAGGERED AURORA STAT CARDS
          ============================================================ */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Today's Focus"
          value={todayHours}
          decimals={1}
          suffix="h"
          hint={`${goalPct}% of ${dailyGoal}h goal`}
          icon={Clock}
          iconClass="text-[#7C5CFF] bg-[#7C5CFF]/15"
          progress={goalPct}
          delay={0.0}
          onClick={() => setActiveView('focus-timer')}
        />
        <StatCard
          label="Study Streak"
          value={profile?.streak_days || 0}
          suffix="d"
          hint="Daily consistency"
          icon={Flame}
          iconClass="text-[#F59E0B] bg-[#F59E0B]/15"
          animateIcon="animate-flame"
          delay={0.06}
          onClick={() => setActiveView('study-history')}
        />
        <StatCard
          label="Tasks Done"
          value={completedTasks}
          hint={`${pendingTasks} pending`}
          icon={Target}
          iconClass="text-[#22C55E] bg-[#22C55E]/15"
          delay={0.12}
          onClick={() => setActiveView('planner')}
        />
        <StatCard
          label="Scholar Rank"
          value={profile?.level || 1}
          prefix="Lv. "
          hint="Active tier"
          icon={Award}
          iconClass="text-[#38BDF8] bg-[#38BDF8]/15"
          delay={0.18}
          onClick={() => setActiveView('analytics')}
        />
        <StatCard
          label="Total XP"
          value={xp}
          hint={`${xpToNextLevel - (xp % xpToNextLevel)} XP to next level`}
          icon={Zap}
          iconClass="text-[#A855F7] bg-[#A855F7]/15"
          progress={xpPct}
          delay={0.24}
          onClick={() => setActiveView('analytics')}
        />
        <StatCard
          label="Weekly Progress"
          value={weeklyPct}
          suffix="%"
          hint={`${weeklyHours.toFixed(1)}h / ${weeklyGoalHours}h`}
          icon={TrendingUp}
          iconClass="text-[#EC4899] bg-[#EC4899]/15"
          progress={weeklyPct}
          delay={0.3}
          onClick={() => setActiveView('analytics')}
        />
      </div>

      {/* ============================================================
          WEEKLY STUDY ANALYTICS + CIRCULAR STUDY GOALS RINGS
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Weekly Area Chart */}
        <GlassCard className="lg:col-span-2 p-6" delay={0.15}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#22D3EE]" /> Weekly Study Analytics
              </h2>
              <p className="text-xs text-[#687096] dark:text-[#94A3B8] mt-0.5">
                Real hours logged over the past 7 days
              </p>
            </div>
            <button
              onClick={() => setActiveView('analytics')}
              className="text-xs font-semibold text-[#7C5CFF] dark:text-[#C4B5FD] hover:underline flex items-center gap-1"
            >
              Full report <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-56 relative">
            {weeklyMinutes > 0 ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <img
                  src={isDark ? '/images/empty-analytics.jpg' : '/images/empty-study.jpg'}
                  alt="Empty analytics"
                  loading="lazy"
                  className="w-36 h-24 object-cover rounded-2xl mb-3 border border-white/10"
                />
                <p className="text-sm font-semibold text-[#14172D] dark:text-white">
                  Start a focus session to see your week
                </p>
                <p className="text-xs text-[#687096] dark:text-[#94A3B8] mt-1">
                  Every Pomodoro you finish plots right here automatically.
                </p>
                <GradientButton size="sm" onClick={() => setActiveView('focus-timer')} className="mt-3">
                  <Clock className="w-3.5 h-3.5" /> Launch Focus Timer
                </GradientButton>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Circular Study Goals Rings + Editable Target */}
        <GlassCard className="p-6 flex flex-col justify-between" delay={0.2}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#22C55E]" /> Study Goals
                </h2>
                <p className="text-xs text-[#687096] dark:text-[#94A3B8] mt-0.5">Live daily & weekly rings</p>
              </div>
              {!editingGoal ? (
                <button
                  onClick={() => setEditingGoal(true)}
                  title="Edit daily target"
                  className="p-1.5 rounded-lg text-[#687096] hover:text-[#A855F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={16}
                    step={0.5}
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    aria-label="Daily goal hours"
                    className="nova-input w-14 px-2 py-1 text-xs font-mono text-center"
                  />
                  <button
                    onClick={handleSaveGoal}
                    aria-label="Save daily goal"
                    className="p-1.5 rounded-lg bg-[#22C55E]/20 text-[#22C55E] hover:bg-[#22C55E]/30 transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-around py-2">
              <div className="flex flex-col items-center gap-2">
                <ProgressRing percent={goalPct} size={96} stroke={9} id="daily" sublabel="Daily" />
                <span className="text-[11px] font-mono text-[#687096] dark:text-[#94A3B8]">
                  {todayHours.toFixed(1)}h / {dailyGoal}h
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <ProgressRing percent={weeklyPct} size={96} stroke={9} id="weekly" sublabel="Weekly" />
                <span className="text-[11px] font-mono text-[#687096] dark:text-[#94A3B8]">
                  {weeklyHours.toFixed(1)}h / {weeklyGoalHours}h
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex justify-between text-xs">
              <span className="text-[#434A6E] dark:text-[#CBD5E1] font-medium">Tasks completed</span>
              <span className="font-mono text-[#687096] dark:text-[#94A3B8]">
                {completedTasks}/{tasks.length}
              </span>
            </div>
            <ProgressBar
              percent={tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0}
              colorClass="bg-gradient-to-r from-[#22C55E] to-[#22D3EE]"
            />
          </div>
        </GlassCard>
      </div>

      {/* ============================================================
          MY SUBJECTS + UPCOMING EXAMS
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard className="lg:col-span-2 p-6 space-y-4" delay={0.22}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#A855F7]" /> My Subjects & Courses
            </h2>
            <button
              onClick={() => setActiveView('subjects')}
              className="text-xs font-semibold text-[#7C5CFF] dark:text-[#C4B5FD] hover:underline flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {subjects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {subjects.slice(0, 4).map((sub) => {
                const total = sub.topics?.length || 0;
                const done = sub.topics?.filter((t) => t.completed).length || 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <div
                    key={sub.id}
                    className="p-4 rounded-[16px] border border-black/[0.06] dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.03] hover:border-[#A855F7]/40 transition space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#14172D] dark:text-white truncate">{sub.name}</span>
                      <StatusBadge variant="accent">{sub.code || 'CORE'}</StatusBadge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#687096] dark:text-[#94A3B8]">
                        <span>{total > 0 ? `${done}/${total} topics` : 'No topics yet'}</span>
                        <span className="font-mono font-semibold text-[#A855F7]">{pct}%</span>
                      </div>
                      <ProgressBar percent={pct} />
                    </div>
                    <div className="flex items-center gap-2">
                      <GradientButton
                        size="sm"
                        className="flex-1"
                        onClick={() => openTutorWithPrompt(`Explain key concepts of ${sub.name} step by step`)}
                      >
                        Ask Tutor
                      </GradientButton>
                      <button
                        onClick={() => setActiveView('practice-tests')}
                        className="nova-btn-secondary h-8 px-3 text-xs"
                      >
                        Quiz
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              image="/images/empty-study.jpg"
              title="No subjects added yet"
              description="Add your subjects to unlock topic progress, notes, flashcards, and quizzes."
              action={
                <GradientButton size="sm" onClick={() => setActiveView('subjects')}>
                  <Plus className="w-3.5 h-3.5" /> Add Subject
                </GradientButton>
              }
            />
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4" delay={0.26}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#EC4899]" /> Upcoming Exams
            </h2>
            <button
              onClick={() => setActiveView('exam-prep')}
              className="text-xs font-semibold text-[#7C5CFF] dark:text-[#C4B5FD] hover:underline"
            >
              View all
            </button>
          </div>

          {exams.length > 0 ? (
            <div className="space-y-2.5">
              {exams.slice(0, 4).map((ex) => {
                const daysLeft = Math.max(0, Math.ceil((new Date(ex.exam_date).getTime() - now) / 86400000));
                const urgent = daysLeft <= 5;
                return (
                  <button
                    key={ex.id}
                    onClick={() => setActiveView('exam-prep')}
                    className="w-full text-left p-3.5 rounded-[14px] border border-black/[0.06] dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.03] hover:border-[#A855F7]/40 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14172D] dark:text-white truncate">{ex.title}</div>
                      <div className="text-[11px] text-[#687096] dark:text-[#94A3B8] truncate">
                        {ex.subject} • Target {ex.target_score}
                      </div>
                    </div>
                    <Chip tone={urgent ? 'pink' : 'violet'}>
                      {daysLeft === 0 ? 'Today' : `${daysLeft}d`}
                    </Chip>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Calendar}
              title="No exams scheduled"
              description="Add an exam target for countdowns and AI revision roadmaps."
              action={
                <button onClick={() => setActiveView('exam-prep')} className="nova-btn-secondary h-8 px-3 text-xs gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add Exam
                </button>
              }
            />
          )}
        </GlassCard>
      </div>

      {/* ============================================================
          RECENT NOTES + RECENT ACTIVITY
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard className="p-6 space-y-4" delay={0.28}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#38BDF8]" /> Continue Learning & Recent Notes
            </h2>
            <button
              onClick={() => setActiveView('notes')}
              className="text-xs font-semibold text-[#7C5CFF] dark:text-[#C4B5FD] hover:underline"
            >
              Open notes
            </button>
          </div>
          {notes.length > 0 ? (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {notes.slice(0, 4).map((note) => (
                <button
                  key={note.id}
                  onClick={() => setActiveView('notes')}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:opacity-80 transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#14172D] dark:text-white truncate">{note.title}</div>
                    <div className="text-[11px] text-[#687096] dark:text-[#94A3B8] truncate">{note.subject}</div>
                  </div>
                  <span className="text-[10px] font-mono text-[#687096] dark:text-[#94A3B8] shrink-0">
                    {formatRelTime(note.updated_at || note.created_at)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No notes yet"
              description="Upload a PDF or draft markdown notes to continue right here."
              action={
                <button onClick={() => setActiveView('notes')} className="nova-btn-secondary h-8 px-3 text-xs">
                  Create first note
                </button>
              }
            />
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4" delay={0.32}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14172D] dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#22C55E]" /> Recent Activity
            </h2>
            <button
              onClick={() => setActiveView('study-history')}
              className="text-xs font-semibold text-[#7C5CFF] dark:text-[#C4B5FD] hover:underline"
            >
              Timeline
            </button>
          </div>
          {recentActivity.length > 0 ? (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {recentActivity.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.view)}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:opacity-80 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${item.dot}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#14172D] dark:text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-[#687096] dark:text-[#94A3B8] truncate">{item.sub}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#687096] dark:text-[#94A3B8] shrink-0">
                    {formatRelTime(item.time)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={History}
              title="No activity recorded yet"
              description="Complete a focus session, quiz, or note to populate your timeline."
            />
          )}
        </GlassCard>
      </div>
    </div>
  );
};
