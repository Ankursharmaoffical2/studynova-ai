import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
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
  ChevronRight,
  LayoutDashboard,
} from 'lucide-react';
import { ActiveView } from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveView: (view: ActiveView) => void;
}

const QUICK_NAV: { title: string; desc: string; view: ActiveView; icon: React.ComponentType<{ className?: string }>; group: string }[] = [
  { title: 'Dashboard', desc: 'Overview, metrics, weekly analytics & goals', view: 'dashboard', icon: LayoutDashboard, group: 'Main' },
  { title: 'AI Study Tutor', desc: 'Ask questions in English, Hindi & Hinglish with streaming', view: 'tutor', icon: Bot, group: 'Main' },
  { title: 'My Subjects', desc: 'Manage syllabus topics and course progress', view: 'subjects', icon: BookOpen, group: 'Main' },
  { title: 'AI Tools Hub', desc: '12 specialized LLM study & code generators', view: 'tools', icon: Sparkles, group: 'Main' },
  { title: 'Study Planner', desc: 'Tasks, schedules & AI study roadmaps', view: 'planner', icon: Calendar, group: 'Main' },
  { title: 'My Notes & PDFs', desc: 'Upload PDFs, document Q&A & markdown notes', view: 'notes', icon: FileText, group: 'Main' },
  { title: 'Flashcards', desc: '3D flip cards with Anki SM-2 spaced repetition', view: 'flashcards', icon: Layers, group: 'Main' },
  { title: 'Practice Tests', desc: 'Timed MCQ mock exams & diagnostic scorecards', view: 'practice-tests', icon: CheckSquare, group: 'Main' },
  { title: 'Exam Preparation', desc: 'Exam countdowns, weightage & strategies', view: 'exam-prep', icon: GraduationCap, group: 'Main' },
  { title: 'Progress & Analytics', desc: 'Study hours, accuracy & weak topic diagnosis', view: 'analytics', icon: BarChart2, group: 'Main' },
  { title: 'English Gym', desc: 'Vocabulary, grammar audit, translation & viva', view: 'english-gym', icon: Languages, group: 'Additional' },
  { title: 'Focus Timer', desc: 'Pomodoro timer with ambient focus waves', view: 'focus-timer', icon: Clock, group: 'Additional' },
  { title: 'Study History', desc: 'Chronological log of focus sessions & tests', view: 'study-history', icon: History, group: 'Additional' },
  { title: 'Settings', desc: 'Profile, AI Engine, theme & data export', view: 'settings', icon: Settings, group: 'Additional' },
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  setActiveView,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_NAV;
    return QUICK_NAV.filter((i) => {
      const hay = `${i.title} ${i.desc} ${i.group}`.toLowerCase();
      // Simple fuzzy subsequence check
      if (hay.includes(q)) return true;
      let pos = 0;
      for (const ch of q) {
        pos = hay.indexOf(ch, pos);
        if (pos === -1) return false;
        pos++;
      }
      return true;
    });
  }, [query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        setActiveView(filtered[selectedIndex].view);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose, setActiveView]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-start justify-center pt-[12vh] p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[22px] bg-white/95 dark:bg-[#0D1328]/95 backdrop-blur-2xl border border-[#7C5CFC]/20 dark:border-white/10 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.65),0_0_40px_-16px_rgba(124,92,255,0.45)] overflow-hidden"
          >
            <div className="p-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center gap-3">
              <Search className="w-5 h-5 text-[#7C5CFF] shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any page, tool, or feature…"
                aria-label="Command palette search"
                className="bg-transparent border-none outline-none text-sm text-[#14172D] dark:text-[#F8FAFC] w-full placeholder:text-[#687096] dark:placeholder:text-[#94A3B8]"
              />
              <kbd className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.06] text-[10px] font-mono text-[#687096] dark:text-[#94A3B8] border border-black/10 dark:border-white/10">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#687096] dark:text-[#94A3B8]">
                  No matching views for "{query}"
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.view}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        setActiveView(item.view);
                        onClose();
                      }}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-[14px] text-left transition ${
                        active
                          ? 'bg-gradient-to-r from-[#7C5CFF]/18 via-[#A855F7]/12 to-transparent border border-[#7C5CFF]/30'
                          : 'border border-transparent hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                          active
                            ? 'bg-gradient-to-tr from-[#7C5CFF] to-[#A855F7] text-white shadow-sm'
                            : 'bg-[#7C5CFF]/10 text-[#7C5CFF] dark:text-[#C4B5FD]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[#14172D] dark:text-white truncate">{item.title}</div>
                        <div className="text-[11px] text-[#687096] dark:text-[#94A3B8] truncate">{item.desc}</div>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition ${active ? 'text-[#A855F7] translate-x-0.5' : 'text-[#687096]/60'}`} />
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[10px] font-mono text-[#687096] dark:text-[#94A3B8]">
              <span>↑↓ Navigate</span>
              <span>↵ Open</span>
              <span>ESC Close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
