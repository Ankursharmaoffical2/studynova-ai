/**
 * StudyNova AI - Main Application Controller & View Router
 */

class AppController {
  constructor() {
    this.currentView = 'dashboard';
    this.selectedDocId = 'doc-1';
  }

  init() {
    this.initNavigation();
    this.initGlobalSearch();
    this.initFloatingBuddy();
    this.initSmartNotes();
    this.renderDashboard();
    this.updateProfileStats();

    // Initialize subsystems
    if (window.analyticsCharts) window.analyticsCharts.initAll();
    if (window.flashcardEngine) window.flashcardEngine.initDeck('deck-algo');
    if (window.studyPlanner) {
      // planner ready
    }
    if (window.AITutor) {
      window.aiTutor = new window.AITutor();
      window.aiTutor.renderMessages();
    }
    if (window.AIToolsSuite) {
      window.aiToolsSuite = new window.AIToolsSuite();
    }

    if (window.lucide) window.lucide.createIcons();
    this.renderKaTeXGlobal();

    // Check URL hash if any
    const hash = window.location.hash.replace('#', '');
    if (hash && ['dashboard', 'tutor', 'notes', 'quiz', 'planner', 'analytics', 'flashcards', 'tools'].includes(hash)) {
      this.switchView(hash);
    }
  }

  // -------------------------------------------------------------
  // VIEW ROUTER
  // -------------------------------------------------------------

