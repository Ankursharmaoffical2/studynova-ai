import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AuroraBackground } from './components/AuroraBackground';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { SupabaseSettingsModal } from './components/SupabaseSettingsModal';
import { AISettingsModal } from './components/AISettingsModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { FloatingBuddy } from './components/FloatingBuddy';

// All 14 Full Application Views
import { DashboardView } from './views/DashboardView';
import { TutorView } from './views/TutorView';
import { SubjectsView } from './views/SubjectsView';
import { AIToolsView } from './views/AIToolsView';
import { PlannerView } from './views/PlannerView';
import { SmartNotesView } from './views/SmartNotesView';
import { FlashcardsView } from './views/FlashcardsView';
import { PracticeTestsView } from './views/PracticeTestsView';
import { ExamPrepView } from './views/ExamPrepView';
import { AnalyticsView } from './views/AnalyticsView';
import { EnglishGymView } from './views/EnglishGymView';
import { FocusTimerView } from './views/FocusTimerView';
import { StudyHistoryView } from './views/StudyHistoryView';
import { ProfileSettingsView } from './views/ProfileSettingsView';

import { ActiveView } from './types';
import { Sparkles, LayoutDashboard, Bot, BookOpen, Calendar, Clock } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [aiSettingsModalOpen, setAiSettingsModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState<string | undefined>(undefined);

  React.useEffect(() => {
    const handleOpenAISettings = () => setAiSettingsModalOpen(true);
    const handleGlobalSearchKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('studynova:open-ai-settings', handleOpenAISettings);
    window.addEventListener('keydown', handleGlobalSearchKey);
    return () => {
      window.removeEventListener('studynova:open-ai-settings', handleOpenAISettings);
      window.removeEventListener('keydown', handleGlobalSearchKey);
    };
  }, []);

  const openTutorWithPrompt = (prompt: string) => {
    setTutorInitialPrompt(prompt);
    setActiveView('tutor');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4 relative">
        <AuroraBackground />
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#7C5CFF] via-[#A855F7] to-[#EC4899] flex items-center justify-center text-white shadow-[0_0_32px_rgba(124,92,255,0.6)] animate-pulse">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="text-xs text-[#A855F7] font-mono">Loading StudyNova AI…</div>
      </div>
    );
  }

  const mobileTabs: { id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'tutor', label: 'Tutor', icon: Bot },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'planner', label: 'Planner', icon: Calendar },
    { id: 'focus-timer', label: 'Focus', icon: Clock },
  ];

  return (
    <div className="min-h-screen text-[#14172D] dark:text-[#F8FAFC] flex flex-col font-sans relative">
      {/* Layered animated Aurora Background (Dark navy + orbs + grain + dot grid / Pastel light mode) */}
      <AuroraBackground />

      {/* Top Glass Navbar */}
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        openSearch={() => setSearchModalOpen(true)}
        openSupabaseSettings={() => setSupabaseModalOpen(true)}
        openAISettings={() => setAiSettingsModalOpen(true)}
        openAuthModal={() => setAuthModalOpen(true)}
        toggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
      />

      {/* Main App Shell */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeView={activeView}
          setActiveView={setActiveView}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          closeMobileMenu={() => setMobileMenuOpen(false)}
        />

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1400px] mx-auto w-full">
          {/* Clean guest welcome strip */}
          {!user && (
            <div className="mb-6 p-4 rounded-[20px] nova-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/images/tutor-avatar.jpg"
                  alt="StudyNova AI"
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-[#7C5CFF]/35 shrink-0"
                />
                <div>
                  <h4 className="text-sm font-semibold text-[#14172D] dark:text-white">
                    Sign in to unlock your personal <span className="nova-gradient-text">StudyNova AI</span> workspace
                  </h4>
                  <p className="text-xs text-[#687096] dark:text-[#94A3B8]">
                    Save subjects, notes, PDFs, flashcards, quizzes, and live AI conversations across sessions.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="nova-btn-primary text-xs h-9 px-4 shrink-0"
              >
                Get Started
              </button>
            </div>
          )}

          {/* Smooth Route Cross-Fade */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeView === 'dashboard' && (
                <DashboardView
                  setActiveView={setActiveView}
                  openTutorWithPrompt={openTutorWithPrompt}
                />
              )}
              {activeView === 'tutor' && (
                <TutorView
                  initialPrompt={tutorInitialPrompt}
                  clearInitialPrompt={() => setTutorInitialPrompt(undefined)}
                />
              )}
              {activeView === 'subjects' && (
                <SubjectsView
                  setActiveView={setActiveView}
                  openTutorWithPrompt={openTutorWithPrompt}
                />
              )}
              {activeView === 'tools' && <AIToolsView />}
              {activeView === 'planner' && <PlannerView />}
              {activeView === 'notes' && <SmartNotesView />}
              {activeView === 'flashcards' && <FlashcardsView />}
              {activeView === 'practice-tests' && <PracticeTestsView />}
              {activeView === 'exam-prep' && (
                <ExamPrepView
                  setActiveView={setActiveView}
                  openTutorWithPrompt={openTutorWithPrompt}
                />
              )}
              {activeView === 'analytics' && (
                <AnalyticsView setActiveView={setActiveView} />
              )}
              {activeView === 'english-gym' && <EnglishGymView />}
              {activeView === 'focus-timer' && <FocusTimerView />}
              {activeView === 'study-history' && <StudyHistoryView />}
              {activeView === 'settings' && (
                <ProfileSettingsView
                  openSupabaseSettings={() => setSupabaseModalOpen(true)}
                  openAISettings={() => setAiSettingsModalOpen(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 px-2 flex items-center justify-around bg-white/85 dark:bg-[#090E20]/85 backdrop-blur-2xl border-t border-[#7C5CFF]/15 dark:border-white/[0.08]"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              aria-label={tab.label}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] font-medium transition ${
                active ? 'text-[#7C5CFF] dark:text-[#C4B5FD]' : 'text-[#687096] dark:text-[#94A3B8]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  className="absolute inset-0 rounded-xl bg-[#7C5CFF]/15 border border-[#7C5CFF]/25"
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Aurora AI Chatbot Orb */}
      <FloatingBuddy
        setActiveView={setActiveView}
        onSendToTutor={openTutorWithPrompt}
      />

      {/* Global Modals */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <OnboardingModal />
      <SupabaseSettingsModal isOpen={supabaseModalOpen} onClose={() => setSupabaseModalOpen(false)} />
      <AISettingsModal isOpen={aiSettingsModalOpen} onClose={() => setAiSettingsModalOpen(false)} />
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        setActiveView={setActiveView}
      />
    </div>
  );
};

export default AppContent;
