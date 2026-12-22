import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { Exam, ActiveView } from '../types';
import { PageHeader } from '../components/PageHeader';
import { 
  GraduationCap, 
  Calendar, 
  Target, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Sparkles, 
  Clock, 
  BookOpen, 
  Award, 
  ArrowRight,
  TrendingUp,
  BrainCircuit,
  AlertCircle
} from 'lucide-react';

interface ExamPrepViewProps {
  setActiveView?: (view: ActiveView) => void;
  openTutorWithPrompt?: (prompt: string) => void;
}

export const ExamPrepView: React.FC<ExamPrepViewProps> = ({ setActiveView, openTutorWithPrompt }) => {
  const { user } = useAuth();
  const userId = user?.id || '';

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTopicInput, setNewTopicInput] = useState('');
  
  // New exam form state
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamSubject, setNewExamSubject] = useState('');
  const [newExamDate, setNewExamDate] = useState('');
  const [newTargetScore, setNewTargetScore] = useState('90%');
  const [newExamTopics, setNewExamTopics] = useState('Unit 1, Unit 2, Unit 3');

  // AI Strategy state
  const [generatingStrategy, setGeneratingStrategy] = useState(false);
  const [examStrategy, setExamStrategy] = useState<string | null>(null);

  useEffect(() => {
    loadExams();
  }, [userId]);

  const loadExams = async () => {
    if (!userId) {
      setExams([]);
      setSelectedExam(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await db.getExams(userId);
      setExams(data);
      if (data.length > 0 && !selectedExam) {
        setSelectedExam(data[0]);
      } else if (data.length === 0) {
        setSelectedExam(null);
      }
    } catch (err) {
      console.error('Error loading exams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamTitle.trim() || !newExamDate) return;

    const topicsArray = newExamTopics.split(',').map(t => t.trim()).filter(Boolean);
    const created = await db.saveExam({
      user_id: userId || 'local_user',
      title: newExamTitle.trim(),
      subject: newExamSubject.trim() || 'General Studies',
      exam_date: newExamDate,
      target_score: newTargetScore || '90%',
      preparation_progress: 0,
      important_topics: topicsArray
    });

    setExams(prev => [...prev, created]);
    setSelectedExam(created);
    setShowAddModal(false);
    setNewExamTitle('');
    setNewExamSubject('');
    setNewExamDate('');
    setNewExamTopics('');
  };

  const handleDeleteExam = async (id: string) => {
    if (confirm('Are you sure you want to delete this exam milestone?')) {
      await db.deleteExam(id);
      const remaining = exams.filter(e => e.id !== id);
      setExams(remaining);
      if (selectedExam?.id === id) {
        setSelectedExam(remaining[0] || null);
      }
    }
  };

  const updateProgress = async (exam: Exam, newProgress: number) => {
    const clamped = Math.min(100, Math.max(0, newProgress));
    await db.updateExam(exam.id, { preparation_progress: clamped });
    const updated = { ...exam, preparation_progress: clamped };
    setExams(exams.map(e => e.id === exam.id ? updated : e));
    if (selectedExam?.id === exam.id) {
      setSelectedExam(updated);
    }
  };

  const handleAddTopic = async () => {
    if (!selectedExam || !newTopicInput.trim()) return;
    const current = selectedExam.important_topics || [];
    const updatedTopics = [...current, newTopicInput.trim()];
    await db.updateExam(selectedExam.id, { important_topics: updatedTopics });
    const updated = { ...selectedExam, important_topics: updatedTopics };
    setSelectedExam(updated);
    setExams(exams.map(e => e.id === selectedExam.id ? updated : e));
    setNewTopicInput('');
  };

  const handleRemoveTopic = async (topicToRemove: string) => {
    if (!selectedExam) return;
    const current = selectedExam.important_topics || [];
    const updatedTopics = current.filter(t => t !== topicToRemove);
    await db.updateExam(selectedExam.id, { important_topics: updatedTopics });
    const updated = { ...selectedExam, important_topics: updatedTopics };
    setSelectedExam(updated);
    setExams(exams.map(e => e.id === selectedExam.id ? updated : e));
  };

  const handleGenerateStrategy = async () => {
    if (!selectedExam) return;
    setGeneratingStrategy(true);
    setExamStrategy(null);
    try {
      const plan = await aiService.generatePlanner(
        [selectedExam.subject],
        [{ subject: selectedExam.subject, date: selectedExam.exam_date }],
        4,
        (selectedExam.important_topics || []).join(', ')
      );
      setExamStrategy(plan);
    } catch (e: any) {
      console.error(e);
      setExamStrategy(`⚠️ AI Strategy Notice:\n\n${e.message || 'Unable to connect to AI model. Please configure your API key in AI Engine settings.'}`);
    } finally {
      setGeneratingStrategy(false);
    }
  };

  const calculateDaysLeft = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Targeted Milestone Prep"
        title="Exam Preparation &"
        highlight="Roadmaps"
        subtitle="Track real exam countdowns, syllabus completion, and generate AI revision strategies tailored to your targets."
        icon={GraduationCap}
        accentClass="from-[#7C5CFC] to-rose-500"
        actions={
          <button
            onClick={() => setShowAddModal(true)}
            className="nova-btn-primary px-4 py-2.5 text-xs font-semibold gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Exam Target</span>
          </button>
        }
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Exam List (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#7C5CFC]" />
              <span>Upcoming Milestones</span>
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]">
              {exams.length} Active
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading exams...</div>
          ) : exams.length === 0 ? (
            <div className="nova-card p-6 text-center space-y-3 animate-fade-in">
              <img src="/images/empty-study.jpg" alt="No exams yet" className="w-32 h-24 object-cover rounded-xl mx-auto mix-blend-multiply dark:mix-blend-normal opacity-95" />
              <div className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">No exams added yet</div>
              <p className="text-[11px] text-[#64748B]">Add your upcoming exam date and AI will automatically build your countdown & roadmap.</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="nova-btn-primary text-xs px-4 py-2 gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add First Exam
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {exams.map(exam => {
                const days = calculateDaysLeft(exam.exam_date);
                const isSelected = selectedExam?.id === exam.id;
                return (
                  <div
                    key={exam.id}
                    onClick={() => {
                      setSelectedExam(exam);
                      setExamStrategy(null);
                    }}
                    className={`nova-card p-4 cursor-pointer transition-all border ${
                      isSelected 
                        ? 'border-[#7C5CFC] bg-[#F3F0FF]/30 dark:bg-[#7C5CFC]/10 shadow-sm' 
                        : 'hover:border-[#7C5CFC]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C5CFC]">
                          {exam.subject}
                        </span>
                        <h4 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA] mt-0.5">
                          {exam.title}
                        </h4>
                      </div>
                      <div className={`px-2 py-1 rounded-lg text-center shrink-0 ${
                        days <= 7 
                          ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' 
                          : 'bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]'
                      }`}>
                        <div className="text-xs font-black">{days > 0 ? days : 'Today'}</div>
                        <div className="text-[9px] font-semibold">{days > 0 ? 'days left' : 'due'}</div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3 space-y-1">
                      <div className="flex justify-between text-[11px] font-medium text-[#64748B]">
                        <span>Readiness</span>
                        <span className="font-bold text-[#111827] dark:text-[#F3F5FA]">{exam.preparation_progress || 0}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#E4E7F0] dark:bg-[#1F2940] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-[#7C5CFC] to-[#38BDF8] rounded-full transition-all"
                          style={{ width: `${exam.preparation_progress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Selected Exam Details & AI Roadmap (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedExam ? (
            <>
              {/* Detailed Card */}
              <div className="nova-card p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]">
                        {selectedExam.subject}
                      </span>
                      {selectedExam.code && (
                        <span className="text-xs font-mono text-[#64748B]">{selectedExam.code}</span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-[#111827] dark:text-[#F3F5FA] mt-1">
                      {selectedExam.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteExam(selectedExam.id)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Delete exam"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Stat Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#7C5CFC]" />
                      <span>Exam Date</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F3F5FA] mt-1">
                      {new Date(selectedExam.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-[#22C55E]" />
                      <span>Target Score</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#22C55E] mt-1">
                      {selectedExam.target_score || '90%'}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Readiness</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F3F5FA] mt-1">
                      {selectedExam.preparation_progress || 0}%
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>High Yield</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F3F5FA] mt-1">
                      {selectedExam.important_topics?.length || 0} Topics
                    </div>
                  </div>
                </div>

                {/* Progress Adjuster */}
                <div className="space-y-2 p-4 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#111827] dark:text-[#F3F5FA]">Adjust Syllabus Completion</span>
                    <span className="text-[#7C5CFC]">{selectedExam.preparation_progress || 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={selectedExam.preparation_progress || 0}
                    onChange={(e) => updateProgress(selectedExam, parseInt(e.target.value))}
                    className="w-full accent-[#7C5CFC] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#64748B]">
                    <span>0% Beginning</span>
                    <span>50% Mid-revision</span>
                    <span>100% Exam-ready</span>
                  </div>
                </div>

                {/* High-Yield Topics List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#111827] dark:text-[#F3F5FA] flex items-center gap-1.5">
                      <BrainCircuit className="w-3.5 h-3.5 text-[#7C5CFC]" />
                      <span>High-Yield & Weightage Topics</span>
                    </h4>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add an important topic or chapter..."
                      value={newTopicInput}
                      onChange={(e) => setNewTopicInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
                      className="nova-input text-xs py-2"
                    />
                    <button
                      onClick={handleAddTopic}
                      className="nova-btn-secondary text-xs px-3 py-2 shrink-0"
                    >
                      Add Topic
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {(selectedExam.important_topics || []).map((topic, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC] group"
                      >
                        <span>{topic}</span>
                        <button
                          onClick={() => handleRemoveTopic(topic)}
                          className="text-[#64748B] hover:text-rose-500 transition-colors ml-1"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Direct Action Hub */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => {
                      if (openTutorWithPrompt) {
                        openTutorWithPrompt(`Please help me prepare for my upcoming exam on "${selectedExam.title}" (${selectedExam.subject}). My high-yield topics are: ${(selectedExam.important_topics || []).join(', ')}. Give me a high-impact revision breakdown and expected questions.`);
                      } else if (setActiveView) {
                        setActiveView('tutor');
                      }
                    }}
                    className="p-3 rounded-xl border border-[#7C5CFC]/30 hover:border-[#7C5CFC] bg-white dark:bg-[#0D1328]/70 text-left transition-all group"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#7C5CFC]">
                      <span>Prepare with AI Tutor</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">Get step-by-step topic clarifications & high-probability questions.</p>
                  </button>

                  <button
                    onClick={() => {
                      if (setActiveView) {
                        setActiveView('practice-tests');
                      }
                    }}
                    className="p-3 rounded-xl border border-[#38BDF8]/30 hover:border-[#38BDF8] bg-white dark:bg-[#0D1328]/70 text-left transition-all group"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#38BDF8]">
                      <span>Launch Timed Mock Test</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">Test your speed & test-taking stamina before the real exam day.</p>
                  </button>
                </div>
              </div>

              {/* AI Strategy & Roadmap Box */}
              <div className="nova-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">AI Revision Roadmap</h3>
                      <p className="text-xs text-[#64748B]">Tailored specifically for {selectedExam.title}</p>
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateStrategy}
                    disabled={generatingStrategy}
                    className="nova-btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{generatingStrategy ? 'Analyzing Syllabus...' : 'Generate Roadmap'}</span>
                  </button>
                </div>

                {examStrategy ? (
                  <div className="p-4 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs leading-relaxed text-[#111827] dark:text-[#F3F5FA] whitespace-pre-wrap font-sans">
                    {examStrategy}
                  </div>
                ) : (
                  <div className="p-6 rounded-xl border border-dashed border-[#7C5CFC]/15 dark:border-white/[0.08] text-center space-y-2">
                    <p className="text-xs text-[#64748B]">
                      Click &quot;Generate Roadmap&quot; to synthesize an exam schedule based on your target score ({selectedExam.target_score}) and remaining days.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="nova-card p-12 text-center text-[#64748B]">
              Select an exam milestone from the list to view preparation metrics and roadmaps.
            </div>
          )}
        </div>
      </div>

      {/* Add Exam Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nova-card max-w-md w-full p-6 space-y-4 border border-[#7C5CFC]/30 animate-fadeIn">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#7C5CFC]" />
                <span>Add Exam Milestone</span>
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-[#64748B] hover:text-[#111827] dark:hover:text-white"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateExam} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                  Exam Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. End Semester Theory Exam"
                  value={newExamTitle}
                  onChange={(e) => setNewExamTitle(e.target.value)}
                  className="nova-input text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Operating Systems"
                    value={newExamSubject}
                    onChange={(e) => setNewExamSubject(e.target.value)}
                    className="nova-input text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                    Target Score
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 95%"
                    value={newTargetScore}
                    onChange={(e) => setNewTargetScore(e.target.value)}
                    className="nova-input text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                  Exam Date *
                </label>
                <input
                  type="date"
                  required
                  value={newExamDate}
                  onChange={(e) => setNewExamDate(e.target.value)}
                  className="nova-input text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                  Key Topics (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Process Sync, Deadlocks, Virtual Memory"
                  value={newExamTopics}
                  onChange={(e) => setNewExamTopics(e.target.value)}
                  className="nova-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="nova-btn-secondary text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nova-btn-primary text-xs px-5 py-2"
                >
                  Save Exam
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExamPrepView;
