/**
 * StudyNova AI - 3D Flashcard & Spaced Repetition (SRS) Engine
 */

class FlashcardDeckEngine {
  constructor() {
    this.currentDeck = null;
    this.currentCardIndex = 0;
    this.isFlipped = false;
    this.cramMode = false;

    this.cardInner = document.getElementById('flashcard-3d-inner');
    this.cardFront = document.getElementById('flashcard-front-content');
    this.cardBack = document.getElementById('flashcard-back-content');
    this.cardCategory = document.getElementById('flashcard-category-badge');
    this.deckSelector = document.getElementById('flashcard-deck-select');
    this.progressText = document.getElementById('flashcard-progress-text');
    this.progressBar = document.getElementById('flashcard-progress-bar');

    this.initKeyboard();
  }

  initDeck(deckId) {
    let deck = StudyData.flashcardDecks.find(d => d.id === deckId);
    if (!deck) deck = StudyData.flashcardDecks[0];
    this.currentDeck = deck;
    this.currentCardIndex = 0;
    this.isFlipped = false;
    this.renderCard();
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      // If user is currently typing in an input or textarea, don't trigger flashcard hotkeys
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      // Only handle if flashcards view is active
      const view = document.getElementById('view-flashcards');
      if (!view || view.classList.contains('hidden')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.flip();
      } else if (e.code === 'Digit1' || e.code === 'KeyA') {
        this.rateCard('again');
      } else if (e.code === 'Digit2' || e.code === 'KeyH') {
        this.rateCard('hard');
      } else if (e.code === 'Digit3' || e.code === 'KeyG') {
        this.rateCard('good');
      } else if (e.code === 'Digit4' || e.code === 'KeyE') {
        this.rateCard('easy');
      }
    });
  }

  flip() {
    this.isFlipped = !this.isFlipped;
    if (this.cardInner) {
      if (this.isFlipped) {
        this.cardInner.classList.add('flipped');
      } else {
        this.cardInner.classList.remove('flipped');
      }
    }
    if (window.soundEngine) window.soundEngine.playClick();
  }

  renderCard() {
    if (!this.currentDeck || this.currentDeck.cards.length === 0) return;
    const card = this.currentDeck.cards[this.currentCardIndex];
    if (!card) return;

    this.isFlipped = false;
    if (this.cardInner) this.cardInner.classList.remove('flipped');

    // Update Category badge
    if (this.cardCategory) {
      this.cardCategory.innerText = card.category || this.currentDeck.subject;
    }

    // Update Progress
    const total = this.currentDeck.cards.length;
    const current = this.currentCardIndex + 1;
    if (this.progressText) {
      this.progressText.innerText = `Card ${current} of ${total}`;
    }
    if (this.progressBar) {
      const pct = (current / total) * 100;
      this.progressBar.style.width = `${pct}%`;
    }

    // Front Question
    if (this.cardFront) {
      this.cardFront.innerHTML = `
        <div class="text-xs uppercase tracking-wider text-purple-400 font-bold mb-2">Question / Concept</div>
        <div class="text-base sm:text-lg font-medium text-slate-100 leading-relaxed mb-4">${card.question}</div>
        ${card.hint ? `<div class="text-xs text-slate-400 italic bg-purple-950/30 p-2 rounded-lg border border-purple-500/20">💡 Hint: ${card.hint}</div>` : ''}
      `;
    }

    // Back Answer
    if (this.cardBack) {
      this.cardBack.innerHTML = `
        <div class="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-2">Detailed Solution / Answer</div>
        <div class="text-sm sm:text-base font-normal text-slate-200 leading-relaxed space-y-2">
          ${card.answer.replace(/\n/g, '<br>')}
        </div>
      `;
    }

    // Render KaTeX formulas if any
    const flashcardContainer = document.getElementById('flashcard-container');
    if (window.renderMathInElement && flashcardContainer) {
      window.renderMathInElement(flashcardContainer, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }

    if (window.lucide) window.lucide.createIcons();
  }

  // Spaced Repetition Rating (Anki SM-2 style)
  rateCard(rating) {
    if (!this.currentDeck) return;
    const card = this.currentDeck.cards[this.currentCardIndex];
    if (!card) return;

    if (rating === 'again') {
      card.interval = 1;
      card.easeFactor = Math.max(1.3, (card.easeFactor || 2.5) - 0.2);
    } else if (rating === 'hard') {
      card.interval = Math.round((card.interval || 1) * 1.2);
      card.easeFactor = Math.max(1.3, (card.easeFactor || 2.5) - 0.15);
    } else if (rating === 'good') {
      card.interval = Math.round((card.interval || 1) * (card.easeFactor || 2.5));
    } else if (rating === 'easy') {
      card.interval = Math.round((card.interval || 1) * (card.easeFactor || 2.5) * 1.3);
      card.easeFactor = (card.easeFactor || 2.5) + 0.15;
    }

    StudyData.student.flashcardsReviewed++;
    StudyData.student.xp += 10;
    if (window.updateProfileStats) window.updateProfileStats();

    if (window.soundEngine) window.soundEngine.playClick();

    // Advance to next card
    if (this.currentCardIndex < this.currentDeck.cards.length - 1) {
      this.currentCardIndex++;
      this.renderCard();
    } else {
      // Completed deck!
      if (window.soundEngine) window.soundEngine.playSuccessChime();
      if (window.confetti) window.confetti({ particleCount: 70, spread: 60 });
      if (window.showToast) window.showToast('Deck review completed! Great retention work.', 'success');
      this.currentCardIndex = 0;
      this.renderCard();
    }
  }

  speakCurrentCard() {
    if (!this.currentDeck) return;
    const card = this.currentDeck.cards[this.currentCardIndex];
    if (!card || !window.soundEngine) return;

    const textToRead = this.isFlipped ? card.answer : card.question;
    window.soundEngine.speak(textToRead, 'en-US');
  }

  // AI Flashcard Generator from text
  generateAIFlashcards(topic, cardCount = 3) {
    if (!this.currentDeck) return;

    const newCards = [
      {
        id: 'gen-fc-' + Date.now(),
        question: `Define the primary governing equation and boundary constraints of ${topic}.`,
        answer: `In ${topic}, equilibrium states are maintained via conservation laws subject to boundary Dirichlet or Neumann invariants.`,
        hint: `Think of basic conservation principles.`,
        category: topic,
        interval: 1,
        easeFactor: 2.5
      },
      {
        id: 'gen-fc-' + (Date.now() + 1),
        question: `What is the most frequent misconception when evaluating ${topic}?`,
        answer: `Confusing steady-state equilibrium with transient dynamics, or neglecting non-linear second-order terms under extreme limits.`,
        hint: `Steady-state vs transient.`,
        category: topic,
        interval: 1,
        easeFactor: 2.5
      }
    ];

    this.currentDeck.cards.push(...newCards);
    this.currentDeck.cardCount = this.currentDeck.cards.length;
    if (window.showToast) window.showToast(`✨ Generated ${newCards.length} new AI flashcards for ${topic}!`, 'success');
    this.renderCard();
  }
}

window.FlashcardDeckEngine = FlashcardDeckEngine;
window.flashcardEngine = new FlashcardDeckEngine();
