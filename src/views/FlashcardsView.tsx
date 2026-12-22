import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  Sparkles, 
  Plus, 
  Trash2, 
  RotateCw, 
  Check, 
  BookOpen,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Volume2,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { soundEngine } from '../lib/audio';
import { FlashcardDeck, Flashcard, Subject } from '../types';
import { PageHeader } from '../components/PageHeader';
import confetti from 'canvas-confetti';

export const FlashcardsView: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeck | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Mode: Study mode or Revision mode
  const [mode, setMode] = useState<'study' | 'revision'>('study');

  // Modals & forms
  const [showAddCard, setShowAddCard] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newHint, setNewHint] = useState('');
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckSubject, setNewDeckSubject] = useState('General');
  const [generatingAI, setGeneratingAI] = useState(false);

  useEffect(() => {
    if (!user) return;
    async function loadDecks() {
      const [dList, sList] = await Promise.all([
        db.getFlashcardDecks(user!.id),
        db.getSubjects(user!.id),
      ]);
      setDecks(dList);
      setSubjects(sList);
      if (dList.length > 0) {
        setActiveDeck(dList[0]);
      }
    }
    loadDecks();
  }, [user]);

  // Load cards for active deck
  useEffect(() => {
    if (!activeDeck) return;
    async function loadCards() {
      const cardList = await db.getFlashcards(activeDeck!.id);
      setCards(cardList);
      setCurrentIndex(0);
      setIsFlipped(false);
    }
    loadCards();
  }, [activeDeck]);

  // Keyboard shortcut listener: Space to flip, 1-3 to rate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        flipCard();
      } else if (e.code === 'Digit1') {
        handleRateCard('difficult');
      } else if (e.code === 'Digit2') {
        handleRateCard('medium');
      } else if (e.code === 'Digit3') {
        handleRateCard('easy');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, currentIndex, cards]);

  const flipCard = () => {
    setIsFlipped(!isFlipped);
    soundEngine.playClick();
  };

  const handleShuffle = () => {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    showToast('Deck shuffled!', 'info');
  };

  const handleRateCard = async (difficulty: 'easy' | 'medium' | 'difficult') => {
    if (cards.length === 0) return;
    const currentCard = cards[currentIndex];
    if (!currentCard) return;

    let newInterval = currentCard.interval || 1;
    let newEase = currentCard.ease_factor || 2.5;

    if (difficulty === 'difficult') {
      newInterval = 1;
      newEase = Math.max(1.3, newEase - 0.2);
    } else if (difficulty === 'medium') {
      newInterval = Math.round(newInterval * 1.5);
    } else if (difficulty === 'easy') {
      newInterval = Math.round(newInterval * newEase * 1.3);
      newEase += 0.15;
    }

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + newInterval);

    await db.updateFlashcardSRS(currentCard.id, {
      interval: newInterval,
      ease_factor: newEase,
      repetitions: (currentCard.repetitions || 0) + 1,
      next_review_date: nextDate.toISOString().split('T')[0],
      difficulty: difficulty === 'difficult' ? 'hard' : difficulty
    });

    if (profile) {
      await updateProfile({ xp: profile.xp + 10 });
    }
    soundEngine.playClick();

    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    } else {
      confetti({ particleCount: 70, spread: 60 });
      soundEngine.playSuccessChime();
      showToast('Deck review completed! Retention intervals scheduled.', 'success');
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in or register to create flashcard decks.', 'warning');
      return;
    }
    if (!newDeckTitle.trim()) return;

    const created = await db.saveFlashcardDeck({
      user_id: user.id,
      title: newDeckTitle.trim(),
      subject: newDeckSubject || 'General',
    });

    setDecks([created, ...decks]);
    setActiveDeck(created);
    setNewDeckTitle('');
    setShowCreateDeck(false);
    showToast('New flashcard deck created.', 'success');
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to add cards.', 'warning');
      return;
    }
    if (!newQuestion.trim() || !newAnswer.trim() || !activeDeck) return;

    const created = await db.saveFlashcard({
      deck_id: activeDeck.id,
      user_id: user.id,
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      hint: newHint.trim(),
      interval: 1,
      ease_factor: 2.5,
      repetitions: 0,
      next_review_date: new Date().toISOString().split('T')[0],
    });

    setCards([...cards, created]);
    setNewQuestion('');
    setNewAnswer('');
    setNewHint('');
    setShowAddCard(false);
    soundEngine.playSuccessChime();
    showToast('Card added to deck.', 'success');
  };

  const handleAIGenerateCards = async () => {
    if (!user) {
      showToast('Please sign in to generate AI flashcards.', 'warning');
      return;
    }
    if (!activeDeck) return;

    const topic = prompt('Enter concept or chapter to generate flashcards for:', activeDeck.title);
    if (!topic) return;

    setGeneratingAI(true);
    soundEngine.playClick();
    showToast(`AI is generating flashcards for "${topic}"...`, 'info');

    try {
      const generated = await aiService.generateFlashcards(topic, 5);
      const addedList: Flashcard[] = [];
      for (const c of generated) {
        const saved = await db.saveFlashcard({
          deck_id: activeDeck.id,
          user_id: user.id,
          question: c.question,
          answer: c.answer,
          hint: c.hint,
          interval: 1,
          ease_factor: 2.5,
          repetitions: 0,
          next_review_date: new Date().toISOString().split('T')[0],
        });
        addedList.push(saved);
      }
      setCards([...cards, ...addedList]);
      soundEngine.playSuccessChime();
      showToast(`Generated ${addedList.length} flashcards!`, 'success');
    } catch (err: any) {
      showToast(`AI generation failed: ${err.message || 'Check your AI API key'}`, 'error');
    } finally {
      setGeneratingAI(false);
    }
  };

  const currentCard = cards[currentIndex];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Spaced Repetition SRS"
        title="Smart 3D"
        highlight="Flashcards"
        subtitle="Flip cards, rate recall difficulty, and let spaced repetition automatically schedule your best review dates."
        icon={Layers}
        accentClass="from-[#7C5CFC] to-[#22C55E]"
        actions={
          <>
            <button
              onClick={handleAIGenerateCards}
              disabled={generatingAI || !activeDeck}
              className="nova-btn-secondary px-3.5 py-2.5 text-xs font-semibold gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Card Generator</span>
            </button>
            <button
              onClick={() => setShowAddCard(true)}
              disabled={!activeDeck}
              className="nova-btn-primary px-4 py-2.5 text-xs font-semibold gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Add Card</span>
            </button>
          </>
        }
      />

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Decks List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#64748B] dark:text-[#8D98B2] uppercase tracking-wider">
              Flashcard Decks ({decks.length})
            </span>
            <button
              onClick={() => setShowCreateDeck(true)}
              className="text-xs text-[#7C5CFC] hover:underline font-semibold"
            >
              + New Deck
            </button>
          </div>

          <div className="space-y-2">
            {decks.map((deck) => {
              const isSelected = activeDeck?.id === deck.id;
              return (
                <div
                  key={deck.id}
                  onClick={() => setActiveDeck(deck)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition ${
                    isSelected
                      ? 'bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] border-[#7C5CFC] shadow-xs'
                      : 'bg-white dark:bg-[#0D1328]/70 border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC]/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold truncate ${isSelected ? 'text-[#7C5CFC] dark:text-[#A594FD]' : 'text-[#111827] dark:text-[#F3F5FA]'}`}>
                      {deck.title}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[#64748B]">
                      {deck.subject}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {cards.length > 0 && isSelected ? `${cards.length} cards in set` : 'Study set'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 3D Flashcard Stage */}
        <div className="lg:col-span-2 space-y-4">
          {cards.length > 0 && currentCard ? (
            <div className="space-y-4">
              {/* Progress and controls bar */}
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#8D98B2] px-1">
                <span className="font-semibold text-[#111827] dark:text-[#F3F5FA]">
                  Card {currentIndex + 1} of {cards.length}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShuffle}
                    className="p-1.5 rounded-lg border border-[#7C5CFC]/15 dark:border-white/[0.08] hover:text-[#7C5CFC] transition"
                    title="Shuffle cards"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px]">Press Space to flip, 1-3 to rate</span>
                </div>
              </div>

              {/* 3D Flip Card Container */}
              <div
                onClick={flipCard}
                className="perspective-1000 w-full h-72 cursor-pointer select-none"
              >
                <div className={`flashcard-inner w-full h-full relative ${isFlipped ? 'flipped' : ''}`}>
                  {/* Front Side */}
                  <div className="nova-card backface-hidden absolute inset-0 p-8 flex flex-col justify-between items-center text-center">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] text-[#7C5CFC] dark:text-[#A594FD]">
                      Question • Click or Space to reveal
                    </span>

                    <div className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F3F5FA] max-w-lg leading-relaxed">
                      {currentCard.question}
                    </div>

                    <div className="text-xs text-[#64748B]">
                      {currentCard.hint ? `💡 Hint: ${currentCard.hint}` : 'Click card to flip'}
                    </div>
                  </div>

                  {/* Back Side (Answer) */}
                  <div className="nova-card backface-hidden rotate-y-180 absolute inset-0 p-8 flex flex-col justify-between items-center text-center bg-white/60 dark:bg-white/[0.04] border-[#7C5CFC]/40">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#22C55E]/10 text-[#22C55E]">
                      Verified Answer
                    </span>

                    <div className="text-sm sm:text-base font-semibold text-[#111827] dark:text-[#F3F5FA] max-w-lg leading-relaxed">
                      {currentCard.answer}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.speak(currentCard.answer, 'en');
                        }}
                        className="hover:text-[#7C5CFC] transition flex items-center gap-1 text-[11px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Read Answer
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Anki SM-2 Spaced Repetition Buttons */}
              <div className="nova-card p-3 flex items-center justify-between gap-3">
                <button
                  onClick={() => handleRateCard('difficult')}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition"
                >
                  <span className="font-mono text-[10px] mr-1">1:</span> Difficult (1d)
                </button>
                <button
                  onClick={() => handleRateCard('medium')}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold bg-[#F59E0B]/10 text-[#D97706] dark:text-[#FBBF24] hover:bg-[#F59E0B] hover:text-white transition"
                >
                  <span className="font-mono text-[10px] mr-1">2:</span> Medium (3d)
                </button>
                <button
                  onClick={() => handleRateCard('easy')}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E] hover:text-white transition"
                >
                  <span className="font-mono text-[10px] mr-1">3:</span> Easy (6d)
                </button>
              </div>

              {/* Card Navigation */}
              <div className="flex items-center justify-between text-xs">
                <button
                  onClick={() => {
                    setCurrentIndex(Math.max(0, currentIndex - 1));
                    setIsFlipped(false);
                  }}
                  disabled={currentIndex === 0}
                  className="px-3 py-1.5 rounded-lg border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827] disabled:opacity-40 flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <button
                  onClick={() => {
                    setCurrentIndex(Math.min(cards.length - 1, currentIndex + 1));
                    setIsFlipped(false);
                  }}
                  disabled={currentIndex === cards.length - 1}
                  className="px-3 py-1.5 rounded-lg border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827] disabled:opacity-40 flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="nova-card p-12 text-center space-y-3">
              <Layers className="w-10 h-10 text-[#64748B] mx-auto" />
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">This flashcard deck is empty</h3>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                Add flashcards manually or click AI Card Generator to create questions and answers instantly.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  onClick={handleAIGenerateCards}
                  disabled={!activeDeck}
                  className="nova-btn-primary px-4 py-2 text-xs font-semibold gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate with AI</span>
                </button>
                <button
                  onClick={() => setShowAddCard(true)}
                  disabled={!activeDeck}
                  className="nova-btn-secondary px-4 py-2 text-xs font-semibold gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Card Manually</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Deck Modal */}
      {showCreateDeck && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Create Flashcard Deck</h3>
              <button onClick={() => setShowCreateDeck(false)} className="text-[#64748B] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDeck} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Deck Title</label>
                <input
                  type="text"
                  required
                  value={newDeckTitle}
                  onChange={(e) => setNewDeckTitle(e.target.value)}
                  placeholder="e.g. Operating Systems: Synchronization"
                  className="nova-input w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Subject</label>
                <select
                  value={newDeckSubject}
                  onChange={(e) => setNewDeckSubject(e.target.value)}
                  className="nova-input w-full px-2.5 py-2 text-xs"
                >
                  <option value="General">General</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowCreateDeck(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nova-btn-primary px-5 py-2 text-xs font-semibold"
                >
                  Create Deck
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Card Modal */}
      {showAddCard && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] shadow-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">Add New Flashcard</h3>
              <button onClick={() => setShowAddCard(false)} className="text-[#64748B] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCard} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Front (Question or Prompt)</label>
                <textarea
                  rows={3}
                  required
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="e.g. What is the difference between Mutex and Semaphore?"
                  className="nova-input w-full p-2.5 text-xs resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Back (Answer)</label>
                <textarea
                  rows={3}
                  required
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="e.g. Mutex is a locking mechanism with ownership. Semaphore is a signaling mechanism."
                  className="nova-input w-full p-2.5 text-xs resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">Hint (Optional)</label>
                <input
                  type="text"
                  value={newHint}
                  onChange={(e) => setNewHint(e.target.value)}
                  placeholder="e.g. Locking vs Signaling"
                  className="nova-input w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowAddCard(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nova-btn-primary px-5 py-2 text-xs font-semibold"
                >
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
