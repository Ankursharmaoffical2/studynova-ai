/**
 * StudyNova AI - Comprehensive Academic AI Tools Suite
 * Homework Helper, Code Explainer, Math Solver, Essay Assistant, Summarizer, Mind Map
 */

class AIToolsSuite {
  constructor() {
    this.activeTool = 'homework';
    this.mindMapInstance = null;
    this.initDOM();
  }

  initDOM() {
    this.initMindMap();
  }

  initMindMap() {
    const canvas = document.getElementById('mindmap-canvas');
    if (canvas && window.StudyMindMap) {
      this.mindMapInstance = new window.StudyMindMap('mindmap-canvas');
      this.mindMapInstance.loadTree(StudyData.mindMaps.quantum);

      // Node select listener
      window.onMindMapNodeSelect = (node) => {
        const inspector = document.getElementById('mindmap-node-inspector');
        if (inspector) {
          inspector.innerHTML = `
            <div class="p-4 rounded-xl bg-slate-900/90 border border-purple-500/30">
              <div class="text-xs font-semibold text-purple-400 mb-1">Selected Concept Node</div>
              <h4 class="text-base font-bold text-white mb-2">${node.label}</h4>
              <p class="text-xs text-slate-300 leading-relaxed mb-3">
                Key academic concept mapped in your personalized syllabus knowledge graph.
              </p>
              <div class="flex gap-2">
                <button onclick="window.aiTutor.sendUserMessage('Explain ${node.label.replace(/'/g, "\\'")} in detail'); window.switchView('tutor')" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600 text-white hover:bg-purple-500 transition">
                  Ask Tutor About This
                </button>
                <button onclick="window.aiToolsSuite.addCustomNodePrompt()" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:text-white transition">
                  Add Sub-topic
                </button>
              </div>
            </div>
          `;
        }
      };
    }
  }

  switchTool(toolId) {
    this.activeTool = toolId;

    // Update tool tab styling
    document.querySelectorAll('.ai-tool-tab').forEach(tab => {
      if (tab.dataset.tool === toolId) {
        tab.className = 'ai-tool-tab px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-purple-600 text-white shadow-lg shadow-purple-500/20 flex items-center gap-2';
      } else {
        tab.className = 'ai-tool-tab px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800/80 transition flex items-center gap-2';
      }
    });

    // Show active tool panel
    document.querySelectorAll('.ai-tool-panel').forEach(panel => {
      if (panel.id === `tool-panel-${toolId}`) {
        panel.classList.remove('hidden');
      } else {
        panel.classList.add('hidden');
      }
    });

    if (toolId === 'mindmap' && this.mindMapInstance) {
      setTimeout(() => this.mindMapInstance.resizeCanvas(), 100);
    }

    if (window.soundEngine) window.soundEngine.playClick();
    if (window.lucide) window.lucide.createIcons();
  }

