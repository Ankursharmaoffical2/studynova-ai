/**
 * StudyNova AI - Study Planner, Pomodoro Focus Timer & Smart Timetable
 */

class StudyPlanner {
  constructor() {
    // Pomodoro State
    this.mode = 'work'; // 'work', 'shortBreak', 'longBreak'
    this.timeLeft = 25 * 60;
    this.totalTime = 25 * 60;
    this.timerId = null;
    this.isRunning = false;
    this.sessionsCompleted = 4;
    this.targetSessions = 6;

    // Filter state for tasks
    this.taskFilter = 'all';

    this.initDOM();
  }

  initDOM() {
    this.timeDisplay = document.getElementById('pomo-timer-display');
    this.modeDisplay = document.getElementById('pomo-mode-badge');
    this.circleProgress = document.getElementById('pomo-progress-ring');
    this.startBtn = document.getElementById('pomo-start-btn');
    this.ambientSelect = document.getElementById('pomo-ambient-select');
    this.ambientVol = document.getElementById('pomo-volume-slider');

    this.updatePomodoroDisplay();
    this.renderTasks();
    this.renderWeeklyTimetable();
    this.renderExamCountdowns();
  }

  // -------------------------------------------------------------
  // POMODORO TIMER ENGINE
  // -------------------------------------------------------------

  setMode(mode) {
    this.pauseTimer();
    this.mode = mode;

    if (mode === 'work') {
      this.totalTime = 25 * 60;
    } else if (mode === 'shortBreak') {
      this.totalTime = 5 * 60;
    } else if (mode === 'longBreak') {
      this.totalTime = 15 * 60;
    }

    this.timeLeft = this.totalTime;
    this.updatePomodoroDisplay();

    // Mode tab button active styles
    document.querySelectorAll('.pomo-mode-tab').forEach(tab => {
      if (tab.dataset.mode === mode) {
        tab.className = 'pomo-mode-tab px-4 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white shadow-md shadow-purple-500/20';
      } else {
        tab.className = 'pomo-mode-tab px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/80 text-slate-400 hover:text-white transition';
      }
    });

    if (window.soundEngine) window.soundEngine.playClick();
  }

