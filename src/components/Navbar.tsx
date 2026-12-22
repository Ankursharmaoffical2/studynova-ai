import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Search,
  Flame,
  Zap,
  Database,
  LogOut,
  User,
  Sun,
  Moon,
  Menu,
  Bell,
  ChevronDown,
  Settings,
  History,
  Calendar,
  CheckSquare,
  Cpu,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { aiService } from '../lib/ai';
import { db } from '../lib/db';
import { ActiveView } from '../types';

interface NavbarProps {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  openSearch: () => void;
  openSupabaseSettings: () => void;
  openAISettings: () => void;
  openAuthModal: () => void;
  toggleMobileMenu: () => void;
}

interface RealNotification {
  id: string;
  title: string;
  detail: string;
  kind: 'info' | 'warning' | 'success';
  view?: ActiveView;
  action?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  setActiveView,
  openSearch,
  openSupabaseSettings,
  openAISettings,
  openAuthModal,
  toggleMobileMenu,
}) => {
  const { user, profile, signOut, isSupabaseOnline } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [aiStatus, setAiStatus] = useState<'checking' | 'ready' | 'needs-key' | 'offline'>('checking');
  const [aiLabel, setAiLabel] = useState('AI Engine');

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<RealNotification[]>([]);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Check real backend AI status & derive genuine notifications
  useEffect(() => {
    let mounted = true;
    async function refreshStatus() {
      const health = await aiService.getHealth();
      if (!mounted) return;

      const items: RealNotification[] = [];

      if (!health.serverOnline) {
        setAiStatus('offline');
        setAiLabel('AI Offline');
        items.push({
          id: 'ai-offline',
          title: 'AI backend server is offline',
          detail: 'Start server with "pnpm run server" or run.bat to enable live LLM answers.',
          kind: 'warning',
          action: openAISettings,
        });
      } else if (health.provider === 'ollama' || health.hasApiKey) {
        setAiStatus('ready');
        setAiLabel(health.provider ? health.provider.toUpperCase() : 'AI Ready');
        items.push({
          id: 'ai-ready',
          title: `AI Engine ready (${health.model || health.provider})`,
          detail: 'Connected via backend proxy. Open AI Engine to test or switch models.',
          kind: 'success',
          action: openAISettings,
        });
      } else {
        setAiStatus('needs-key');
        setAiLabel('Configure AI');
        items.push({
          id: 'ai-key',
          title: 'AI API key not configured',
          detail: 'Add a Gemini, Groq, OpenAI, Claude key or switch to local Ollama.',
          kind: 'warning',
          action: openAISettings,
        });
      }

      if (user) {
        try {
          const [exams, tasks] = await Promise.all([db.getExams(user.id), db.getTasks(user.id)]);
          const upcoming = exams.filter((ex) => {
            const days = Math.ceil((new Date(ex.exam_date).getTime() - Date.now()) / 86400000);
            return days >= 0 && days <= 7;
          });
          upcoming.slice(0, 2).forEach((ex) => {
            const days = Math.max(0, Math.ceil((new Date(ex.exam_date).getTime() - Date.now()) / 86400000));
            items.push({
              id: `exam-${ex.id}`,
              title: `${ex.title} in ${days === 0 ? 'today' : `${days}d`}`,
              detail: `${ex.subject} • Target ${ex.target_score}`,
              kind: days <= 2 ? 'warning' : 'info',
              view: 'exam-prep',
            });
          });

          const pending = tasks.filter((t) => !t.completed).length;
          if (pending > 0) {
            items.push({
              id: 'pending-tasks',
              title: `${pending} pending study task${pending > 1 ? 's' : ''}`,
              detail: 'Open Study Planner to review and complete today’s list.',
              kind: 'info',
              view: 'planner',
            });
          }
        } catch {}
      }

      if (mounted) setNotifications(items);
    }

    refreshStatus();
    const timer = window.setInterval(refreshStatus, 60000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [user, openAISettings]);

  const warningCount = notifications.filter((n) => n.kind === 'warning').length;

  return (
    <header className="sticky top-0 z-30 h-16 px-3 sm:px-5 flex items-center justify-between gap-3 nova-glass">
      {/* Left: Mobile menu + Brand */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={toggleMobileMenu}
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] dark:text-[#8D98B2] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] hover:text-[#111827] dark:hover:text-[#F3F5FA] transition"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={() => setActiveView('dashboard')}
          className="flex items-center gap-2 group focus:outline-none"
        >
          <div className="w-7 h-7 rounded-lg bg-[#7C5CFC] flex items-center justify-center text-white shadow-sm group-hover:bg-[#6C4CEB] transition">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-[#111827] dark:text-[#F3F5FA]">
            StudyNova <span className="text-[#7C5CFC] dark:text-[#8B70FF]">AI</span>
          </span>
        </button>
      </div>

      {/* Center: Command Search Trigger */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
        <button
          onClick={openSearch}
          className="w-full h-9 flex items-center justify-between px-3 rounded-lg bg-[#F1F3F9] dark:bg-[#0A0E17] border border-[#E4E7F0] dark:border-[#1F2940] text-[#64748B] dark:text-[#8D98B2] hover:border-[#CBD5E1] dark:hover:border-[#2C3A57] hover:text-[#111827] dark:hover:text-[#F3F5FA] transition text-xs"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Search pages, subjects, tools…</span>
          </span>
          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-[#161E31] text-[10px] font-mono text-[#64748B] dark:text-[#8D98B2] border border-[#E4E7F0] dark:border-[#1F2940]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Status Pills, Metrics, Notifications, Theme, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Mobile Search Icon */}
        <button
          onClick={openSearch}
          className="md:hidden p-1.5 rounded-lg text-[#64748B] dark:text-[#8D98B2] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] transition"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Live AI Engine Status Pill */}
        <button
          onClick={openAISettings}
          title={
            aiStatus === 'ready'
              ? `Live LLM connected (${aiLabel}) — click to configure`
              : aiStatus === 'offline'
              ? 'Backend offline — run pnpm run server or run.bat'
              : 'Click to configure your real LLM provider'
          }
          className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[11px] font-medium transition hover:scale-[1.02] ${
            aiStatus === 'ready'
              ? 'bg-[#22C55E]/12 border-[#22C55E]/30 text-[#15803D] dark:text-[#86EFAC]'
              : aiStatus === 'offline'
              ? 'bg-rose-500/12 border-rose-500/30 text-rose-600 dark:text-rose-300'
              : 'bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#B45309] dark:text-[#FCD34D]'
          }`}
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                aiStatus === 'ready' ? 'bg-[#22C55E]' : aiStatus === 'offline' ? 'bg-rose-500' : 'bg-[#F59E0B]'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                aiStatus === 'ready' ? 'bg-[#22C55E]' : aiStatus === 'offline' ? 'bg-rose-500' : 'bg-[#F59E0B]'
              }`}
            />
          </span>
          <Cpu className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">{aiLabel}</span>
        </button>

        {/* Storage Engine Status */}
        <button
          onClick={openSupabaseSettings}
          title={isSupabaseOnline ? 'Connected to Supabase cloud database' : 'Local-first storage active. Click to configure Supabase.'}
          className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#E4E7F0] dark:border-[#1F2940] bg-white dark:bg-[#161E31] hover:border-[#7C5CFC]/50 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] transition"
        >
          <Database className="w-3.5 h-3.5" />
          <span className={`w-1.5 h-1.5 rounded-full ${isSupabaseOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        </button>

        {user && (
          <>
            {/* Streak Pill */}
            <div
              title="Current daily study streak"
              className="hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]"
            >
              <Flame className="w-3.5 h-3.5 text-[#F59E0B] animate-flame" />
              <span className="font-mono tabular-nums">{profile?.streak_days || 0}d</span>
            </div>

            {/* XP Pill */}
            <div
              title="Total XP earned"
              className="hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#7C5CFF]/30 bg-[#7C5CFF]/15 text-[11px] font-semibold text-[#6D4DF5] dark:text-[#C4B5FD]"
            >
              <Zap className="w-3.5 h-3.5 text-[#A855F7]" />
              <span className="font-mono tabular-nums">{profile?.xp || 0}</span>
            </div>
          </>
        )}

        {/* Notification Center */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center border border-[#E4E7F0] dark:border-[#1F2940] bg-white dark:bg-[#161E31] text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F3F5FA] hover:border-[#CBD5E1] dark:hover:border-[#2C3A57] transition"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {warningCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#101624]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] shadow-[0_12px_36px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.65)] overflow-hidden animate-scale-in z-50">
              <div className="px-3.5 py-2.5 border-b border-[#E4E7F0] dark:border-[#1F2940] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA]">Notifications</span>
                <span className="text-[10px] font-medium text-[#64748B] dark:text-[#8D98B2]">
                  {notifications.length} live
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E4E7F0] dark:divide-[#1F2940]">
                {notifications.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#64748B] dark:text-[#8D98B2]">
                    All caught up.
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setNotifOpen(false);
                        if (item.action) item.action();
                        else if (item.view) setActiveView(item.view);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#F7F8FB] dark:hover:bg-[#161E31] transition flex items-start gap-2.5"
                    >
                      <div className="mt-0.5 shrink-0">
                        {item.kind === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : item.kind === 'warning' ? (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        ) : item.id.startsWith('exam-') ? (
                          <Calendar className="w-4 h-4 text-[#7C5CFC]" />
                        ) : (
                          <CheckSquare className="w-4 h-4 text-[#3B82F6]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#111827] dark:text-[#F3F5FA] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2] leading-snug mt-0.5">
                          {item.detail}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#E4E7F0] dark:border-[#1F2940] bg-white dark:bg-[#161E31] text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F3F5FA] hover:border-[#CBD5E1] dark:hover:border-[#2C3A57] transition"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label="Toggle color theme"
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4 text-amber-400" />
          )}
        </button>

        {/* User Profile Dropdown or Sign In */}
        {user ? (
          <div className="relative pl-1" ref={profileRef}>
            <button
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 h-8 pl-1 pr-2 rounded-lg border border-[#E4E7F0] dark:border-[#1F2940] bg-white dark:bg-[#161E31] hover:border-[#CBD5E1] dark:hover:border-[#2C3A57] transition"
              aria-label="Open profile menu"
            >
              <div className="w-6 h-6 rounded-md bg-[#7C5CFC] text-white flex items-center justify-center font-semibold text-[11px]">
                {profile?.full_name?.charAt(0)?.toUpperCase() || <User className="w-3.5 h-3.5" />}
              </div>
              <span className="hidden sm:inline text-xs font-medium text-[#111827] dark:text-[#F3F5FA] max-w-[96px] truncate">
                {profile?.full_name || 'Scholar'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8D98B2]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] shadow-[0_12px_36px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.65)] overflow-hidden animate-scale-in z-50">
                <div className="px-3.5 py-3 border-b border-[#E4E7F0] dark:border-[#1F2940]">
                  <div className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] truncate">
                    {profile?.full_name || 'Scholar'}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2] truncate">
                    {user.email}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[10px] font-medium text-[#7C5CFC] dark:text-[#B4A0FF]">
                    <span>Level {profile?.level || 1}</span>
                    <span>•</span>
                    <span>{profile?.education_level || 'Student'}</span>
                  </div>
                </div>

                <div className="p-1.5 space-y-0.5 text-xs">
                  <button
                    onClick={() => { setProfileOpen(false); setActiveView('settings'); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#111827] dark:text-[#E2E8F0] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] transition"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#64748B]" /> Profile & Settings
                  </button>
                  <button
                    onClick={() => { setProfileOpen(false); openAISettings(); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#111827] dark:text-[#E2E8F0] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] transition"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#7C5CFC]" /> AI Engine
                  </button>
                  <button
                    onClick={() => { setProfileOpen(false); openSupabaseSettings(); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#111827] dark:text-[#E2E8F0] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] transition"
                  >
                    <Database className="w-3.5 h-3.5 text-[#3B82F6]" /> Cloud Storage Sync
                  </button>
                  <button
                    onClick={() => { setProfileOpen(false); setActiveView('study-history'); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#111827] dark:text-[#E2E8F0] hover:bg-[#F1F3F9] dark:hover:bg-[#161E31] transition"
                  >
                    <History className="w-3.5 h-3.5 text-[#10B981]" /> Study History
                  </button>
                </div>

                <div className="p-1.5 border-t border-[#E4E7F0] dark:border-[#1F2940]">
                  <button
                    onClick={() => { setProfileOpen(false); signOut(); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={openAuthModal}
            className="nova-btn-primary h-8 px-3.5 text-xs gap-1.5"
          >
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