  switchView(viewName) {
    if (!['dashboard', 'tutor', 'notes', 'quiz', 'planner', 'analytics', 'flashcards', 'tools'].includes(viewName)) return;

    this.currentView = viewName;
    window.location.hash = viewName;

    // Update main view panels
    document.querySelectorAll('.view-panel').forEach(panel => {
      if (panel.id === `view-${viewName}`) {
        panel.classList.remove('hidden');
      } else {
        panel.classList.add('hidden');
      }
    });

    // Update Sidebar Navigation state
    document.querySelectorAll('.nav-item').forEach(item => {
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Subsystem re-render triggers
    if (viewName === 'analytics' && window.analyticsCharts) {
      setTimeout(() => window.analyticsCharts.initAll(), 100);
    } else if (viewName === 'flashcards' && window.flashcardEngine) {
      window.flashcardEngine.renderCard();
    } else if (viewName === 'notes') {
      this.renderSelectedDoc();
    } else if (viewName === 'tools' && window.aiToolsSuite && window.aiToolsSuite.mindMapInstance) {
      setTimeout(() => window.aiToolsSuite.mindMapInstance.resizeCanvas(), 100);
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (window.soundEngine) window.soundEngine.playClick();
    if (window.lucide) window.lucide.createIcons();
    this.renderKaTeXGlobal();
  }

  initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const view = item.dataset.view;
        if (view) this.switchView(view);
      });
    });

    // Mobile sidebar toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('app-sidebar');
    if (mobileMenuBtn && sidebar) {
      mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('sidebar-collapsed');
      });
    }
  }

  renderKaTeXGlobal() {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  // -------------------------------------------------------------
  // DASHBOARD RENDERING
  // -------------------------------------------------------------

  renderDashboard() {
    // 1. Welcome Message with Time-of-day greeting
    const welcomeEl = document.getElementById('dash-welcome-text');
    const now = new Date();
    const hours = now.getHours();
    let greeting = 'Good morning';
    if (hours >= 12 && hours < 17) greeting = 'Good afternoon';
    else if (hours >= 17) greeting = 'Good evening';

    if (welcomeEl) {
      welcomeEl.innerHTML = `${greeting}, <span class="gradient-text-purple font-bold">${StudyData.student.name}</span>! Ready to excel today?`;
    }

    // 2. Goal Progress Ring
    const goalRatio = StudyData.student.todayStudiedHours / StudyData.student.dailyGoalHours;
    const goalPct = Math.round(goalRatio * 100);
    const goalPctEl = document.getElementById('dash-goal-pct');
    const goalHoursEl = document.getElementById('dash-goal-hours');
    const goalRingEl = document.getElementById('dash-goal-circle');

    if (goalPctEl) goalPctEl.innerText = `${goalPct}%`;
    if (goalHoursEl) goalHoursEl.innerText = `${StudyData.student.todayStudiedHours}h / ${StudyData.student.dailyGoalHours}h`;
    if (goalRingEl) {
      const radius = 42;
      const circ = 2 * Math.PI * radius;
      goalRingEl.style.strokeDashoffset = circ * (1 - Math.min(1, goalRatio));
    }

    // 3. Streak Count
    const streakEl = document.getElementById('dash-streak-count');
    if (streakEl) streakEl.innerText = `${StudyData.student.streakDays} Days`;

    // 4. Upcoming Exams Widget
    const examsContainer = document.getElementById('dash-upcoming-exams');
    if (examsContainer) {
      examsContainer.innerHTML = StudyData.upcomingExams.map(ex => {
        const isCritical = ex.daysLeft <= 3;
        return `
          <div class="p-3.5 rounded-xl border ${isCritical ? 'border-rose-500/40 bg-rose-950/10' : 'border-slate-800 bg-slate-900/50'} flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl ${isCritical ? 'bg-rose-500/20 text-rose-400' : 'bg-purple-500/20 text-purple-400'} flex items-center justify-center font-bold text-sm">
                ${ex.daysLeft}d
              </div>
              <div>
                <div class="text-sm font-semibold text-slate-100">${ex.title}</div>
                <div class="text-xs text-slate-400">${ex.code} • Target ${ex.targetScore}</div>
              </div>
            </div>
            <button onclick="window.quizEngine.startQuiz('quiz-algo-mock'); window.switchView('quiz')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/30 text-purple-300 border border-purple-500/40 hover:bg-purple-600 hover:text-white transition">
              Revise
            </button>
          </div>
        `;
      }).join('');
    }

    // 5. Recently Studied Subjects
    const recentContainer = document.getElementById('dash-recent-subjects');
    if (recentContainer) {
      recentContainer.innerHTML = StudyData.recentSubjects.map(sub => `
        <div class="p-4 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-purple-500/30 transition">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold text-purple-400">${sub.subject}</span>
            <span class="text-xs text-slate-400">${sub.lastStudied}</span>
          </div>
          <h4 class="text-sm font-bold text-white mb-3">${sub.title}</h4>
          <div class="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Progress (${sub.masteredCards}/${sub.totalCards} cards)</span>
            <span class="font-semibold text-slate-200">${sub.progress}%</span>
          </div>
          <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div class="bg-gradient-to-r ${sub.color} h-full rounded-full" style="width: ${sub.progress}%"></div>
          </div>
        </div>
      `).join('');
    }

    // 6. AI Recommendations
    const recContainer = document.getElementById('dash-ai-recommendations');
    if (recContainer) {
      recContainer.innerHTML = StudyData.aiRecommendations.map(rec => `
        <div class="p-4 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-purple-500/40 transition">
          <div class="flex items-center justify-between mb-2">
            <span class="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${rec.badgeColor}">
              ${rec.badge}
            </span>
          </div>
          <h4 class="text-sm font-bold text-slate-100 mb-1">${rec.title}</h4>
          <p class="text-xs text-slate-400 mb-3">${rec.reason}</p>
          <button onclick="window.appController.handleRecommendation('${rec.actionType}', '${rec.targetId}')" class="w-full py-2 rounded-lg text-xs font-semibold bg-purple-600/30 text-purple-200 hover:bg-purple-600 hover:text-white border border-purple-500/40 transition">
            ${rec.actionLabel} →
          </button>
        </div>
      `).join('');
    }
  }

  handleRecommendation(actionType, targetId) {
    if (actionType === 'quiz') {
      this.switchView('quiz');
      if (window.quizEngine) window.quizEngine.startQuiz('quiz-algo-mock');
    } else if (actionType === 'flashcards') {
      this.switchView('flashcards');
      if (window.flashcardEngine) window.flashcardEngine.initDeck(targetId);
    }
  }

  updateProfileStats() {
    const s = StudyData.student;

    // Sidebar level, XP, streak
    const levelEl = document.getElementById('user-level-badge');
    const xpEl = document.getElementById('user-xp-display');
    const streakEl = document.getElementById('user-streak-display');
    const nameEl = document.getElementById('user-name-display');

    if (levelEl) levelEl.innerText = `Lv. ${s.level} ${s.levelTitle}`;
    if (xpEl) xpEl.innerText = `${s.xp.toLocaleString()} XP`;
    if (streakEl) streakEl.innerText = `${s.streakDays}d`;
    if (nameEl) nameEl.innerText = s.name;
  }

  // -------------------------------------------------------------
  // SMART NOTES DOCUMENT HUB
  // -------------------------------------------------------------

  initSmartNotes() {
    // Dropzone logic
    const dropzone = document.getElementById('notes-dropzone');
    const fileInput = document.getElementById('notes-file-input');

    if (dropzone && fileInput) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dropzone-active');
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dropzone-active');
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dropzone-active');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          this.handleFileUpload(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          this.handleFileUpload(e.target.files[0]);
        }
      });
    }

    this.renderDocTabs();
    this.renderSelectedDoc();
  }

  handleFileUpload(file) {
    if (window.showToast) window.showToast(`Analyzing ${file.name} with StudyNova AI...`, 'info');
    if (window.soundEngine) window.soundEngine.playClick();

    // Show simulated progress
    const modal = document.getElementById('notes-processing-modal');
    if (modal) modal.classList.remove('hidden');

    const steps = [
      'Extracting text, formulas, and structural AST...',
      'Synthesizing executive summary and key principles...',
      'Deriving LaTeX equations and chapter breakdowns...',
      'Generating high-yield exam flashcards and quiz bank...'
    ];
    let stepIdx = 0;
    const stepEl = document.getElementById('notes-proc-step');

    const interval = setInterval(() => {
      stepIdx++;
      if (stepIdx < steps.length) {
        if (stepEl) stepEl.innerText = steps[stepIdx];
      } else {
        clearInterval(interval);
        if (modal) modal.classList.add('hidden');

        // Add to smart documents
        const newDoc = {
          id: 'doc-' + Date.now(),
          title: file.name,
          fileType: file.name.split('.').pop().toUpperCase(),
          fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
          pageCount: Math.floor(Math.random() * 20) + 10,
          uploadedAt: 'Just now',
          subject: 'Custom Uploaded Document',
          status: 'Analyzed by StudyNova Engine',
          summary: `AI deep analysis of ${file.name} covering core theoretical principles, key derivation paths, and exam preparation highlights.`,
          executiveBulletPoints: [
            `Core conceptual model extracted from document contents.`,
            `Primary governing equations validated and formatted into standard LaTeX.`,
            `Key edge cases and diagnostic questions isolated for study.`
          ],
          keyFormulas: [
            { label: 'Fundamental Invariant', math: '\\mathcal{H}\\Psi = E\\Psi' },
            { label: 'Asymptotic Bound', math: '\\mathcal{O}(N \\log N)' }
          ],
          chapters: [
            { num: 1, title: 'Introduction & Core Foundations', content: 'Comprehensive overview of foundational principles and empirical observations.' },
            { num: 2, title: 'Mathematical Formulation & Models', content: 'Step-by-step analytical equations and system parameter definitions.' }
          ]
        };

        StudyData.smartDocuments.unshift(newDoc);
        this.selectedDocId = newDoc.id;
        this.renderDocTabs();
        this.renderSelectedDoc();

        StudyData.student.completedChapters++;
        StudyData.student.xp += 100;
        this.updateProfileStats();

        if (window.soundEngine) window.soundEngine.playSuccessChime();
        if (window.confetti) window.confetti({ particleCount: 60, spread: 60 });
        if (window.showToast) window.showToast('✨ Document analyzed successfully! +100 XP', 'success');
      }
    }, 150);
  }

  renderDocTabs() {
    const container = document.getElementById('notes-doc-tabs');
    if (!container) return;

    container.innerHTML = StudyData.smartDocuments.map(doc => {
      const isSelected = doc.id === this.selectedDocId;
      return `
        <button 
          onclick="window.appController.selectDoc('${doc.id}')"
          class="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-left transition-all ${
            isSelected 
              ? 'bg-purple-600/20 border-purple-500 text-white shadow-md shadow-purple-500/10' 
              : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }"
        >
          <i data-lucide="${doc.fileType === 'PDF' ? 'file-text' : doc.fileType === 'DOCX' ? 'file' : 'presentation'}" class="w-4 h-4 text-purple-400 shrink-0"></i>
          <div class="truncate">
            <div class="text-xs font-semibold truncate max-w-[140px]">${doc.title}</div>
            <div class="text-[10px] text-slate-500">${doc.fileSize} • ${doc.subject}</div>
          </div>
        </button>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  selectDoc(docId) {
    this.selectedDocId = docId;
    this.renderDocTabs();
    this.renderSelectedDoc();
    if (window.soundEngine) window.soundEngine.playClick();
  }

  renderSelectedDoc() {
    const doc = StudyData.smartDocuments.find(d => d.id === this.selectedDocId) || StudyData.smartDocuments[0];
    if (!doc) return;

    const titleEl = document.getElementById('notes-selected-title');
    const metaEl = document.getElementById('notes-selected-meta');
    const summaryEl = document.getElementById('notes-selected-summary');
    const bulletsEl = document.getElementById('notes-selected-bullets');
    const formulasEl = document.getElementById('notes-selected-formulas');
    const chaptersEl = document.getElementById('notes-selected-chapters');

    if (titleEl) titleEl.innerText = doc.title;
    if (metaEl) metaEl.innerText = `${doc.subject} • ${doc.pageCount} Pages • ${doc.fileSize} • Uploaded ${doc.uploadedAt}`;
    if (summaryEl) summaryEl.innerText = doc.summary;

    if (bulletsEl) {
      bulletsEl.innerHTML = doc.executiveBulletPoints.map(b => `
        <li class="flex items-start gap-2 text-xs sm:text-sm text-slate-300">
          <i data-lucide="check" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"></i>
          <span>${b}</span>
        </li>
      `).join('');
    }

    if (formulasEl) {
      formulasEl.innerHTML = doc.keyFormulas.map(f => `
        <div class="p-3 rounded-xl bg-slate-950/80 border border-purple-500/20 text-xs">
          <div class="text-[11px] font-semibold text-purple-400 mb-1">${f.label}</div>
          <div class="font-mono text-slate-200">$$${f.math}$$</div>
        </div>
      `).join('');
    }

    if (chaptersEl) {
      chaptersEl.innerHTML = doc.chapters.map(c => `
        <div class="p-4 rounded-xl border border-slate-800 bg-slate-900/60 mb-3">
          <h4 class="text-sm font-bold text-white mb-1.5">Chapter ${c.num}: ${c.title}</h4>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${c.content}</p>
        </div>
      `).join('');
    }

    if (window.lucide) window.lucide.createIcons();
    this.renderKaTeXGlobal();
  }

  // -------------------------------------------------------------
  // GLOBAL SEARCH & COMMAND PALETTE (Ctrl+K)
  // -------------------------------------------------------------

  initGlobalSearch() {
    const modal = document.getElementById('global-search-modal');
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    const searchTrigger = document.getElementById('global-search-trigger');

    const openSearch = () => {
      if (modal) modal.classList.remove('hidden');
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
        this.runSearch('');
      }
    };

    const closeSearch = () => {
      if (modal) modal.classList.add('hidden');
    };

    if (searchTrigger) searchTrigger.addEventListener('click', openSearch);

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal && modal.classList.contains('hidden')) {
          openSearch();
        } else {
          closeSearch();
        }
      } else if (e.key === 'Escape') {
        closeSearch();
        this.closeModals();
      }
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.runSearch(e.target.value);
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeSearch();
      });
    }
  }

  runSearch(query) {
    const container = document.getElementById('global-search-results');
    if (!container) return;

    const q = query.toLowerCase().trim();

    const items = [
      { type: 'view', title: 'AI Study Tutor', desc: 'Ask academic questions in Hindi & English', target: 'tutor', icon: 'bot' },
      { type: 'view', title: 'Smart Notes Hub', desc: 'Analyze PDFs, DOCX, PPTs & formula sheets', target: 'notes', icon: 'file-text' },
      { type: 'view', title: 'AI Quiz Generator', desc: 'Practice mock exams & diagnostic tests', target: 'quiz', icon: 'check-square' },
      { type: 'view', title: 'Study Planner & Pomodoro', desc: 'Manage timetable and focus sessions', target: 'planner', icon: 'clock' },
      { type: 'view', title: 'Performance Analytics', desc: 'Subject mastery radar & accuracy curves', target: 'analytics', icon: 'bar-chart-2' },
      { type: 'view', title: '3D Flashcards & Revision', desc: 'Spaced repetition memory drills', target: 'flashcards', icon: 'layers' },
      { type: 'view', title: 'AI Tools Suite', desc: 'Homework helper, code explainer, mind map', target: 'tools', icon: 'sparkles' },
      { type: 'exam', title: 'CS-302 Algorithms Exam Prep', desc: 'Mock test on graph theory & Dijkstra', target: 'quiz', icon: 'binary' },
      { type: 'doc', title: 'Quantum Mechanics Fundamentals', desc: 'Wave functions & Schrödinger equation', target: 'notes', icon: 'atom' }
    ];

    const filtered = q ? items.filter(i => i.title.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q)) : items;

    container.innerHTML = filtered.map(item => `
      <div 
        onclick="window.appController.switchView('${item.target}'); document.getElementById('global-search-modal').classList.add('hidden')"
        class="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800/80 cursor-pointer border border-transparent hover:border-purple-500/30 transition group"
      >
        <div class="w-8 h-8 rounded-lg bg-purple-600/20 text-purple-400 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center shrink-0 transition">
          <i data-lucide="${item.icon}" class="w-4 h-4"></i>
        </div>
        <div class="flex-1">
          <div class="text-xs font-semibold text-slate-200 group-hover:text-white">${item.title}</div>
          <div class="text-[11px] text-slate-400">${item.desc}</div>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-600 group-hover:text-purple-400 transition"></i>
      </div>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  // -------------------------------------------------------------
  // FLOATING BUDDY ASSISTANT (Bottom-Right Widget)
  // -------------------------------------------------------------

  initFloatingBuddy() {
    const trigger = document.getElementById('floating-buddy-btn');
    const drawer = document.getElementById('floating-buddy-drawer');
    const closeBtn = document.getElementById('floating-buddy-close');
    const sendBtn = document.getElementById('floating-buddy-send');
    const input = document.getElementById('floating-buddy-input');

    if (trigger && drawer) {
      trigger.addEventListener('click', () => {
        drawer.classList.toggle('hidden');
        if (!drawer.classList.contains('hidden') && input) {
          input.focus();
        }
        if (window.soundEngine) window.soundEngine.playClick();
      });
    }

    if (closeBtn && drawer) {
      closeBtn.addEventListener('click', () => {
        drawer.classList.add('hidden');
      });
    }

    const sendBuddyMsg = () => {
      if (!input) return;
      const val = input.value.trim();
      if (!val) return;
      input.value = '';

      // Switch to tutor view and pass query
      this.switchView('tutor');
      if (window.aiTutor) {
        window.aiTutor.sendUserMessage(val);
      }
      if (drawer) drawer.classList.add('hidden');
    };

    if (sendBtn) sendBtn.addEventListener('click', sendBuddyMsg);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendBuddyMsg();
      });
    }
  }

  // -------------------------------------------------------------
  // MODALS & BADGES DRAWER
  // -------------------------------------------------------------

  openBadgesModal() {
    const modal = document.getElementById('badges-modal');
    const list = document.getElementById('badges-list-container');
    if (!modal || !list) return;

    list.innerHTML = StudyData.badges.map(b => `
      <div class="p-4 rounded-xl border ${b.bg} flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-black/40 flex items-center justify-center shrink-0 ${b.color}">
          <i data-lucide="${b.icon}" class="w-5 h-5"></i>
        </div>
        <div class="flex-1">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-bold text-white">${b.title}</h4>
            <span class="text-xs font-semibold text-purple-400">${b.xp}</span>
          </div>
          <p class="text-xs text-slate-400 mt-0.5">${b.description}</p>
          <div class="text-[10px] text-slate-500 mt-1">${b.unlocked ? `Unlocked ${b.unlockedDate}` : 'Locked in progress'}</div>
        </div>
      </div>
    `).join('');

    modal.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
    if (window.soundEngine) window.soundEngine.playClick();
  }

  closeModals() {
    document.querySelectorAll('.app-modal').forEach(m => m.classList.add('hidden'));
  }
}

// Global Toast Notification Helper
window.showToast = function(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const typeStyles = {
    info: 'border-purple-500/40 bg-slate-900/95 text-slate-200',
    success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-200',
    warning: 'border-amber-500/40 bg-slate-900/95 text-amber-200',
    error: 'border-rose-500/40 bg-slate-900/95 text-rose-200'
  };

  const icons = {
    info: 'info',
    success: 'check-circle-2',
    warning: 'alert-triangle',
    error: 'alert-octagon'
  };

  toast.className = `toast flex items-center gap-2.5 px-4 py-3 rounded-xl border ${typeStyles[type] || typeStyles.info} shadow-xl backdrop-blur-md text-xs font-medium max-w-sm`;
  toast.innerHTML = `
    <i data-lucide="${icons[type] || 'bell'}" class="w-4 h-4 shrink-0 text-purple-400"></i>
    <span class="flex-1">${msg}</span>
  `;

  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};

// Global view switch helper for HTML inline callbacks
window.switchView = function(view) {
  if (window.appController) {
    window.appController.switchView(view);
  }
};

window.updateProfileStats = function() {
  if (window.appController) {
    window.appController.updateProfileStats();
  }
};

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  window.appController = new AppController();
  window.appController.init();
});
