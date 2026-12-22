/**
 * StudyNova AI - Interactive AI Quiz Generator & Mock Exam Engine
 */

class QuizEngine {
  constructor() {
    this.currentQuiz = null;
    this.currentIndex = 0;
    this.userAnswers = {}; // { questionId: selectedIndex }
    this.flaggedQuestions = new Set();
    this.timerSeconds = 0;
    this.timerInterval = null;
    this.isExamSubmitted = false;

    // DOM containers
    this.setupView = document.getElementById('quiz-setup-view');
    this.examView = document.getElementById('quiz-exam-view');
    this.resultsView = document.getElementById('quiz-results-view');
  }

  // Start a quiz with pre-loaded or generated question set
  startQuiz(quizId) {
    let quiz = StudyData.quizzes.find(q => q.id === quizId);
    if (!quiz) {
      quiz = StudyData.quizzes[0];
    }

    this.currentQuiz = JSON.parse(JSON.stringify(quiz));
    this.currentIndex = 0;
    this.userAnswers = {};
    this.flaggedQuestions.clear();
    this.isExamSubmitted = false;
    this.timerSeconds = (this.currentQuiz.durationMinutes || 15) * 60;

    // Switch views
    if (this.setupView) this.setupView.classList.add('hidden');
    if (this.resultsView) this.resultsView.classList.add('hidden');
    if (this.examView) this.examView.classList.remove('hidden');

    this.startTimer();
    this.renderQuestion();
    this.renderQuestionNav();

    if (window.soundEngine) window.soundEngine.playClick();
    if (window.showToast) window.showToast(`Starting ${this.currentQuiz.title}`, 'info');
  }

  // Generate dynamic custom quiz from notes or prompt
  generateCustomQuiz(topic, count = 5, difficulty = 'Hard') {
    const customQuiz = {
      id: 'quiz-dyn-' + Date.now(),
      title: `AI Generated: ${topic}`,
      subject: 'Dynamic Curriculum',
      durationMinutes: count * 2,
      difficulty: difficulty,
      totalQuestions: count,
      questions: []
    };

    // Realistic generative templates based on topic
    for (let i = 1; i <= count; i++) {
      customQuiz.questions.push({
        id: `dyn-q${i}`,
        type: 'mcq',
        question: `Question ${i}: Which theoretical property or algorithmic invariant is most critical when optimizing ${topic} under constrained resources?`,
        options: [
          `Strict asymptotic monotonicity with respect to input parameters.`,
          `Guaranteed convergence via localized greedy relaxation techniques.`,
          `Linear boundary conditions that eliminate quadratic time overheads.`,
          `Heuristic dominance without requiring global state admissibility.`
        ],
        correctIndex: 1,
        explanation: `Under ${topic}, localized greedy relaxation guarantees bounded optimal substructure without unnecessary state recomputation.`,
        topic: `${topic} Optimization`
      });
    }

    StudyData.quizzes.unshift(customQuiz);
    this.startQuiz(customQuiz.id);
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    const timerEl = document.getElementById('exam-timer');

    this.timerInterval = setInterval(() => {
      this.timerSeconds--;
      if (this.timerSeconds <= 0) {
        clearInterval(this.timerInterval);
        this.submitQuiz(true); // auto submit
        return;
      }

      if (timerEl) {
        const mins = Math.floor(this.timerSeconds / 60);
        const secs = this.timerSeconds % 60;
        timerEl.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        if (this.timerSeconds < 120) {
          timerEl.classList.add('text-rose-400', 'animate-pulse');
        } else {
          timerEl.classList.remove('text-rose-400', 'animate-pulse');
        }
      }
    }, 1000);
  }

