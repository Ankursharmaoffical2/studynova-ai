import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Bot,
  BookOpen,
  Sparkles,
  Calendar,
  FileText,
  Layers,
  CheckSquare,
  GraduationCap,
  BarChart2,
  Languages,
  Clock,
  History,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Flame,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ActiveView } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  closeMobileMenu: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  collapsed,
  setCollapsed,
  mobileOpen,
  closeMobileMenu,
}) => {
  const { profile } = useAuth();

  const handleNav = (view: ActiveView) => {
    setActiveView(view);
    closeMobileMenu();
  };

  const mainNavItems: { id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tutor', label: 'AI Study Tutor', icon: Bot, badge: 'AI' },
    { id: 'subjects', label: 'My Subjects', icon: BookOpen },
    { id: 'tools', label: 'AI Tools', icon: Sparkles },
    { id: 'planner', label: 'Study Planner', icon: Calendar },
    { id: 'notes', label: 'My Notes', icon: FileText },
    { id: 'flashcards', label: 'Flashcards', icon: Layers, badge: 'SRS' },
    { id: 'practice-tests', label: 'Practice Tests', icon: CheckSquare },
    { id: 'exam-prep', label: 'Exam Preparation', icon: GraduationCap },
    { id: 'analytics', label: 'Progress & Analytics', icon: BarChart2 },
  ];

  const additionalNavItems: { id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'english-gym', label: 'English Gym', icon: Languages },
    { id: 'focus-timer', label: 'Focus Timer', icon: Clock },
    { id: 'study-history', label: 'Study History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderItem = (item: { id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }) => {
    const Icon = item.icon;
    const isActive = activeView === item.id;
    return (
      <button
        key={item.id}
        onClick={() => handleNav(item.id)}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative w-full h-10 flex items-center gap-2.5 px-3 rounded-[14px] text-[13px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFF] ${
          isActive
            ? 'text-[#14172D] dark:text-white font-semibold'
            : 'text-[#434A6E] dark:text-[#94A3B8] font-medium hover:text-[#14172D] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
        } ${collapsed ? 'justify-center px-0' : ''}`}
      >
        {/* Sliding Aurora Gradient Active Pill */}
        {isActive && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-[14px] bg-gradient-to-r from-[#7C5CFC]/20 via-[#A855F7]/14 to-[#EC4899]/10 border border-[#7C5CFC]/35 dark:border-[#A855F7]/35 shadow-[0_0_20px_-6px_rgba(124,92,252,0.55)]"
          >
            {!collapsed && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gradient-to-b from-[#7C5CFF] via-[#A855F7] to-[#22D3EE] shadow-[0_0_10px_#7C5CFF]" />
            )}
          </motion.span>
        )}

        <Icon
          className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
            isActive ? 'text-[#7C5CFF] dark:text-[#C4B5FD]' : 'text-[#687096] dark:text-[#7C8AA6]'
          }`}
        />
        {!collapsed && (
          <span className="relative z-10 flex-1 text-left truncate">{item.label}</span>
        )}
        {!collapsed && item.badge && (
          <span
            className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full font-semibold tracking-wide ${
              isActive
                ? 'bg-[#7C5CFF]/25 text-[#6D4DF5] dark:text-[#E9D5FF]'
                : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#687096] dark:text-[#94A3B8]'
            }`}
          >
            {item.badge}
          </span>
        )}
        {collapsed && (
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#0C1226] text-white text-[11px] font-medium whitespace-nowrap border border-white/10 shadow-xl transition-opacity duration-150 z-50">
            {item.label}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMobileMenu}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed lg:static inset-y-16 lg:inset-y-0 left-0 z-40 bg-white/75 dark:bg-[#090E20]/75 backdrop-blur-2xl border-r border-[#7C5CFC]/15 dark:border-white/[0.08] flex flex-col justify-between transition-[width,transform] duration-250 ease-out shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-[252px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-6">
          {/* Desktop Collapse Button */}
          <div className={`hidden lg:flex ${collapsed ? 'justify-center' : 'justify-between items-center px-2'}`}>
            {!collapsed && (
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#687096] dark:text-[#64748B]">
                Navigation
              </span>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg text-[#687096] dark:text-[#94A3B8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#14172D] dark:hover:text-white transition"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* MAIN */}
          <div>
            {!collapsed && (
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#687096] dark:text-[#64748B] px-3 mb-2">
                Main
              </div>
            )}
            <nav className="space-y-1">{mainNavItems.map(renderItem)}</nav>
          </div>

          {/* ADDITIONAL */}
          <div>
            {!collapsed && (
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#687096] dark:text-[#64748B] px-3 mb-2">
                Additional
              </div>
            )}
            <nav className="space-y-1">{additionalNavItems.map(renderItem)}</nav>
          </div>
        </div>

        {/* Bottom Progress Card */}
        <div className="p-3 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
          {!collapsed ? (
            <button
              onClick={() => handleNav('analytics')}
              className="w-full text-left p-3 rounded-[16px] bg-white/60 dark:bg-white/[0.03] border border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#A855F7]/40 transition space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#14172D] dark:text-white flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#A855F7]" />
                  Level {profile?.level || 1}
                </span>
                <span className="font-mono font-semibold text-[#7C5CFF] dark:text-[#22D3EE] tabular-nums">
                  {profile?.xp || 0} XP
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, ((profile?.xp || 0) % 500) / 5)}%` }}
                  transition={{ duration: 0.7 }}
                  className="h-full rounded-full bg-gradient-to-r from-[#7C5CFF] via-[#A855F7] to-[#EC4899]"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#687096] dark:text-[#94A3B8]">
                <span className="flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#F59E0B] animate-flame" />
                  {profile?.streak_days || 0}d streak
                </span>
                <span className="truncate max-w-[110px]">{profile?.course || 'Student'}</span>
              </div>
            </button>
          ) : (
            <button
              onClick={() => handleNav('analytics')}
              title={`Level ${profile?.level || 1} • ${profile?.xp || 0} XP`}
              className="w-full h-10 rounded-[14px] bg-gradient-to-tr from-[#7C5CFF]/25 to-[#EC4899]/20 border border-[#7C5CFF]/30 text-[#7C5CFF] dark:text-white font-mono font-bold text-xs flex items-center justify-center"
            >
              L{profile?.level || 1}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