  toggleTimer() {
    if (this.isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  }

  startTimer() {
    this.isRunning = true;
    if (this.startBtn) {
      this.startBtn.innerHTML = `<i data-lucide="pause" class="w-5 h-5"></i> <span>Pause Focus</span>`;
      this.startBtn.className = 'gradient-button px-6 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 text-white';
    }

    // Auto-start ambient sound if selected
    if (this.ambientSelect && this.ambientSelect.value !== 'none' && window.soundEngine) {
      window.soundEngine.startAmbient(this.ambientSelect.value);
    }

    this.timerId = setInterval(() => {
      this.timeLeft--;

      if (this.timeLeft <= 0) {
        this.onSessionComplete();
        return;
      }

      this.updatePomodoroDisplay();
    }, 1000);

    if (window.lucide) window.lucide.createIcons();
  }

  pauseTimer() {
    this.isRunning = false;
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = null;

    if (this.startBtn) {
      this.startBtn.innerHTML = `<i data-lucide="play" class="w-5 h-5"></i> <span>Start Focus</span>`;
      this.startBtn.className = 'gradient-button px-6 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 text-white';
    }

    // Pause ambient sound
    if (window.soundEngine) window.soundEngine.stopAmbient();
    if (window.lucide) window.lucide.createIcons();
  }

  resetTimer() {
    this.pauseTimer();
    this.timeLeft = this.totalTime;
    this.updatePomodoroDisplay();
    if (window.soundEngine) window.soundEngine.playClick();
  }

  onSessionComplete() {
    this.pauseTimer();
    if (window.soundEngine) window.soundEngine.playPomodoroBell();

    if (this.mode === 'work') {
      this.sessionsCompleted++;
      StudyData.student.xp += 50;
      StudyData.student.todayStudiedHours += 0.42; // +25 mins
      if (window.showToast) window.showToast('🎉 Focus session completed! +50 XP. Take a 5-minute break.', 'success');
      if (window.confetti) window.confetti({ particleCount: 50, spread: 50 });
      this.setMode('shortBreak');
    } else {
      if (window.showToast) window.showToast('Break finished! Ready to focus again?', 'info');
      this.setMode('work');
    }

    if (window.updateProfileStats) window.updateProfileStats();
  }

  updatePomodoroDisplay() {
    const mins = Math.floor(this.timeLeft / 60);
    const secs = this.timeLeft % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    if (this.timeDisplay) this.timeDisplay.innerText = timeStr;

    // SVG Circular progress bar
    if (this.circleProgress) {
      const radius = 80;
      const circumference = 2 * Math.PI * radius;
      const progressFraction = (this.totalTime - this.timeLeft) / this.totalTime;
      const offset = circumference * (1 - progressFraction);
      this.circleProgress.style.strokeDashoffset = offset;
    }

    // Sessions count indicator
    const sessionCountEl = document.getElementById('pomo-session-count');
    if (sessionCountEl) {
      sessionCountEl.innerText = `${this.sessionsCompleted} of ${this.targetSessions} completed`;
    }
  }

  setAmbient(type) {
    if (window.soundEngine) {
      if (type === 'none') {
        window.soundEngine.stopAmbient();
      } else if (this.isRunning) {
        window.soundEngine.startAmbient(type);
      }
    }
  }

  // -------------------------------------------------------------
  // DAILY TASKS MANAGER
  // -------------------------------------------------------------

  renderTasks() {
    const container = document.getElementById('planner-task-list');
    if (!container) return;

    let filtered = StudyData.planner.todayTasks;
    if (this.taskFilter === 'pending') {
      filtered = filtered.filter(t => !t.completed);
    } else if (this.taskFilter === 'completed') {
      filtered = filtered.filter(t => t.completed);
    }

    container.innerHTML = filtered.map(t => {
      const prioStyles = {
        high: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
        medium: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        low: 'text-slate-400 bg-slate-500/10 border-slate-500/30'
      };

      return `
        <div class="flex items-center justify-between p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-slate-900/70 transition-all group ${t.completed ? 'opacity-60' : ''}">
          <div class="flex items-center gap-3">
            <button 
              onclick="window.studyPlanner.toggleTask('${t.id}')"
              class="w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                t.completed 
                  ? 'bg-purple-600 border-purple-500 text-white shadow-sm shadow-purple-500/30' 
                  : 'border-slate-600 hover:border-purple-400'
              }"
            >
              ${t.completed ? '<i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>' : ''}
            </button>
            <div>
              <div class="text-sm font-medium ${t.completed ? 'line-through text-slate-400' : 'text-slate-200'}">
                ${t.title}
              </div>
              <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span>${t.subject}</span>
                <span>•</span>
                <span>Due ${t.dueTime}</span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-md border ${prioStyles[t.priority]}">
              ${t.priority}
            </span>
            <span class="text-xs font-semibold text-purple-400">+${t.xp} XP</span>
          </div>
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  toggleTask(taskId) {
    const task = StudyData.planner.todayTasks.find(t => t.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    if (task.completed) {
      StudyData.student.xp += task.xp;
      if (window.soundEngine) window.soundEngine.playSuccessChime();
      if (window.showToast) window.showToast(`Task completed! +${task.xp} XP`, 'success');
    } else {
      StudyData.student.xp = Math.max(0, StudyData.student.xp - task.xp);
      if (window.soundEngine) window.soundEngine.playClick();
    }

    if (window.updateProfileStats) window.updateProfileStats();
    this.renderTasks();
  }

  filterTasks(filter) {
    this.taskFilter = filter;
    document.querySelectorAll('.task-filter-btn').forEach(btn => {
      if (btn.dataset.filter === filter) {
        btn.className = 'task-filter-btn px-3 py-1 rounded-lg text-xs font-semibold bg-purple-600/30 text-purple-300 border border-purple-500/40';
      } else {
        btn.className = 'task-filter-btn px-3 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition';
      }
    });
    this.renderTasks();
  }

  addTask(title, subject, priority = 'medium', dueTime = 'Today') {
    if (!title || !title.trim()) return;
    const newTask = {
      id: 'task-' + Date.now(),
      title: title.trim(),
      subject: subject || 'General Study',
      dueTime: dueTime,
      priority: priority,
      completed: false,
      xp: priority === 'high' ? 50 : 30
    };

    StudyData.planner.todayTasks.unshift(newTask);
    this.renderTasks();
    if (window.soundEngine) window.soundEngine.playClick();
    if (window.showToast) window.showToast('New study task added!', 'info');
  }

  // -------------------------------------------------------------
  // WEEKLY TIMETABLE & EXAM COUNTDOWNS
  // -------------------------------------------------------------

  renderWeeklyTimetable() {
    const container = document.getElementById('planner-weekly-grid');
    if (!container) return;

    container.innerHTML = StudyData.planner.weeklySchedule.map(col => `
      <div class="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 min-w-[130px]">
        <div class="text-xs font-bold text-slate-300 text-center pb-2 mb-2 border-b border-white/5 uppercase tracking-wider">
          ${col.day}
        </div>
        <div class="space-y-2">
          ${col.slots.map(s => `
            <div class="p-2 rounded-lg bg-purple-950/20 border border-purple-500/20 hover:border-purple-400/40 transition">
              <div class="text-[10px] text-purple-300/80 font-mono">${s.time}</div>
              <div class="text-xs font-semibold text-slate-200 mt-0.5">${s.subject}</div>
              <div class="text-[10px] text-slate-500">${s.room}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  renderExamCountdowns() {
    const container = document.getElementById('planner-exam-countdowns');
    if (!container) return;

    container.innerHTML = StudyData.upcomingExams.map(exam => {
      const isCritical = exam.daysLeft <= 3;
      return `
        <div class="p-3.5 rounded-xl border ${isCritical ? 'border-rose-500/40 bg-rose-950/10' : 'border-slate-800 bg-slate-900/60'} flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl ${isCritical ? 'bg-rose-500/20 text-rose-400' : 'bg-purple-500/20 text-purple-400'} flex items-center justify-center font-bold text-sm">
              ${exam.daysLeft}d
            </div>
            <div>
              <div class="text-sm font-semibold text-slate-100">${exam.title}</div>
              <div class="text-xs text-slate-400">${exam.code} • Target: ${exam.targetScore} • Readiness: ${exam.readiness}%</div>
            </div>
          </div>
          <button 
            onclick="window.quizEngine.startQuiz('quiz-algo-mock')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/30 text-purple-300 border border-purple-500/40 hover:bg-purple-600 hover:text-white transition"
          >
            Practice Quiz
          </button>
        </div>
      `;
    }).join('');
  }

  autoOptimizeSchedule() {
    if (window.soundEngine) window.soundEngine.playSuccessChime();
    if (window.showToast) {
      window.showToast('⚡ AI Auto-Scheduler prioritized CS-302 Algorithms revision for maximum exam score!', 'success');
    }
  }
}

window.StudyPlanner = StudyPlanner;
