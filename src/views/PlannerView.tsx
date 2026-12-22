import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Edit3, 
  Clock, 
  Sparkles, 
  Filter,
  Check,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { soundEngine } from '../lib/audio';
import { Task, Subject, Exam } from '../types';
import { PageHeader } from '../components/PageHeader';

export const PlannerView: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);

  // Task Filters & Views
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'all'>('daily');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  // Task form modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('General');
  const [priorityInput, setPriorityInput] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDateInput, setDueDateInput] = useState(() => new Date().toISOString().split('T')[0]);
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);

  // AI Study Planner modal & state
  const [showAIPlannerModal, setShowAIPlannerModal] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPlanResult, setAiPlanResult] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    async function loadData() {
      const [tList, sList, eList] = await Promise.all([
        db.getTasks(user!.id),
        db.getSubjects(user!.id),
        db.getExams(user!.id),
      ]);
      setTasks(tList);
      setSubjects(sList);
      setExams(eList);
      if (sList.length > 0) setSubjectInput(sList[0].name);
    }
    loadData();
  }, [user]);

  const handleOpenAddTask = () => {
    setEditingTask(null);
    setTitleInput('');
    setDescInput('');
    setPriorityInput('medium');
    setDueDateInput(new Date().toISOString().split('T')[0]);
    setEstimatedMinutes(45);
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim() || !user) return;

    if (editingTask) {
      const updated = {
        ...editingTask,
        title: titleInput.trim(),
        description: descInput.trim(),
        subject: subjectInput,
        priority: priorityInput,
        due_date: dueDateInput,
        estimated_minutes: estimatedMinutes
      };
      await db.saveTask(updated);
      setTasks(tasks.map(t => t.id === editingTask.id ? updated : t));
      showToast('Task updated.', 'success');
    } else {
      const created = await db.saveTask({
        user_id: user.id,
        title: titleInput.trim(),
        description: descInput.trim(),
        subject: subjectInput,
        priority: priorityInput,
        due_date: dueDateInput,
        estimated_minutes: estimatedMinutes,
        completed: false,
        xp_reward: priorityInput === 'high' ? 40 : 25,
      });
      setTasks([created, ...tasks]);
      showToast('New study task added.', 'success');
    }
    setShowTaskModal(false);
  };

  const handleToggleTask = async (task: Task) => {
    const updatedStatus = !task.completed;
    await db.toggleTaskCompleted(task.id, updatedStatus);
    setTasks(tasks.map((t) => (t.id === task.id ? { ...t, completed: updatedStatus } : t)));

    if (updatedStatus) {
      if (profile) await updateProfile({ xp: profile.xp + task.xp_reward });
      soundEngine.playSuccessChime();
      showToast(`Task completed! +${task.xp_reward} XP`, 'success');
    } else {
      soundEngine.playClick();
    }
  };

  const handleDeleteTask = async (id: string) => {
    await db.deleteTask(id);
    setTasks(tasks.filter((t) => t.id !== id));
    showToast('Task removed.', 'info');
  };

  // Generate Personalized AI Study Plan
  const handleGenerateAIPlan = async () => {
    setAiGenerating(true);
    soundEngine.playClick();
    showToast('AI is synthesizing your curriculum plan...', 'info');

    try {
      const subjectNames = subjects.map(s => s.name);
      const plan = await aiService.generatePlanner(
        subjectNames.length > 0 ? subjectNames : ['Data Structures', 'Operating Systems', 'Mathematics'],
        exams,
        profile?.daily_goal_hours || 4
      );
      setAiPlanResult(plan);
      soundEngine.playSuccessChime();
    } catch (err: any) {
      setAiPlanResult(`⚠️ AI Plan Generation Notice:\n\n${err.message || 'Unable to generate schedule. Check AI API key in AI Engine settings.'}`);
      showToast(err.message || 'AI planner generation failed.', 'error');
    } finally {
      setAiGenerating(false);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesSubject = subjectFilter === 'All' || t.subject === subjectFilter;
    const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
    if (activeTab === 'daily') {
      const today = new Date().toISOString().split('T')[0];
      return matchesSubject && matchesPriority && (!t.due_date || t.due_date === today || t.due_date === 'Today');
    }
    return matchesSubject && matchesPriority;
  });

  const completedCount = tasks.filter(t => t.completed).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Smart Scheduling"
        title="Study Planner &"
        highlight="Tasks"
        subtitle="Track daily priorities, allocate focus blocks, and generate realistic AI timetables around your exam dates."
        icon={CalendarIcon}
        accentClass="from-[#7C5CFC] to-[#5AA9F0]"
        actions={
          <>
            <button
              onClick={() => { setShowAIPlannerModal(true); if (!aiPlanResult) handleGenerateAIPlan(); }}
              className="nova-btn-secondary px-3.5 py-2.5 text-xs font-semibold gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Study Planner</span>
            </button>
            <button
              onClick={handleOpenAddTask}
              className="nova-btn-primary px-4 py-2.5 text-xs font-semibold gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </button>
          </>
        }
      />

      {/* Progress & Filters Bar */}
      <div className="nova-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* View Tabs */}
        <div className="flex items-center bg-white/60 dark:bg-white/[0.04] p-1 rounded-xl border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('daily')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'daily' ? 'bg-white dark:bg-[#0D1328]/70 text-[#7C5CFC] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            Daily Tasks
          </button>
          <button
            onClick={() => setActiveTab('weekly')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'weekly' ? 'bg-white dark:bg-[#0D1328]/70 text-[#7C5CFC] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            All Tasks ({tasks.length})
          </button>
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-[#64748B]">
            <Filter className="w-3.5 h-3.5" />
            <span>Subject:</span>
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="nova-input px-2.5 py-1 text-xs"
          >
            <option value="All">All Subjects</option>
            {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="nova-input px-2.5 py-1 text-xs"
          >
            <option value="All">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((t) => (
            <div
              key={t.id}
              className={`nova-card p-4 flex items-center justify-between transition ${
                t.completed ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-center gap-3.5 flex-1 pr-3">
                <button
                  onClick={() => handleToggleTask(t)}
                  className="text-[#7C5CFC] transition shrink-0"
                >
                  {t.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#22C55E] fill-[#22C55E]/20" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#64748B] hover:text-[#7C5CFC]" />
                  )}
                </button>

                <div>
                  <div className={`text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F3F5FA] ${t.completed ? 'line-through text-[#64748B]' : ''}`}>
                    {t.title}
                  </div>
                  {t.description && (
                    <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2] mt-0.5">{t.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded-md bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] text-[#7C5CFC] dark:text-[#A594FD] font-semibold">
                      {t.subject}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md font-semibold ${
                      t.priority === 'high' ? 'bg-rose-500/10 text-rose-500' : t.priority === 'medium' ? 'bg-[#F59E0B]/10 text-[#D97706]' : 'bg-[#22C55E]/10 text-[#22C55E]'
                    }`}>
                      {t.priority.toUpperCase()}
                    </span>
                    {t.estimated_minutes && (
                      <span className="text-[#64748B] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {t.estimated_minutes}m
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#7C5CFC] font-mono">+{t.xp_reward} XP</span>
                <button
                  onClick={() => handleDeleteTask(t.id)}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-500 hover:bg-rose-500/10 transition"
                  title="Remove task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="nova-card p-10 text-center space-y-2">
            <CalendarIcon className="w-8 h-8 text-[#64748B] mx-auto" />
            <h4 className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">No tasks found</h4>
            <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">
              {activeTab === 'daily' ? 'No tasks scheduled for today. Add a study task or click AI Study Planner.' : 'Create tasks to keep your syllabus on track.'}
            </p>
            <button
              onClick={handleOpenAddTask}
              className="nova-btn-primary px-3.5 py-1.5 text-xs font-semibold gap-1 inline-flex mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Task</span>
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">
                {editingTask ? 'Edit Study Task' : 'Add Study Task'}
              </h3>
              <button onClick={() => setShowTaskModal(false)} className="text-[#64748B] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. Practice Dijkstra proof & Fibonacci heap"
                  className="nova-input w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Notes / Description (Optional)</label>
                <textarea
                  rows={2}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="e.g. Review lecture 14 slides and problem set 3"
                  className="nova-input w-full p-2.5 text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Subject</label>
                  <select
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    className="nova-input w-full px-2.5 py-2 text-xs"
                  >
                    <option value="General">General</option>
                    {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Priority</label>
                  <select
                    value={priorityInput}
                    onChange={(e) => setPriorityInput(e.target.value as any)}
                    className="nova-input w-full px-2.5 py-2 text-xs"
                  >
                    <option value="high">High (+40 XP)</option>
                    <option value="medium">Medium (+25 XP)</option>
                    <option value="low">Low (+20 XP)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDateInput}
                    onChange={(e) => setDueDateInput(e.target.value)}
                    className="nova-input w-full px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Estimated Minutes</label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(parseInt(e.target.value) || 45)}
                    className="nova-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nova-btn-primary px-5 py-2 text-xs font-semibold"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Study Planner Masterplan Modal */}
      {showAIPlannerModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 sm:p-7 space-y-4 animate-fade-in max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">AI Personalized Study Schedule</h3>
                  <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">Synthesized from your courses, exams, and daily study goal</p>
                </div>
              </div>
              <button onClick={() => setShowAIPlannerModal(false)} className="text-[#64748B] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-1 text-xs leading-relaxed text-[#111827] dark:text-[#F3F5FA] whitespace-pre-wrap">
              {aiGenerating ? (
                <div className="py-12 text-center text-[#64748B] space-y-2">
                  <Sparkles className="w-6 h-6 text-[#7C5CFC] animate-spin mx-auto" />
                  <p>StudyNova AI is designing your personalized 7-day study roadmap...</p>
                </div>
              ) : (
                aiPlanResult
              )}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <button
                onClick={handleGenerateAIPlan}
                disabled={aiGenerating}
                className="nova-btn-secondary px-3.5 py-2 text-xs font-semibold gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Regenerate Schedule</span>
              </button>
              <button
                onClick={() => setShowAIPlannerModal(false)}
                className="nova-btn-primary px-5 py-2 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
