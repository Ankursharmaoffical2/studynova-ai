/**
 * StudyNova AI - Interactive AI Study Tutor
 * Pedagogical Personas, Bilingual (English, Hindi, Hinglish), LaTeX rendering, TTS audio & speech recognition
 */

class AITutor {
  constructor() {
    this.messages = [];
    this.currentLevel = 'Undergraduate (B.Tech / B.Sc)';
    this.currentLanguage = 'en'; // 'en', 'hi', 'hinglish'
    this.currentMode = 'step-by-step'; // 'step-by-step', 'eli5', 'socratic', 'exam'
    this.isGenerating = false;

    this.container = document.getElementById('tutor-messages');
    this.input = document.getElementById('tutor-input');
    this.micBtn = document.getElementById('tutor-mic-btn');
    this.sendBtn = document.getElementById('tutor-send-btn');

    this.initDefaultHistory();
  }

  initDefaultHistory() {
    this.messages = [
      {
        id: 'msg-welcome',
        sender: 'ai',
        time: 'Just now',
        text: `Hello Aryan! 🌟 I'm your **StudyNova AI Academic Tutor**. 

I can solve complex equations step-by-step, explain abstract concepts using intuitive analogies, write code proofs, and support you in **English, Hindi (हिंदी), or Hinglish**!

Try asking me about your upcoming **CS-302 Algorithms Exam**, or click any quick prompt below to begin!`
      }
    ];
  }

  setLevel(level) {
    this.currentLevel = level;
    if (window.showToast) window.showToast(`Tutor level adapted to ${level}`, 'info');
  }

  setLanguage(lang) {
    this.currentLanguage = lang;
    const names = { en: 'English', hi: 'Hindi (हिंदी)', hinglish: 'Hinglish (Mix)' };
    if (window.showToast) window.showToast(`Language set to ${names[lang] || lang}`, 'info');
  }

  setMode(mode) {
    this.currentMode = mode;
    const modeNames = {
      'step-by-step': 'Step-by-Step Solver',
      'eli5': 'Simple Analogies (ELI5)',
      'socratic': 'Socratic Guidance',
      'exam': 'Exam Scoring Tricks'
    };
    if (window.showToast) window.showToast(`Tutor mode: ${modeNames[mode]}`, 'info');
  }

  renderMessages() {
    if (!this.container) return;
    this.container.innerHTML = '';

    this.messages.forEach(msg => {
      const msgEl = document.createElement('div');
      msgEl.className = `flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`;

      if (msg.sender === 'ai') {
        msgEl.innerHTML = `
          <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-purple-500/20">
            <i data-lucide="bot" class="w-4 h-4"></i>
          </div>
          <div class="max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-3 bg-slate-900/90 border border-purple-500/20 text-slate-200 shadow-md">
            <div class="flex items-center justify-between text-xs text-slate-400 mb-1.5 pb-1 border-b border-white/5">
              <span class="font-semibold text-purple-300 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                StudyNova Tutor • ${this.currentMode.toUpperCase()}
              </span>
              <div class="flex items-center gap-2">
                <span>${msg.time}</span>
                <button class="tutor-speak-btn hover:text-cyan-400 transition" title="Read Aloud" data-msg-id="${msg.id}">
                  <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
            <div class="tutor-content text-sm leading-relaxed space-y-2">
              ${this.formatMarkdown(msg.text)}
            </div>
          </div>
        `;
      } else {
        msgEl.innerHTML = `
          <div class="max-w-[80%] rounded-2xl rounded-tr-sm px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/25">
            <div class="text-xs text-purple-200/80 mb-1 text-right">${msg.time}</div>
            <div class="text-sm leading-relaxed">${this.escapeHTML(msg.text)}</div>
          </div>
          <img src="${StudyData.student.avatar}" class="w-8 h-8 rounded-lg object-cover shrink-0 border border-purple-400/30">
        `;
      }

      this.container.appendChild(msgEl);
    });

    // Reinitialize icons and KaTeX
    if (window.lucide) window.lucide.createIcons();
    this.renderKaTeX();
    this.scrollToBottom();
    this.attachTTSButtons();
  }

