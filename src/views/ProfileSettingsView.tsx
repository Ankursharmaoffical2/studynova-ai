import React, { useState, useEffect } from 'react';
import { 
  User, 
  Save, 
  Database, 
  ShieldCheck, 
  Download, 
  LogOut, 
  Plus, 
  Trash2, 
  BookOpen, 
  Globe, 
  Clock,
  Sun,
  Moon,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { EducationLevel, Language, Subject } from '../types';
import { PageHeader } from '../components/PageHeader';

interface ProfileSettingsViewProps {
  openSupabaseSettings: () => void;
  openAISettings?: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  openSupabaseSettings,
  openAISettings,
}) => {
  const { user, profile, updateProfile, signOut, isSupabaseOnline } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || 'Scholar Student');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(profile?.education_level || 'Undergraduate');
  const [course, setCourse] = useState(profile?.course || 'Computer Science');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(profile?.preferred_language || 'en');
  const [dailyGoal, setDailyGoal] = useState(profile?.daily_goal_hours || 4.0);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    db.getSubjects(user.id).then(setSubjects);
  }, [user]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || 'Scholar Student');
      setEducationLevel(profile.education_level || 'Undergraduate');
      setCourse(profile.course || 'Computer Science');
      setPreferredLanguage(profile.preferred_language || 'en');
      setDailyGoal(profile.daily_goal_hours || 4.0);
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        education_level: educationLevel,
        course: course.trim(),
        preferred_language: preferredLanguage,
        daily_goal_hours: dailyGoal,
      });
      showToast('Profile and preferences updated successfully.', 'success');
    } catch (err) {
      showToast('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim() || !user) return;
    const created = await db.addSubject(user.id, newSubName.trim(), newSubCode.trim());
    setSubjects([...subjects, created]);
    setNewSubName('');
    setNewSubCode('');
    showToast(`Subject "${created.name}" enrolled.`, 'success');
  };

  const handleDeleteSubject = async (id: string) => {
    await db.deleteSubject(id);
    setSubjects(subjects.filter((s) => s.id !== id));
    showToast('Subject removed from syllabus.', 'info');
  };

  // Export full student data as JSON
  const exportAllData = async () => {
    if (!user) return;
    const [subList, notesList, docList, qList, attList, deckList, tList, sList, examList] = await Promise.all([
      db.getSubjects(user.id),
      db.getNotes(user.id),
      db.getDocuments(user.id),
      db.getQuizzes(user.id),
      db.getQuizAttempts(user.id),
      db.getFlashcardDecks(user.id),
      db.getTasks(user.id),
      db.getStudySessions(user.id),
      db.getExams(user.id)
    ]);

    const backup = {
      profile,
      subjects: subList,
      notes: notesList,
      documents: docList,
      quizzes: qList,
      attempts: attList,
      flashcard_decks: deckList,
      tasks: tList,
      study_sessions: sList,
      exams: examList,
      exported_at: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StudyNova-Data-Export-${user.id}-${Date.now()}.json`;
    a.click();
    showToast('All student data exported as JSON.', 'success');
  };

  const handleResetData = async () => {
    if (!user) return;
    if (confirm('Are you sure you want to reset all local study data? This cannot be undone.')) {
      await db.resetUserData(user.id);
      showToast('All study data reset to initial clean state.', 'info');
      setTimeout(() => window.location.reload(), 800);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      <PageHeader
        eyebrow="Preferences & Engines"
        title="Profile &"
        highlight="Settings"
        subtitle="Manage your academic profile, appearance mode, connected LLM provider, cloud database, and JSON backup."
        icon={User}
        actions={
          <button
            onClick={() => signOut()}
            className="px-4 py-2 rounded-xl border border-rose-500/30 bg-white/80 dark:bg-white/[0.04] text-rose-500 hover:bg-rose-500/10 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        }
      />

      {/* Settings Card */}
      <div className="nova-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#7C5CFC] to-[#8B7CF6] text-white flex items-center justify-center font-bold text-lg shadow-md">
            {fullName ? fullName[0]?.toUpperCase() : 'S'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA]">{fullName || 'Scholar Student'}</h2>
            <p className="text-xs text-[#64748B] dark:text-[#8D98B2]">{user?.email || 'Guest Scholar Account'}</p>
          </div>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC] flex items-center gap-2">
            <User className="w-4 h-4" /> Academic Profile & Objectives
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="nova-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                Email Address
              </label>
              <input
                type="text"
                disabled
                value={user?.email || 'student@university.edu'}
                className="nova-input text-xs opacity-60 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                Education Track
              </label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                className="nova-input text-xs"
              >
                <option value="High School">High School (Grade 9-12 / AP / CBSE)</option>
                <option value="Undergraduate">Undergraduate (B.Tech / B.Sc / BCA)</option>
                <option value="Postgraduate">Postgraduate (Master&apos;s / Ph.D / MBA)</option>
                <option value="Competitive">Competitive (GATE / JEE / NEET / UPSC)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                Course / Major
              </label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="nova-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-[#38BDF8]" /> Preferred AI Tutor Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                className="nova-input text-xs"
              >
                <option value="en">English (Academic Standard)</option>
                <option value="hi">हिंदी (Hindi Academic)</option>
                <option value="hinglish">Hinglish (Conversational Mix)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#7C5CFC]" /> Daily Focus Target
                </span>
                <span className="text-[#7C5CFC] font-bold">{dailyGoal} hrs/day</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(parseFloat(e.target.value))}
                className="w-full accent-[#7C5CFC] cursor-pointer mt-2"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="nova-btn-primary text-xs px-6 py-2.5 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>

        {/* Appearance & Theme Selection */}
        <div className="pt-6 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC] flex items-center gap-2">
            <Sun className="w-4 h-4" /> Appearance & Theme Mode
          </h3>

          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <button
              type="button"
              onClick={() => { if (theme !== 'light') toggleTheme(); }}
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                theme === 'light'
                  ? 'border-[#7C5CFC] bg-[#F3F0FF] text-[#7C5CFC] shadow-sm'
                  : 'border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light Mode</span>
            </button>

            <button
              type="button"
              onClick={() => { if (theme !== 'dark') toggleTheme(); }}
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                theme === 'dark'
                  ? 'border-[#7C5CFC] bg-[#1F2940] text-[#7C5CFC] shadow-sm'
                  : 'border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-white'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        {/* Real AI Provider & Model Configuration */}
        <div className="pt-6 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC] flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Real AI Model & Provider Engine
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Configure Google Gemini, Groq, OpenAI, or local Ollama. Powers all study tutors, quizzes, and academic tools.
              </p>
            </div>
            {openAISettings && (
              <button
                type="button"
                onClick={openAISettings}
                className="nova-btn-primary text-xs px-4 py-2 self-start sm:self-auto shrink-0 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Configure AI Engine</span>
              </button>
            )}
          </div>
        </div>

        {/* Database & Cloud Sync Settings */}
        <div className="pt-6 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC] flex items-center gap-2">
                <Database className="w-4 h-4" /> Database & Cloud Sync
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                {isSupabaseOnline 
                  ? 'Connected to live Supabase PostgreSQL database with Row Level Security.' 
                  : 'Operating in Local-First persistent browser storage with automatic sync fallback.'}
              </p>
            </div>
            <button
              onClick={openSupabaseSettings}
              className="nova-btn-secondary text-xs px-4 py-2 self-start sm:self-auto shrink-0"
            >
              Configure Supabase
            </button>
          </div>
        </div>

        {/* Data Portability & Export */}
        <div className="pt-6 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#38BDF8] flex items-center gap-2">
                <Download className="w-4 h-4" /> Data Portability & Export
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Download a complete JSON archive of your notes, quizzes, flashcards, study sessions, and exam targets.
              </p>
            </div>
            <button
              onClick={exportAllData}
              className="nova-btn-secondary text-xs px-4 py-2 flex items-center gap-1.5 self-start sm:self-auto shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON Archive</span>
            </button>
          </div>
        </div>

        {/* Reset Data Warning Box */}
        <div className="pt-6 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Reset Study Data
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Wipe all local notes, test attempts, and study history.
              </p>
            </div>
            <button
              onClick={handleResetData}
              className="px-4 py-2 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-xs font-semibold transition self-start sm:self-auto shrink-0"
            >
              Reset All Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfileSettingsView;