  renderQuestion() {
    if (!this.currentQuiz) return;
    const q = this.currentQuiz.questions[this.currentIndex];
    if (!q) return;

    // Header info
    const titleEl = document.getElementById('exam-title-display');
    const progressEl = document.getElementById('exam-progress-text');
    if (titleEl) titleEl.innerText = this.currentQuiz.title;
    if (progressEl) progressEl.innerText = `Question ${this.currentIndex + 1} of ${this.currentQuiz.questions.length}`;

    // Question body
    const bodyEl = document.getElementById('exam-question-body');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="mb-4">
          <span class="inline-block px-2.5 py-0.8 text-xs font-semibold rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20 mb-2">
            ${q.topic || 'Core Subject'}
          </span>
          <h3 class="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
            ${q.question}
          </h3>
        </div>
        <div class="space-y-3" id="exam-options-container">
          ${q.options.map((opt, idx) => {
            const isSelected = this.userAnswers[q.id] === idx;
            return `
              <div 
                onclick="window.quizEngine.selectOption('${q.id}', ${idx})" 
                class="option-item flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  isSelected 
                    ? 'border-purple-500 bg-purple-600/20 text-white shadow-lg shadow-purple-500/10' 
                    : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 text-slate-300'
                }"
              >
                <div class="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 text-xs font-semibold ${
                  isSelected 
                    ? 'border-purple-400 bg-purple-500 text-white' 
                    : 'border-slate-600 text-slate-400'
                }">
                  ${String.fromCharCode(65 + idx)}
                </div>
                <div class="text-sm font-normal">${opt}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Flag button state
    const flagBtn = document.getElementById('exam-flag-btn');
    if (flagBtn) {
      const isFlagged = this.flaggedQuestions.has(q.id);
      flagBtn.innerHTML = `
        <i data-lucide="bookmark" class="w-4 h-4 ${isFlagged ? 'fill-amber-400 text-amber-400' : ''}"></i>
        <span>${isFlagged ? 'Flagged' : 'Flag Question'}</span>
      `;
    }

    // Next / Finish button label
    const nextBtn = document.getElementById('exam-next-btn');
    if (nextBtn) {
      if (this.currentIndex === this.currentQuiz.questions.length - 1) {
        nextBtn.innerHTML = `<span>Review & Submit</span> <i data-lucide="check-circle" class="w-4 h-4"></i>`;
      } else {
        nextBtn.innerHTML = `<span>Next Question</span> <i data-lucide="arrow-right" class="w-4 h-4"></i>`;
      }
    }

    // Re-render KaTeX if formulas inside question
    if (window.renderMathInElement && bodyEl) {
      window.renderMathInElement(bodyEl, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }

    if (window.lucide) window.lucide.createIcons();
    this.renderQuestionNav();
  }

  renderQuestionNav() {
    const navEl = document.getElementById('exam-question-nav-pills');
    if (!navEl || !this.currentQuiz) return;

    navEl.innerHTML = this.currentQuiz.questions.map((q, idx) => {
      const isCurrent = idx === this.currentIndex;
      const isAnswered = this.userAnswers[q.id] !== undefined;
      const isFlagged = this.flaggedQuestions.has(q.id);

      let bgClass = 'bg-slate-800 text-slate-400 border-slate-700';
      if (isCurrent) {
        bgClass = 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/30';
      } else if (isFlagged) {
        bgClass = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      } else if (isAnswered) {
        bgClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      }

      return `
        <button 
          onclick="window.quizEngine.goToQuestion(${idx})"
          class="w-8 h-8 rounded-lg border text-xs font-semibold transition-all ${bgClass} flex items-center justify-center"
        >
          ${idx + 1}
        </button>
      `;
    }).join('');
  }

  selectOption(qId, optIndex) {
    this.userAnswers[qId] = optIndex;
    if (window.soundEngine) window.soundEngine.playClick();
    this.renderQuestion();
  }

  toggleFlag() {
    if (!this.currentQuiz) return;
    const qId = this.currentQuiz.questions[this.currentIndex].id;
    if (this.flaggedQuestions.has(qId)) {
      this.flaggedQuestions.delete(qId);
    } else {
      this.flaggedQuestions.add(qId);
    }
    this.renderQuestion();
  }

  nextQuestion() {
    if (!this.currentQuiz) return;
    if (this.currentIndex < this.currentQuiz.questions.length - 1) {
      this.currentIndex++;
      this.renderQuestion();
    } else {
      this.submitQuiz(false);
    }
  }

  prevQuestion() {
    if (!this.currentQuiz) return;
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.renderQuestion();
    }
  }

  goToQuestion(idx) {
    if (!this.currentQuiz) return;
    this.currentIndex = idx;
    this.renderQuestion();
  }

  submitQuiz(auto = false) {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.isExamSubmitted = true;

    // Calculate score
    let correctCount = 0;
    const weakTopics = new Set();
    const strongTopics = new Set();

    this.currentQuiz.questions.forEach(q => {
      const userChoice = this.userAnswers[q.id];
      if (userChoice === q.correctIndex) {
        correctCount++;
        strongTopics.add(q.topic || 'General');
      } else {
        weakTopics.add(q.topic || 'General');
      }
    });

    const total = this.currentQuiz.questions.length;
    const percentage = Math.round((correctCount / total) * 100);

    // Switch views to results
    if (this.examView) this.examView.classList.add('hidden');
    if (this.resultsView) this.resultsView.classList.remove('hidden');

    this.renderResults(correctCount, total, percentage, Array.from(weakTopics));

    // Award XP and play celebrations
    StudyData.student.quizzesTaken++;
    const xpWon = correctCount * 25 + 50;
    StudyData.student.xp += xpWon;

    if (window.soundEngine) window.soundEngine.playSuccessChime();
    if (window.confetti && percentage >= 70) {
      window.confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }

    if (window.showToast) window.showToast(`Exam completed! +${xpWon} XP earned`, 'success');
    if (window.updateProfileStats) window.updateProfileStats();
  }

  renderResults(correct, total, percentage, weakTopics) {
    const scoreValEl = document.getElementById('results-score-value');
    const badgeEl = document.getElementById('results-grade-badge');
    const weakListEl = document.getElementById('results-weak-topics');
    const reviewListEl = document.getElementById('results-review-list');

    if (scoreValEl) scoreValEl.innerText = `${percentage}%`;

    let grade = 'A+';
    let gradeColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (percentage < 50) {
      grade = 'Needs Review';
      gradeColor = 'text-rose-400 bg-rose-500/10 border-rose-500/30';
    } else if (percentage < 70) {
      grade = 'B Competent';
      gradeColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    } else if (percentage < 90) {
      grade = 'A Proficient';
      gradeColor = 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
    }

    if (badgeEl) {
      badgeEl.className = `px-3 py-1 rounded-full text-xs font-semibold border ${gradeColor}`;
      badgeEl.innerText = `${grade} (${correct}/${total} Correct)`;
    }

    // Weak topics pills
    if (weakListEl) {
      if (weakTopics.length === 0) {
        weakListEl.innerHTML = `<span class="text-xs text-emerald-400">Mastered all tested topics with 100% accuracy! 🎯</span>`;
      } else {
        weakListEl.innerHTML = weakTopics.map(t => `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/30">
            <i data-lucide="alert-circle" class="w-3.5 h-3.5"></i> ${t}
          </span>
        `).join('');
      }
    }

    // Detailed question-by-question breakdown
    if (reviewListEl) {
      reviewListEl.innerHTML = this.currentQuiz.questions.map((q, idx) => {
        const userChoice = this.userAnswers[q.id];
        const isCorrect = userChoice === q.correctIndex;

        return `
          <div class="p-4 rounded-xl border ${isCorrect ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-rose-500/30 bg-rose-950/10'} mb-3">
            <div class="flex items-center justify-between text-xs mb-2 pb-1.5 border-b border-white/5">
              <span class="font-semibold text-slate-300">Question ${idx + 1} • ${q.topic || 'Concept'}</span>
              <span class="font-semibold ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}">
                ${isCorrect ? '✓ Correct (+25 XP)' : '✗ Incorrect'}
              </span>
            </div>
            <p class="text-sm font-medium text-slate-100 mb-3">${q.question}</p>
            <div class="grid grid-cols-1 gap-2 text-xs mb-3">
              ${q.options.map((opt, optIdx) => {
                let optStyle = 'border-slate-800 text-slate-400';
                if (optIdx === q.correctIndex) {
                  optStyle = 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200 font-medium';
                } else if (optIdx === userChoice && !isCorrect) {
                  optStyle = 'border-rose-500/50 bg-rose-500/20 text-rose-200';
                }
                return `
                  <div class="p-2 rounded-lg border ${optStyle} flex items-center justify-between">
                    <span>${String.fromCharCode(65 + optIdx)}. ${opt}</span>
                    ${optIdx === q.correctIndex ? '<span class="text-emerald-400 font-semibold">Correct Answer</span>' : ''}
                    ${optIdx === userChoice && !isCorrect ? '<span class="text-rose-400 font-semibold">Your Selection</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>
            <div class="text-xs p-3 rounded-lg bg-slate-900/80 border border-purple-500/20 text-slate-300 leading-relaxed">
              <strong class="text-purple-300">AI Pedagogical Explanation:</strong> ${q.explanation}
            </div>
          </div>
        `;
      }).join('');
    }

    if (window.lucide) window.lucide.createIcons();
  }

  resetToSetup() {
    if (this.resultsView) this.resultsView.classList.add('hidden');
    if (this.examView) this.examView.classList.add('hidden');
    if (this.setupView) this.setupView.classList.remove('hidden');
    if (window.soundEngine) window.soundEngine.playClick();
  }
}

window.QuizEngine = QuizEngine;
window.quizEngine = new QuizEngine();