  attachTTSButtons() {
    if (!this.container) return;
    const buttons = this.container.querySelectorAll('.tutor-speak-btn');
    buttons.forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const msgId = btn.getAttribute('data-msg-id');
        const found = this.messages.find(m => m.id === msgId);
        if (found && window.soundEngine) {
          const langCode = this.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';
          window.soundEngine.speak(found.text, langCode);
          if (window.showToast) window.showToast('Speaking explanation...', 'info');
        }
      };
    });
  }

  renderKaTeX() {
    if (window.renderMathInElement && this.container) {
      window.renderMathInElement(this.container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  scrollToBottom() {
    if (this.container) {
      this.container.scrollTop = this.container.scrollHeight;
    }
  }

  escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
  }

  formatMarkdown(text) {
    // Basic Markdown formatting helper
    let out = text
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      // Code blocks
      .replace(/```([a-z]*)\n([\s\S]*?)```/g, (match, lang, code) => {
        return `<div class="my-2 rounded-lg bg-black/60 border border-slate-700/60 p-3 font-mono text-xs text-cyan-300 overflow-x-auto relative group">
          <div class="flex justify-between items-center text-[10px] text-slate-400 pb-1 mb-2 border-b border-slate-800">
            <span>${lang || 'CODE'}</span>
            <button onclick="navigator.clipboard.writeText(this.closest('div').nextElementSibling ? this.closest('div').nextElementSibling.innerText : '')" class="hover:text-white transition">Copy</button>
          </div>
          <pre>${this.escapeHTML(code)}</pre>
        </div>`;
      })
      // Inline code
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-purple-950/60 text-purple-300 font-mono text-xs border border-purple-800/40">$1</code>')
      // Line breaks
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');

    return out;
  }

  sendUserMessage(userText) {
    if (!userText || !userText.trim() || this.isGenerating) return;
    const clean = userText.trim();

    // Add user message
    this.messages.push({
      id: 'msg-' + Date.now(),
      sender: 'user',
      time: 'Just now',
      text: clean
    });

    if (this.input) this.input.value = '';
    this.renderMessages();
    if (window.soundEngine) window.soundEngine.playClick();

    // Trigger AI response generation
    this.generateResponse(clean);
  }

  generateResponse(query) {
    this.isGenerating = true;

    // Show temporary thinking indicator
    const thinkingId = 'thinking-' + Date.now();
    const thinkEl = document.createElement('div');
    thinkEl.id = thinkingId;
    thinkEl.className = 'flex gap-3 justify-start mb-4';
    thinkEl.innerHTML = `
      <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-white shrink-0">
        <i data-lucide="sparkles" class="w-4 h-4 animate-spin"></i>
      </div>
      <div class="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-slate-900/80 border border-purple-500/20 text-slate-300 text-xs flex items-center gap-2">
        <span>StudyNova AI is synthesizing academic steps...</span>
        <span class="flex gap-1">
          <span class="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce"></span>
          <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style="animation-delay: 0.2s"></span>
          <span class="w-1.5 h-1.5 rounded-full bg-pink-400 animate-bounce" style="animation-delay: 0.4s"></span>
        </span>
      </div>
    `;
    this.container.appendChild(thinkEl);
    if (window.lucide) window.lucide.createIcons();
    this.scrollToBottom();

    // Generate intelligent academic explanation
    setTimeout(() => {
      const thinkBox = document.getElementById(thinkingId);
      if (thinkBox) thinkBox.remove();

      const responseText = this.createAcademicResponse(query);
      this.messages.push({
        id: 'msg-' + Date.now(),
        sender: 'ai',
        time: 'Just now',
        text: responseText
      });

      this.isGenerating = false;
      this.renderMessages();
      if (window.soundEngine) window.soundEngine.playSuccessChime();

      // Award XP
      StudyData.student.xp += 15;
      if (window.showToast) window.showToast('+15 XP Earned for active learning!', 'success');
      if (window.updateProfileStats) window.updateProfileStats();
    }, 180);
  }

  createAcademicResponse(query) {
    const q = query.toLowerCase();
    const lang = this.currentLanguage;
    const mode = this.currentMode;

    // Hindi Responses
    if (lang === 'hi') {
      if (q.includes('schrodinger') || q.includes('quantum') || q.includes('भौतिकी')) {
        return `**श्रोडिंगर समीकरण (Schrödinger Equation) - सरल व्याख्या:**\n\nक्वांटम यांत्रिकी में श्रोडिंगर समीकरण उसी प्रकार मूलभूत है जैसे न्यूटन के नियम शास्त्रीय भौतिकी (Classical Physics) में हैं।\n\n**समय-स्वतंत्र श्रोडिंगर समीकरण (TISE):**\n$$-\\frac{\\hbar^2}{2m} \\frac{d^2\\psi}{dx^2} + V(x)\\psi = E\\psi$$\n\n1. **$\\psi(x)$ (तरंग फलन):** यह कण की अवस्था को दर्शाता है।\n2. **$|\\psi(x)|^2$:** मैक्स बॉर्न के नियमानुसार, यह किसी स्थान पर कण के मिलने की प्रायिकता घनत्व (Probability Density) है।\n3. **$E$:** तंत्र की कुल ऊर्जा (ऊर्जा आइगेनमान)।\n\n**महत्वपूर्ण सूत्र:** एक-विमीय अनंत कूप (Infinite 1D Well) के लिए ऊर्जा केवल असतत मान ले सकती है:\n$$E_n = \\frac{n^2 \\pi^2 \\hbar^2}{2mL^2}, \\quad n=1,2,3\\dots$$`;
      }
      return `नमस्ते आर्यन! आपके प्रश्न **"${query}"** का अध्ययन समाधान तैयार है।\n\n**मूल अवधारणा:**\nयह विषय आपकी आगामी परीक्षा के लिए अत्यंत महत्वपूर्ण है। इसे हल करते समय सदैव मुख्य सूत्रों और सीमा शर्तों (Boundary Conditions) का ध्यान रखें।\n\n**अभ्यास प्रश्न:** क्या आप इस विषय पर 3 बहुविकल्पीय प्रश्न (MCQ) हल करना चाहते हैं?`;
    }

    // Hinglish Responses
    if (lang === 'hinglish') {
      if (q.includes('dijkstra') || q.includes('graph') || q.includes('algo')) {
        return `**Dijkstra's Algorithm - Hinglish Guide:**\n\nBhai, Dijkstra algorithm simple greediness par work karta hai! Yeh kisi Single Source se baaki saare vertices tak ka **Shortest Path** nikalta hai (Non-negative edge weights ke sath).\n\n**Working Steps:**\n1. Source vertex ka distance \`0\` set karo, aur baaki sabka \`\\infty\` (infinity).\n2. Ek **Min-Priority Queue (Binary Heap)** use karo taaki minimum distance wala vertex jaldi nikal sake.\n3. Har adjacent neighbor ke liye relaxation check karo:\n   $$\\text{if } (d[u] + w(u,v) < d[v]) \\implies d[v] = d[u] + w(u,v)$$\n\n**Time Complexity:** $\\mathcal{O}((V + E) \\log V)$\n**Exam Trap:** Agar graph mein **Negative Edge Weights** hain toh Dijkstra fail ho jata hai! Wahan **Bellman-Ford** lagana padega!`;
      }
    }

    // English Responses with specific modes
    if (q.includes('integrate') || q.includes('math') || q.includes('integral') || q.includes('calculus')) {
      return `**Step-by-Step Calculus Integration:**\n\nLet's evaluate the indefinite integral $\\int x e^{2x} dx$ using **Integration by Parts**.\n\n**Formula:**\n$$\\int u \\cdot dv = u \\cdot v - \\int v \\cdot du$$\n\n**Step 1: Choose $u$ and $dv$ via LIATE rule:**\n- Algebraic term: $u = x \\implies du = dx$\n- Exponential term: $dv = e^{2x} dx \\implies v = \\int e^{2x} dx = \\frac{1}{2} e^{2x}$\n\n**Step 2: Apply the formula:**\n$$\\int x e^{2x} dx = x \\left( \\frac{1}{2} e^{2x} \\right) - \\int \\frac{1}{2} e^{2x} dx$$\n\n**Step 3: Integrate the remaining term:**\n$$= \\frac{1}{2} x e^{2x} - \\frac{1}{4} e^{2x} + C$$\n\n**Step 4: Factorized final answer:**\n$$\\boxed{ \\frac{e^{2x}}{4} (2x - 1) + C }$$\n\n*Verification check: Differentiating $\\frac{d}{dx} \\left[ \\frac{e^{2x}}{4}(2x-1) \\right]$ yields $x e^{2x}$, confirming the solution is 100% correct!*`;
    }

    if (q.includes('dijkstra') || q.includes('a*') || q.includes('shortest path')) {
      return `**Comprehensive Comparison: Dijkstra vs. A\\* Search Algorithm**\n\nBoth algorithms solve single-source shortest path problems on graphs, but their search strategies differ critically:\n\n| Attribute | Dijkstra's Algorithm | A* Search Algorithm |\n| :--- | :--- | :--- |\n| **Search Paradigm** | Pure Greedy / Blind BFS expansion | Informed / Heuristic-guided search |\n| **Evaluation Function** | $f(n) = g(n)$ (exact path cost from start) | $f(n) = g(n) + h(n)$ (cost + heuristic estimate) |\n| **Space/State Exploration**| Explores outward uniformly in all directions (circular wave) | Explores directedly toward the goal target |\n| **Optimality Guarantee** | Always optimal for non-negative weights | Optimal if heuristic $h(n)$ is **admissible** & **consistent** |\n| **Standard Complexity** | $\\mathcal{O}((V + E)\\log V)$ | Worst-case $\\mathcal{O}(b^d)$, typically much faster in practice |\n\n**Key Takeaway for CS-302:**\n$$h(n) = 0 \\implies A^* \\equiv \\text{Dijkstra}$$`;
    }

    if (q.includes('schrodinger') || q.includes('wave function') || q.includes('quantum')) {
      if (mode === 'eli5') {
        return `**Schrödinger Equation Explained Like You're 5 (ELI5):**\n\nImagine you drop a pebble in a pond. You see ripples spreading out across the water. \n\nIn our everyday world, a baseball is always at one exact spot. But in the tiny atomic world, an electron behaves like a water ripple! \n\nThe **Schrödinger Equation** is simply the rulebook for how these ripples move and wiggle through space:\n\n$$i\\hbar \\frac{\\partial}{\\partial t} \\Psi = \\hat{H}\\Psi$$\n\n- The peak of the ripple is where the electron is **most likely** to be found when you shine a light.\n- When you trap the ripple inside a tiny box (like a guitar string), only specific notes (frequencies) can vibrate without canceling themselves out. Those 'musical notes' are the **quantized energy levels** of atoms!`;
      }

      return `**Schrödinger Wave Equation & Observables Analysis:**\n\nThe fundamental equation of non-relativistic quantum mechanics governing state vector evolution is:\n\n$$i\\hbar \\frac{\\partial}{\\partial t} \\Psi(\\mathbf{r},t) = \\left[ -\\frac{\\hbar^2}{2m} \\nabla^2 + V(\\mathbf{r},t) \\right] \\Psi(\\mathbf{r},t)$$\n\n**Key Principles to Remember:**\n1. **Born Interpretation:** $|\\Psi(\\mathbf{r},t)|^2 d^3r$ represents the probability of measuring the particle in differential volume $d^3r$.\n2. **Conservation of Probability:** $\\frac{d}{dt} \\int_{-\\infty}^{+\\infty} |\\Psi|^2 d^3r = 0$, guaranteed by the Hermiticity of Hamiltonian operator $\\hat{H}$.\n3. **Eigenvalue Problem:** For stationary states, $\\hat{H}\\psi_n = E_n\\psi_n$, yielding orthogonal solutions $\\langle \\psi_m | \\psi_n \\rangle = \\delta_{mn}$.`;
    }

    if (q.includes('benzene') || q.includes('chemistry') || q.includes('organic')) {
      return `**Electrophilic Aromatic Substitution (EAS) Mechanism:**\n\nBenzene does NOT undergo addition reactions because that would destroy its exceptionally stable aromatic $6\\pi$-electron ring ($36\\text{ kcal/mol}$ resonance energy). Instead, it undergoes **substitution**.\n\n**Three-Stage Universal Mechanism:**\n1. **Generation of Electrophile ($E^+$):** E.g., $\\text{HNO}_3 + \\text{H}_2\\text{SO}_4 \\rightarrow \\text{NO}_2^+ + \\text{HSO}_4^- + \\text{H}_2\\text{O}$.\n2. **Electrophilic Attack & Arenium Ion Formation (Rate-Determining Step):**\n   $$\\text{C}_6\\text{H}_6 + E^+ \\xrightarrow{\\text{Slow}} [\\text{C}_6\\text{H}_6E]^+ \\quad (\\sigma\\text{-complex stabilized by 3 resonance structures})$$\n3. **Deprotonation (Fast Step):** A weak base removes the proton from the $sp^3$ carbon, regenerating aromaticity.`;
    }

    // Default Academic Response Generator
    return `**Academic Analysis: ${this.escapeHTML(query)}**\n\nBased on your curriculum profile (**${this.currentLevel}**):\n\n**1. Core Theoretical Principle:**\nThis topic deals with structural optimization and system constraints. When analyzing this concept in examinations, define the underlying boundary conditions first.\n\n**2. Key Mathematical Formulation:**\n$$\\mathcal{F}(\\mathbf{x}) = \\arg\\min_{\\mathbf{x} \\in \\Omega} \\left\\{ \\sum_{i=1}^n \\lambda_i \\cdot \\phi_i(\\mathbf{x}) \\right\\}$$\n\n**3. Exam Advice:**\n- Always mention asymptotic bounds or thermodynamic assumptions.\n- Check for edge cases such as empty inputs, zero division, or boundary singularities.\n\n*Would you like to generate a 3-question practice test or create flashcards for this concept?*`;
  }
}

window.AITutor = AITutor;