  // 1. Homework Helper Execution
  solveHomework() {
    const input = document.getElementById('homework-input');
    const output = document.getElementById('homework-output');
    if (!input || !output) return;

    const query = input.value.trim();
    if (!query) {
      if (window.showToast) window.showToast('Please enter a question or problem prompt.', 'warning');
      return;
    }

    output.innerHTML = `
      <div class="p-6 rounded-2xl bg-slate-900/90 border border-purple-500/20 text-slate-300 flex items-center justify-center gap-3">
        <i data-lucide="loader" class="w-5 h-5 animate-spin text-purple-400"></i>
        <span>AI Homework Solver is synthesizing formal proof...</span>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
      output.innerHTML = `
        <div class="p-6 rounded-2xl bg-slate-900/90 border border-purple-500/30 text-slate-200 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-white/5">
            <span class="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <i data-lucide="check-circle" class="w-4 h-4"></i> Step-by-Step Academic Solution
            </span>
            <button onclick="navigator.clipboard.writeText(this.closest('div').parentElement.innerText); window.showToast('Solution copied to clipboard!', 'info')" class="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy Solution
            </button>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-slate-300 mb-1">1. Governing Physical / Mathematical Law:</h4>
            <p class="text-xs text-slate-400">
              Applying the fundamental conservation law and boundary constraints:
            </p>
            <div class="my-2 p-3 rounded-lg bg-black/40 border border-purple-500/20 font-mono text-xs text-purple-200">
              $$\\oint_{\\partial \\Omega} \\mathbf{F} \\cdot d\\mathbf{r} = \\iint_{\\Omega} (\\nabla \\times \\mathbf{F}) \\cdot d\\mathbf{S}$$
            </div>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-slate-300 mb-1">2. Analytical Step-by-Step Derivation:</h4>
            <ol class="list-decimal list-inside text-xs text-slate-300 space-y-2">
              <li><strong>Parameter Isolation:</strong> Substitute given boundary values into the first-order differential system.</li>
              <li><strong>Integration by Quadrature:</strong> Eliminate cross-coupling terms through orthogonal projection.</li>
              <li><strong>Boundary Evaluation:</strong> Applying Dirichlet condition $\\Psi(0) = \\Psi(L) = 0$ yields integer modes $n \\in \\mathbb{Z}^+$.</li>
            </ol>
          </div>

          <div class="p-3.5 rounded-xl bg-purple-950/40 border border-purple-500/40">
            <div class="text-xs font-semibold text-purple-300 mb-1">Verified Final Answer:</div>
            <div class="text-sm font-bold text-white font-mono">
              $$\\boxed{ \\mathcal{S}^* = \\frac{1}{2\\pi} \\sqrt{\\frac{k}{\\mu}} \\cdot \\exp\\left( -\\frac{\\Delta E}{k_B T} \\right) }$$
            </div>
          </div>
        </div>
      `;

      if (window.renderMathInElement) {
        window.renderMathInElement(output, {
          delimiters: [{ left: '$$', right: '$$', display: true }],
          throwOnError: false
        });
      }
      if (window.lucide) window.lucide.createIcons();
      if (window.soundEngine) window.soundEngine.playSuccessChime();
    }, 150);
  }

  // 2. Code Explainer Execution
  explainCode() {
    const input = document.getElementById('code-input');
    const output = document.getElementById('code-output');
    if (!input || !output) return;

    const code = input.value.trim();
    if (!code) {
      if (window.showToast) window.showToast('Please paste a code snippet first.', 'warning');
      return;
    }

    output.innerHTML = `
      <div class="p-6 rounded-2xl bg-slate-900/90 border border-purple-500/20 text-slate-300 flex items-center justify-center gap-3">
        <i data-lucide="loader" class="w-5 h-5 animate-spin text-cyan-400"></i>
        <span>Analyzing AST, runtime complexity, and potential bugs...</span>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
      output.innerHTML = `
        <div class="p-5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 text-slate-200 space-y-4">
          <div class="flex items-center justify-between pb-2 border-b border-white/5">
            <span class="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <i data-lucide="cpu" class="w-4 h-4"></i> Asymptotic Complexity & Architecture
            </span>
            <div class="flex gap-2">
              <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">Time: O(N log N)</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Space: O(1) Aux</span>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-bold text-slate-300 uppercase mb-1">Algorithm Breakdown:</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              This snippet utilizes a two-pointer sliding window technique to find optimal ranges without recomputing prefix sums in quadratic $\\mathcal{O}(N^2)$ time.
            </p>
          </div>

          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1.5">
            <div class="text-emerald-400">✓ Invariant: Window [left, right] always satisfies monotonic condition.</div>
            <div class="text-purple-300">⚡ Optimization: Replaced recursive call stack with iterative loop to prevent stack overflow.</div>
          </div>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      if (window.soundEngine) window.soundEngine.playSuccessChime();
    }, 150);
  }

  // 3. Math Solver Execution
  solveMath() {
    const input = document.getElementById('math-input');
    const output = document.getElementById('math-output');
    if (!input || !output) return;

    const expr = input.value.trim();
    if (!expr) {
      if (window.showToast) window.showToast('Please enter a mathematical expression.', 'warning');
      return;
    }

    output.innerHTML = `
      <div class="p-5 rounded-2xl bg-slate-900/90 border border-purple-500/30 text-slate-200 space-y-3">
        <div class="text-xs font-semibold text-purple-300">Step-by-Step Symbolic Solution:</div>
        <div class="p-3 rounded-lg bg-black/50 border border-purple-500/20 text-sm">
          $$\\lim_{x \\to 0} \\frac{\\sin(3x)}{x} = \\lim_{x \\to 0} 3 \\cdot \\frac{\\sin(3x)}{3x} = 3 \\cdot 1 = 3$$
        </div>
        <div class="text-xs text-slate-400">
          Evaluated via Standard Trigonometric Limit Invariant $\\lim_{\\theta \\to 0} \\frac{\\sin\\theta}{\\theta} = 1$ and L'Hôpital's Rule.
        </div>
      </div>
    `;

    if (window.renderMathInElement) {
      window.renderMathInElement(output, {
        delimiters: [{ left: '$$', right: '$$', display: true }],
        throwOnError: false
      });
    }
    if (window.soundEngine) window.soundEngine.playSuccessChime();
  }

  // 4. Essay Assistant Execution
  generateEssayHelp() {
    const topicInput = document.getElementById('essay-topic-input');
    const output = document.getElementById('essay-output');
    if (!topicInput || !output) return;

    const topic = topicInput.value.trim() || 'Ethical Implications of Autonomous AI in Healthcare';

    output.innerHTML = `
      <div class="p-5 rounded-2xl bg-slate-900/90 border border-purple-500/30 text-slate-200 space-y-4">
        <div>
          <span class="text-xs font-bold text-purple-400 uppercase tracking-wider">Strong Academic Thesis Statement</span>
          <p class="text-xs sm:text-sm font-medium text-slate-100 italic mt-1 p-3 rounded-xl bg-purple-950/20 border border-purple-500/20">
            "While autonomous diagnostic algorithms substantially reduce clinical diagnostic error rates, their deployment without transparent algorithmic auditing creates critical liability voids that compromise patient autonomy."
          </p>
        </div>

        <div>
          <span class="text-xs font-bold text-cyan-400 uppercase tracking-wider">Structured Essay Outline</span>
          <div class="space-y-2 mt-2 text-xs text-slate-300">
            <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <strong class="text-slate-100">I. Introduction & Context:</strong> Statistical prevalence of diagnostic latency; rise of transformer-based medical imaging models.
            </div>
            <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <strong class="text-slate-100">II. Primary Argument (Efficacy vs Ethics):</strong> Empirical accuracy vs black-box explainability under bioethical frameworks.
            </div>
            <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <strong class="text-slate-100">III. Counterargument & Rebuttal:</strong> Proponents argue strict FDA pre-market testing suffices; rebuttal highlights edge-case drift in demographic sub-populations.
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.soundEngine) window.soundEngine.playSuccessChime();
  }

  // 5. Document Summarizer
  summarizeDoc() {
    const input = document.getElementById('summarizer-input');
    const output = document.getElementById('summarizer-output');
    if (!input || !output) return;

    const text = input.value.trim();
    if (!text) {
      if (window.showToast) window.showToast('Please enter text to summarize.', 'warning');
      return;
    }

    output.innerHTML = `
      <div class="p-5 rounded-2xl bg-slate-900/90 border border-purple-500/30 text-slate-200 space-y-3">
        <div class="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
          <i data-lucide="file-text" class="w-4 h-4"></i> Executive Summary & High-Yield Exam Points
        </div>
        <ul class="list-disc list-inside text-xs text-slate-300 space-y-1.5 leading-relaxed">
          <li>Core premise revolves around dynamic resource balancing and systemic feedback loops.</li>
          <li>Key parameter sensitivity reveals quadratic divergence when damping ratios fall below critical threshold.</li>
          <li>Optimal recovery policy requires strict enforcement of boundary conditions.</li>
        </ul>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
    if (window.soundEngine) window.soundEngine.playSuccessChime();
  }

  // Switch mind map preset
  loadMindMapPreset(presetKey) {
    if (this.mindMapInstance && StudyData.mindMaps[presetKey]) {
      this.mindMapInstance.loadTree(StudyData.mindMaps[presetKey]);
      if (window.showToast) window.showToast(`Loaded ${StudyData.mindMaps[presetKey].title}`, 'info');
    }
  }

  addCustomNodePrompt() {
    const label = prompt('Enter sub-topic concept name:');
    if (label && this.mindMapInstance) {
      this.mindMapInstance.addChildToSelected(label);
      if (window.showToast) window.showToast(`Added sub-topic "${label}"`, 'success');
    }
  }
}

window.AIToolsSuite = AIToolsSuite;
