import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  Sparkles, 
  Clock, 
  Bookmark, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw, 
  Award,
  ListOrdered,
  X,
  History
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { soundEngine } from '../lib/audio';
import { Quiz, QuizQuestion, QuizAttempt, Subject } from '../types';
import { PageHeader } from '../components/PageHeader';
import confetti from 'canvas-confetti';

export const PracticeTestsView: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Generator form
  const [topic, setTopic] = useState('Data Structures & Algorithms');
  const [difficulty, setDifficulty] = useState('University Final');
  const [questionCount, setQuestionCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Active Exam state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [flaggedQIds, setFlaggedQIds] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  useEffect(() => {
    if (!user) return;
    async function loadData() {
      const [qList, attList, subList] = await Promise.all([
        db.getQuizzes(user!.id),
        db.getQuizAttempts(user!.id),
        db.getSubjects(user!.id),
      ]);
      setQuizzes(qList);
      setAttempts(attList);
      setSubjects(subList);
      if (subList.length > 0) setTopic(subList[0].name);
    }
    loadData();
  }, [user]);

  // Exam Countdown Timer
  useEffect(() => {
    if (!activeQuiz || examSubmitted) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQuiz, examSubmitted, userAnswers]);

  // Generate a new quiz with AI
  const handleGenerateQuiz = async () => {
    if (!user) {
      showToast('Please sign in to generate AI quizzes.', 'warning');
      return;
    }
    setGenerating(true);
    setGenError(null);
    soundEngine.playClick();
    showToast(`Generating ${questionCount} questions for "${topic}"...`, 'info');

    try {
      const questionsData = await aiService.generateQuiz({
        topic,
        count: questionCount,
        difficulty,
      });

      if (!Array.isArray(questionsData) || questionsData.length === 0) {
        throw new Error('The AI returned no quiz questions. Please retry or try a different Gemini model.');
      }

      const newQuiz = await db.saveQuiz({
        user_id: user.id,
        title: `${topic} Diagnostic Test`,
        subject: topic,
        difficulty,
        duration_minutes: questionCount * 2,
        questions: questionsData,
      });

      setQuizzes([newQuiz, ...quizzes]);
      startQuiz(newQuiz);
      soundEngine.playSuccessChime();
      showToast('Practice test generated! Good luck.', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Quiz generation failed. Check AI Engine settings.';
      setGenError(msg);
      showToast(`Quiz generation failed: ${msg}`, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const startQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentQIndex(0);
    setUserAnswers({});
    setFlaggedQIds(new Set());
    setTimeLeft(quiz.duration_minutes * 60);
    setExamSubmitted(false);
    setLastAttempt(null);
    setShowSubmitConfirm(false);
    soundEngine.playClick();
  };

  const toggleFlag = (id: string) => {
    const next = new Set(flaggedQIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFlaggedQIds(next);
  };

  const handleSubmitExam = async () => {
    if (!activeQuiz || !user || examSubmitted) return;
    setExamSubmitted(true);
    setShowSubmitConfirm(false);

    let correctCount = 0;
    const weakTopicsSet = new Set<string>();

    activeQuiz.questions.forEach((q) => {
      const chosen = userAnswers[q.id];
      if (chosen === q.correct_index) {
        correctCount++;
      } else {
        if (q.topic) weakTopicsSet.add(q.topic);
      }
    });

    const total = activeQuiz.questions.length;
    const percentage = Math.round((correctCount / total) * 100);
    const weakTopics = Array.from(weakTopicsSet);

    // Save attempt to database
    const attempt = await db.saveQuizAttempt({
      user_id: user.id,
      quiz_id: activeQuiz.id,
      quiz_title: activeQuiz.title,
      score: correctCount,
      total_questions: total,
      percentage,
      user_answers: userAnswers,
      weak_topics: weakTopics,
    });

    setLastAttempt(attempt);
    setAttempts([attempt, ...attempts]);

    const xpWon = correctCount * 25 + 50;
    if (profile) {
      await updateProfile({ xp: profile.xp + xpWon });
    }

    if (percentage >= 70) {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
    soundEngine.playSuccessChime();
    showToast(`Test completed! Score: ${percentage}% (+${xpWon} XP)`, 'success');
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ==============================================================
          STATE 1: TEST GENERATOR & BANK (When not taking a test)
          ============================================================== */}
      {!activeQuiz && (
        <div className="space-y-6">
          {/* Unified Studio Header */}
          <PageHeader
            eyebrow="Timed Assessment Engine"
            title="Practice Tests &"
            highlight="Mock Exams"
            subtitle="Generate fresh MCQs dynamically from your live LLM with countdown timers, review flags, and instant scoring."
            icon={CheckSquare}
            accentClass="from-[#7C5CFC] to-[#8B7CF6]"
          />

          {/* Generator Card */}
          <div className="nova-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7C5CFC]" />
              <span>Configure AI Practice Test</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Topic or Subject</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Operating Systems: Deadlocks & Synchronization"
                  className="nova-input w-full px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Difficulty Level</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="nova-input w-full px-3 py-2.5 text-xs"
                >
                  <option value="Foundational">Foundational / High School</option>
                  <option value="Undergraduate Core">Undergraduate Core</option>
                  <option value="University Final">University Final / GATE</option>
                  <option value="Extreme Theory">Olympiad / Extreme Theory</option>
                </select>
              </div>
            </div>

            {genError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-start justify-between gap-3">
                <div className="leading-relaxed">
                  <strong className="font-semibold">Quiz generation error:</strong> {genError}
                </div>
                <button
                  type="button"
                  onClick={handleGenerateQuiz}
                  className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 font-semibold shrink-0 transition"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#64748B] font-semibold">Question Count:</span>
                {[3, 5, 10].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      questionCount === cnt
                        ? 'bg-[#7C5CFC] text-white shadow-xs'
                        : 'bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B]'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleGenerateQuiz}
                disabled={generating || !topic.trim()}
                className="nova-btn-primary px-5 py-2.5 text-xs font-semibold gap-2 shadow-sm disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generating ? 'Generating Test...' : 'Generate Practice Test'}</span>
              </button>
            </div>
          </div>

          {/* Test Bank & Past Attempts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Test Bank */}
            <div className="nova-card p-5 space-y-3">
              <h3 className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] uppercase tracking-wider flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <span>Available Tests ({quizzes.length})</span>
                <span className="text-[#7C5CFC] text-[10px]">Ready to Take</span>
              </h3>

              {quizzes.length > 0 ? (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {quizzes.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl border border-[#7C5CFC]/15 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.04] flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">{q.title}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {q.questions.length} Questions • {q.duration_minutes} min • {q.difficulty}
                        </div>
                      </div>
                      <button
                        onClick={() => startQuiz(q)}
                        className="nova-btn-primary px-3 py-1.5 text-xs font-semibold"
                      >
                        Start Test
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-[#64748B]">No tests generated yet. Configure and generate above.</div>
              )}
            </div>

            {/* Test History */}
            <div className="nova-card p-5 space-y-3">
              <h3 className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] uppercase tracking-wider flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <span>Recent Test Attempts ({attempts.length})</span>
                <span className="text-[#22C55E] text-[10px]">Saved to DB</span>
              </h3>

              {attempts.length > 0 ? (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {attempts.map((att) => (
                    <div
                      key={att.id}
                      className="p-3.5 rounded-xl border border-[#7C5CFC]/15 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.04] flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">{att.quiz_title || 'Practice Test'}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {att.score} / {att.total_questions} correct • {new Date(att.completed_at).toLocaleDateString()}
                        </div>
                      </div>
                      <span className={`text-xs font-bold font-mono px-2 py-1 rounded-lg ${
                        att.percentage >= 70 ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'bg-[#F59E0B]/10 text-[#D97706]'
                      }`}>
                        {att.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-[#64748B]">No test history yet. Complete a test to see results.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          STATE 2: ACTIVE EXAM TAKER
          ============================================================== */}
      {activeQuiz && !examSubmitted && (
        <div className="space-y-5">
          {/* Exam Top Header */}
          <div className="nova-card p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">{activeQuiz.title}</h3>
              <p className="text-[11px] text-[#64748B]">Question {currentQIndex + 1} of {activeQuiz.questions.length}</p>
            </div>

            <div className="flex items-center gap-3">
              {/* Timer Pill */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold ${
                timeLeft < 180 ? 'bg-rose-500/10 text-rose-500 animate-pulse' : 'bg-[#F3F0FF] text-[#7C5CFC]'
              }`}>
                <Clock className="w-4 h-4" />
                <span>{timeFormatted}</span>
              </div>

              <button
                onClick={() => setShowSubmitConfirm(true)}
                className="nova-btn-primary px-4 py-1.5 text-xs font-semibold"
              >
                Submit Test
              </button>
            </div>
          </div>

          {/* Question Stage & Navigation Palette */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Question Stage (3 cols) */}
            <div className="lg:col-span-3 nova-card p-6 sm:p-7 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <h4 className="text-sm sm:text-base font-bold text-[#111827] dark:text-[#F3F5FA] leading-relaxed">
                  {activeQuiz.questions[currentQIndex]?.question}
                </h4>

                <button
                  onClick={() => toggleFlag(activeQuiz.questions[currentQIndex]?.id)}
                  className={`p-2 rounded-xl border transition shrink-0 ${
                    flaggedQIds.has(activeQuiz.questions[currentQIndex]?.id)
                      ? 'bg-[#F59E0B] text-white border-[#F59E0B]'
                      : 'border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827]'
                  }`}
                  title="Mark question for review"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {activeQuiz.questions[currentQIndex]?.options.map((opt, idx) => {
                  const qId = activeQuiz.questions[currentQIndex].id;
                  const isSelected = userAnswers[qId] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setUserAnswers({ ...userAnswers, [qId]: idx });
                        soundEngine.playClick();
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition flex items-center gap-3 ${
                        isSelected
                          ? 'bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] border-[#7C5CFC] text-[#7C5CFC] dark:text-[#A594FD] font-semibold shadow-xs'
                          : 'bg-white/60 dark:bg-white/[0.04] border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#111827] dark:text-[#F3F5FA] hover:border-[#7C5CFC]/40'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? 'bg-[#7C5CFC] text-white' : 'bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 text-[#64748B]'
                      }`}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Stage Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <button
                  onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))}
                  disabled={currentQIndex === 0}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827] disabled:opacity-40 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                {currentQIndex < activeQuiz.questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentQIndex(currentQIndex + 1)}
                    className="nova-btn-primary px-5 py-2 text-xs font-semibold gap-1.5"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setShowSubmitConfirm(true)}
                    className="nova-btn-primary px-5 py-2 text-xs font-semibold"
                  >
                    Finish & Submit
                  </button>
                )}
              </div>
            </div>

            {/* Question Palette (1 col) */}
            <div className="nova-card p-5 space-y-4">
              <h4 className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] uppercase tracking-wider pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                Question Navigator
              </h4>

              <div className="grid grid-cols-4 gap-2">
                {activeQuiz.questions.map((q, idx) => {
                  const isAnswered = userAnswers[q.id] !== undefined;
                  const isFlagged = flaggedQIds.has(q.id);
                  const isCurrent = currentQIndex === idx;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQIndex(idx)}
                      className={`h-9 rounded-xl font-bold text-xs flex items-center justify-center transition border ${
                        isCurrent
                          ? 'border-[#7C5CFC] ring-2 ring-[#7C5CFC]/30 font-extrabold'
                          : ''
                      } ${
                        isFlagged
                          ? 'bg-[#F59E0B] text-white border-[#F59E0B]'
                          : isAnswered
                          ? 'bg-[#22C55E] text-white border-[#22C55E]'
                          : 'bg-white/60 dark:bg-white/[0.04] border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-2 text-[11px] text-[#64748B]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                  <span>Flagged for Review</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E4E7F0] dark:bg-[#1F2940]" />
                  <span>Unanswered</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 text-center space-y-4 animate-fade-in">
            <CheckSquare className="w-10 h-10 text-[#7C5CFC] mx-auto" />
            <h3 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA]">Submit Practice Test?</h3>
            <p className="text-xs text-[#64748B] dark:text-[#8D98B2]">
              You have answered {Object.keys(userAnswers).length} of {activeQuiz?.questions.length} questions. Are you ready to see your scorecard and explanations?
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B] hover:bg-white/60"
              >
                Continue Test
              </button>
              <button
                onClick={handleSubmitExam}
                className="nova-btn-primary px-5 py-2 text-xs font-semibold"
              >
                Yes, Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          STATE 3: DIAGNOSTIC SCORECARD (After submission)
          ============================================================== */}
      {activeQuiz && examSubmitted && lastAttempt && (
        <div className="space-y-6">
          {/* Scorecard Hero */}
          <div className="nova-card p-6 sm:p-8 text-center space-y-3">
            <Award className="w-12 h-12 text-[#7C5CFC] mx-auto" />
            <h3 className="text-xl font-bold text-[#111827] dark:text-[#F3F5FA]">Test Results & Diagnostic Scorecard</h3>
            <p className="text-xs text-[#64748B]">{activeQuiz.title}</p>

            <div className="text-4xl font-extrabold text-[#7C5CFC] font-mono py-2">
              {lastAttempt.percentage}%
            </div>

            <div className="flex items-center justify-center gap-6 text-xs text-[#64748B]">
              <div>
                <span className="font-bold text-[#111827] dark:text-[#F3F5FA]">{lastAttempt.score}</span> / {lastAttempt.total_questions} Correct
              </div>
              <div>
                <span className="font-bold text-[#22C55E]">+{lastAttempt.score * 25 + 50} XP</span> Awarded
              </div>
            </div>

            <div className="flex justify-center gap-2 pt-3">
              <button
                onClick={() => startQuiz(activeQuiz)}
                className="nova-btn-secondary px-4 py-2 text-xs font-semibold gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Test</span>
              </button>
              <button
                onClick={() => { setActiveQuiz(null); setExamSubmitted(false); }}
                className="nova-btn-primary px-5 py-2 text-xs font-semibold"
              >
                Back to Test Bank
              </button>
            </div>
          </div>

          {/* Question Explanations List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#64748B] uppercase tracking-wider px-1">
              Question by Question Breakdown
            </h4>

            {activeQuiz.questions.map((q, idx) => {
              const chosen = userAnswers[q.id];
              const isCorrect = chosen === q.correct_index;

              return (
                <div
                  key={q.id}
                  className={`nova-card p-5 space-y-2 border ${
                    isCorrect ? 'border-[#22C55E]/30' : 'border-rose-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">
                      Q{idx + 1}: {q.question}
                    </div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                      isCorrect ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>

                  <div className="text-xs text-[#64748B] space-y-1 pt-1">
                    <div>Your answer: <strong className={isCorrect ? 'text-[#22C55E]' : 'text-rose-500'}>{chosen !== undefined ? q.options[chosen] : 'Unanswered'}</strong></div>
                    {!isCorrect && (
                      <div>Correct answer: <strong className="text-[#22C55E]">{q.options[q.correct_index]}</strong></div>
                    )}
                    <div className="p-2.5 rounded-lg bg-white/60 dark:bg-white/[0.04] text-[11px] text-[#64748B] mt-2">
                      💡 <strong>Explanation:</strong> {q.explanation}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
