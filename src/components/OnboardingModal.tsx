import React, { useState } from 'react';
import { Sparkles, ArrowRight, BookOpen, Clock, Calendar, Check, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EducationLevel, Language } from '../types';

export const OnboardingModal: React.FC = () => {
  const { profile, completeOnboarding } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(profile?.education_level || 'Undergraduate');
  const [course, setCourse] = useState(profile?.course || '');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(profile?.preferred_language || 'en');
  const [dailyGoalHours, setDailyGoalHours] = useState(profile?.daily_goal_hours || 2.0);

  // Start clean — user enters their own subjects & optional exam
  const [subjects, setSubjects] = useState<string[]>([]);
  const [subjectInput, setSubjectInput] = useState('');

  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('');

  const [loading, setLoading] = useState(false);

  // If user is already onboarded or not logged in, don't show
  if (!profile || profile.onboarded) return null;

  const addSubject = () => {
    if (subjectInput.trim() && !subjects.includes(subjectInput.trim())) {
      setSubjects([...subjects, subjectInput.trim()]);
      setSubjectInput('');
    }
  };

  const removeSubject = (sub: string) => {
    setSubjects(subjects.filter((s) => s !== sub));
  };

  const handleFinish = async () => {
    if (subjects.length === 0) {
      showToast('Please add at least one subject to study.', 'warning');
      return;
    }

    setLoading(true);
    try {
      await completeOnboarding({
        fullName: fullName || 'Scholar',
        educationLevel,
        course,
        preferredLanguage,
        dailyGoalHours,
        subjects,
        upcomingExams: examTitle && examDate ? [{ title: examTitle, date: examDate }] : [],
      });
      showToast('🎉 Setup complete! Welcome to StudyNova AI (+150 XP)', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to complete setup.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] shadow-2xl p-6 sm:p-8 space-y-6 animate-fade-in relative">
        {/* Progress steps indicator */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E4E7F0] dark:border-[#1F2940]">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/tutor-avatar.jpg"
              alt="StudyNova AI"
              className="w-9 h-9 rounded-xl object-cover ring-2 ring-[#7C5CFC]/25 shadow-sm"
            />
            <div>
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Personalized Setup</h2>
              <p className="text-[10px] text-[#64748B] dark:text-[#8D98B2]">Step {step} of 3 • No pre-filled clutter</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-6 h-1.5 rounded-full transition-all ${
                  s === step ? 'bg-[#7C5CFC] w-8' : s < step ? 'bg-[#10B981]' : 'bg-[#E4E7F0] dark:bg-[#1F2940]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* STEP 1: Academic Track */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Your Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="nova-input w-full px-3.5 py-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Education Track</label>
                <select
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                  className="nova-input w-full px-3 py-2.5 text-xs"
                >
                  <option value="High School">High School (Grade 9-12)</option>
                  <option value="Undergraduate">Undergraduate (B.Tech / B.Sc / BCA)</option>
                  <option value="Postgraduate">Postgraduate (M.Tech / M.Sc / MCA)</option>
                  <option value="Competitive">Competitive (GATE / JEE / UPSC)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Program / Branch</label>
                <input
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. Computer Science, Mechanical..."
                  className="nova-input w-full px-3.5 py-2.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Preferred AI Tutor Language</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                  className="nova-input w-full px-3 py-2.5 text-xs"
                >
                  <option value="en">English (Standard Academic)</option>
                  <option value="hi">हिंदी (Hindi Academic)</option>
                  <option value="hinglish">Hinglish (Natural Student Style)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Daily Study Target</label>
                <select
                  value={dailyGoalHours}
                  onChange={(e) => setDailyGoalHours(parseFloat(e.target.value))}
                  className="nova-input w-full px-3 py-2.5 text-xs"
                >
                  <option value="2.0">2.0 Hours / Day (Light)</option>
                  <option value="4.0">4.0 Hours / Day (Recommended)</option>
                  <option value="6.0">6.0 Hours / Day (Intensive)</option>
                  <option value="8.0">8.0 Hours / Day (Exam Mode)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => setStep(2)}
                className="nova-btn-primary px-5 py-2.5 text-xs font-semibold gap-1.5"
              >
                <span>Continue to Subjects</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Enrolled Subjects */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Add Current Subjects & Courses</label>
              <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2] mb-2">We will customize your diagnostic quizzes and note summaries for these subjects.</p>
              
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addSubject(); }}
                  placeholder="e.g. Operating Systems, Computer Networks..."
                  className="nova-input flex-1 px-3.5 py-2 text-xs"
                />
                <button
                  onClick={addSubject}
                  className="nova-btn-primary px-3 py-2 text-xs font-semibold shrink-0 gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
              {subjects.map((sub) => (
                <div
                  key={sub}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] border border-[#7C5CFC]/20 text-xs text-[#7C5CFC] dark:text-[#A594FD] font-medium"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{sub}</span>
                  <button
                    onClick={() => removeSubject(sub)}
                    className="hover:text-rose-500 transition ml-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#E4E7F0] dark:border-[#1F2940]">
              <button
                onClick={() => setStep(1)}
                className="text-xs text-[#64748B] hover:text-[#111827] dark:hover:text-[#F3F5FA] font-semibold"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={subjects.length === 0}
                className="nova-btn-primary px-5 py-2.5 text-xs font-semibold gap-1.5 disabled:opacity-50"
              >
                <span>Continue to Milestone</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Upcoming Exam Milestone */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Set Upcoming Exam Target (Optional)</label>
              <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2] mb-3">StudyNova AI will calculate your countdown and auto-schedule revision sessions.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Exam Title</label>
                <input
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="e.g. End-Semester Examination"
                  className="nova-input w-full px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Exam Date</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="nova-input w-full px-3.5 py-2.5 text-xs"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.14)] border border-[#7C5CFC]/20 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center shrink-0 font-bold">
                <Check className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-[#111827] dark:text-[#F3F5FA]">+150 Scholar XP Unlock</div>
                <div className="text-[#64748B] dark:text-[#8D98B2]">Your dashboard, planner, and AI tutor will be completely customized.</div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#E4E7F0] dark:border-[#1F2940]">
              <button
                onClick={() => setStep(2)}
                className="text-xs text-[#64748B] hover:text-[#111827] dark:hover:text-[#F3F5FA] font-semibold"
              >
                ← Back
              </button>
              <button
                onClick={handleFinish}
                disabled={loading}
                className="nova-btn-primary px-6 py-2.5 text-xs font-semibold gap-1.5"
              >
                {loading ? 'Finalizing Workspace...' : 'Complete Setup & Launch 🚀'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
