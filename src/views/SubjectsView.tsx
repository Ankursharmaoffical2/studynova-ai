import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Circle, 
  Clock, 
  FileText, 
  Layers, 
  CheckSquare, 
  ArrowRight,
  Sparkles,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { soundEngine } from '../lib/audio';
import { Subject, Note, Flashcard, Quiz, StudySession, ActiveView } from '../types';
import { PageHeader } from '../components/PageHeader';

interface SubjectsViewProps {
  setActiveView: (view: ActiveView) => void;
  openTutorWithPrompt: (prompt: string) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  setActiveView,
  openTutorWithPrompt,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);

  // Add/Edit subject modal
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [colorInput, setColorInput] = useState('#7C5CFC');

  // Add topic inline
  const [newTopicName, setNewTopicName] = useState('');

  useEffect(() => {
    if (!user) return;
    async function loadData() {
      const [subList, nList, fcList, qList, sessList] = await Promise.all([
        db.getSubjects(user!.id),
        db.getNotes(user!.id),
        db.getAllUserFlashcards(user!.id),
        db.getQuizzes(user!.id),
        db.getStudySessions(user!.id),
      ]);
      setSubjects(subList);
      setNotes(nList);
      setFlashcards(fcList);
      setQuizzes(qList);
      setSessions(sessList);
      if (subList.length > 0) {
        setSelectedSubject(subList[0]);
      }
    }
    loadData();
  }, [user]);

  const handleOpenAddModal = () => {
    setEditingSubject(null);
    setNameInput('');
    setCodeInput('');
    setDescInput('');
    setColorInput('#7C5CFC');
    setShowSubjectModal(true);
  };

  const handleOpenEditModal = (sub: Subject) => {
    setEditingSubject(sub);
    setNameInput(sub.name);
    setCodeInput(sub.code || '');
    setDescInput(sub.description || '');
    setColorInput(sub.color || '#7C5CFC');
    setShowSubjectModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !user) return;

    if (editingSubject) {
      await db.updateSubject(editingSubject.id, {
        name: nameInput.trim(),
        code: codeInput.trim(),
        description: descInput.trim(),
        color: colorInput,
      });
      const updated = subjects.map(s => s.id === editingSubject.id ? { ...s, name: nameInput.trim(), code: codeInput.trim(), description: descInput.trim(), color: colorInput } : s);
      setSubjects(updated);
      if (selectedSubject?.id === editingSubject.id) {
        setSelectedSubject({ ...selectedSubject, name: nameInput.trim(), code: codeInput.trim(), description: descInput.trim(), color: colorInput });
      }
      showToast('Subject updated successfully.', 'success');
    } else {
      const created = await db.addSubject(user.id, nameInput.trim(), codeInput.trim(), colorInput, descInput.trim());
      setSubjects([...subjects, created]);
      setSelectedSubject(created);
      showToast('New subject added to your curriculum.', 'success');
    }
    setShowSubjectModal(false);
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Are you sure you want to remove this subject?')) return;
    await db.deleteSubject(id);
    const remaining = subjects.filter(s => s.id !== id);
    setSubjects(remaining);
    if (selectedSubject?.id === id) {
      setSelectedSubject(remaining[0] || null);
    }
    showToast('Subject removed.', 'info');
  };

  const handleToggleTopic = async (subjectId: string, topicId: string) => {
    await db.toggleTopicCompleted(subjectId, topicId);
    setSubjects(prev => prev.map(s => {
      if (s.id === subjectId && s.topics) {
        return {
          ...s,
          topics: s.topics.map(t => t.id === topicId ? { ...t, completed: !t.completed } : t)
        };
      }
      return s;
    }));
    if (selectedSubject && selectedSubject.id === subjectId && selectedSubject.topics) {
      setSelectedSubject({
        ...selectedSubject,
        topics: selectedSubject.topics.map(t => t.id === topicId ? { ...t, completed: !t.completed } : t)
      });
    }
    soundEngine.playClick();
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim() || !selectedSubject) return;
    await db.addTopicToSubject(selectedSubject.id, newTopicName.trim());
    const updatedTopics = [...(selectedSubject.topics || []), { id: 'top_' + Date.now(), name: newTopicName.trim(), completed: false }];
    const updated = { ...selectedSubject, topics: updatedTopics };
    setSelectedSubject(updated);
    setSubjects(subjects.map(s => s.id === updated.id ? updated : s));
    setNewTopicName('');
    showToast('Topic added to syllabus.', 'info');
  };

  // Stats for currently selected subject
  const currentSubjectNotes = notes.filter(n => selectedSubject && n.subject.toLowerCase() === selectedSubject.name.toLowerCase());
  const currentSubjectQuizzes = quizzes.filter(q => selectedSubject && q.subject.toLowerCase() === selectedSubject.name.toLowerCase());
  const currentSubjectMinutes = sessions
    .filter(s => selectedSubject && s.subject.toLowerCase() === selectedSubject.name.toLowerCase())
    .reduce((acc, s) => acc + s.duration_minutes, 0);

  const topicsCompleted = selectedSubject?.topics ? selectedSubject.topics.filter(t => t.completed).length : 0;
  const totalTopics = selectedSubject?.topics ? selectedSubject.topics.length : 0;
  const topicPct = totalTopics > 0 ? Math.round((topicsCompleted / totalTopics) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Curriculum Hub"
        title="My Subjects &"
        highlight="Syllabus"
        subtitle="Manage your courses, check off completed topics, and jump straight into AI tutoring, notes, or quizzes."
        icon={BookOpen}
        actions={
          <button
            onClick={handleOpenAddModal}
            className="nova-btn-primary px-4 py-2.5 text-xs font-semibold gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Subject</span>
          </button>
        }
      />

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Subjects List */}
        <div className="space-y-3">
          <div className="text-xs font-bold text-[#64748B] dark:text-[#8D98B2] uppercase tracking-wider px-1">
            Enrolled Courses ({subjects.length})
          </div>

          <div className="space-y-2">
            {subjects.map((sub) => {
              const isSelected = selectedSubject?.id === sub.id;
              const completedCount = sub.topics ? sub.topics.filter(t => t.completed).length : 0;
              const totalCount = sub.topics ? sub.topics.length : 0;
              const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedSubject(sub)}
                  className={`p-4 rounded-xl border cursor-pointer transition ${
                    isSelected
                      ? 'bg-white dark:bg-[#0D1328]/70 border-[#7C5CFC] shadow-soft'
                      : 'bg-white dark:bg-[#0D1328]/70 border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC]/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: sub.color || '#7C5CFC' }} />
                      <h4 className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">{sub.name}</h4>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] text-[#7C5CFC] dark:text-[#A594FD] font-semibold">
                      {sub.code || 'CORE'}
                    </span>
                  </div>

                  <div className="space-y-1 mt-3">
                    <div className="flex justify-between text-[11px] text-[#64748B] dark:text-[#8D98B2]">
                      <span>Syllabus Progress</span>
                      <span className="font-semibold text-[#111827] dark:text-[#F3F5FA]">{pct}%</span>
                    </div>
                    <div className="w-full bg-[#E4E7F0] dark:bg-[#1F2940] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#7C5CFC] h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Subject Detailed View */}
        {selectedSubject ? (
          <div className="lg:col-span-2 space-y-5">
            {/* Subject Overview Card */}
            <div className="nova-card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: selectedSubject.color || '#7C5CFC' }} />
                    <h3 className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA]">{selectedSubject.name}</h3>
                    <span className="text-xs font-mono text-[#7C5CFC] dark:text-[#A594FD] px-2 py-0.5 rounded bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)]">
                      {selectedSubject.code || 'CODE'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#8D98B2] mt-1">{selectedSubject.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEditModal(selectedSubject)}
                    className="p-2 rounded-xl text-xs font-semibold border border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC] text-[#64748B] dark:text-[#8D98B2] hover:text-[#7C5CFC] transition"
                    title="Edit subject details"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSubject(selectedSubject.id)}
                    className="p-2 rounded-xl text-xs font-semibold border border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-rose-500 text-[#64748B] hover:text-rose-500 transition"
                    title="Delete subject"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Subject Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div className="text-lg font-bold text-[#7C5CFC]">{topicPct}%</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">Mastery Score</div>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA]">{(currentSubjectMinutes / 60).toFixed(1)}h</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">Study Time</div>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA]">{currentSubjectNotes.length}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">Smart Notes</div>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08]">
                  <div className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA]">{currentSubjectQuizzes.length}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">Quizzes</div>
                </div>
              </div>

              {/* Quick Launch Buttons */}
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => openTutorWithPrompt(`Explain core curriculum topics of ${selectedSubject.name}`)}
                  className="nova-btn-primary px-3.5 py-2 text-xs font-semibold gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI Tutor About {selectedSubject.name}</span>
                </button>
                <button
                  onClick={() => setActiveView('practice-tests')}
                  className="nova-btn-secondary px-3.5 py-2 text-xs font-semibold gap-1.5"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Take Subject Quiz</span>
                </button>
              </div>
            </div>

            {/* Topics & Syllabus Tracker Card */}
            <div className="nova-card p-6 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <h4 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">
                  Syllabus Topics Checklist ({topicsCompleted} / {totalTopics})
                </h4>
                <span className="text-xs text-[#64748B] dark:text-[#8D98B2]">Check items as you study</span>
              </div>

              {/* Add Topic Input */}
              <form onSubmit={handleAddTopic} className="flex gap-2">
                <input
                  type="text"
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  placeholder="Add new chapter or topic..."
                  className="nova-input flex-1 px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="nova-btn-primary px-3.5 py-2 text-xs font-semibold gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Topic</span>
                </button>
              </form>

              {/* Topic items */}
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {selectedSubject.topics && selectedSubject.topics.length > 0 ? (
                  selectedSubject.topics.map((top) => (
                    <div
                      key={top.id}
                      onClick={() => handleToggleTopic(selectedSubject.id, top.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        top.completed
                          ? 'bg-[#22C55E]/5 border-[#22C55E]/30 text-[#22C55E]'
                          : 'bg-white/60 dark:bg-white/[0.04] border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#111827] dark:text-[#F3F5FA]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {top.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#64748B] shrink-0" />
                        )}
                        <span className={`text-xs ${top.completed ? 'line-through text-[#64748B]' : 'font-medium'}`}>
                          {top.name}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openTutorWithPrompt(`Explain ${top.name} in ${selectedSubject.name} step by step with examples`);
                        }}
                        className="text-[11px] text-[#7C5CFC] hover:underline font-semibold"
                      >
                        Study with AI →
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-[#64748B]">No topics added to this subject yet.</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 nova-card p-12 text-center text-[#64748B]">
            Select a subject to view its syllabus and study tools.
          </div>
        )}
      </div>

      {/* Add / Edit Subject Modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button onClick={() => setShowSubjectModal(false)} className="text-[#64748B] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Subject Name</label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Operating Systems"
                  className="nova-input w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Course Code (Optional)</label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g. CS301"
                  className="nova-input w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Description / Syllabus Scope</label>
                <textarea
                  rows={2}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="e.g. Memory management, process scheduling, synchronization..."
                  className="nova-input w-full p-2.5 text-xs resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Color Tag</label>
                <div className="flex items-center gap-2">
                  {['#7C5CFC', '#38BDF8', '#22C55E', '#F59E0B', '#EC4899', '#8B5CF6'].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setColorInput(color)}
                      className={`w-7 h-7 rounded-xl transition-all ${
                        colorInput === color ? 'ring-2 ring-offset-2 ring-[#7C5CFC] scale-110' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B] hover:bg-white/60 dark:hover:bg-[#161E31]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nova-btn-primary px-5 py-2 text-xs font-semibold"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
