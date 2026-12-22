import { getSupabase } from './supabase';
import { 
  UserProfile, 
  Subject, 
  SubjectTopic,
  ChatSession, 
  ChatMessage, 
  SmartDocument, 
  Note, 
  Quiz, 
  QuizAttempt, 
  FlashcardDeck, 
  Flashcard, 
  Task, 
  StudySession, 
  Exam, 
  TimetableSlot,
  TutorResponseMode
} from '../types';

// Helper for local storage persistence
function getLocalItem<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(`studynova_db_${key}`);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocalItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`studynova_db_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage write error:', e);
  }
}

// -------------------------------------------------------------
// UNIFIED DATABASE SERVICE
// -------------------------------------------------------------
export const db = {
  // 1. PROFILES
  async getProfile(userId: string): Promise<UserProfile | null> {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (!error && data) return data as UserProfile;
    }
    const profiles = getLocalItem<Record<string, UserProfile>>('profiles', {});
    return profiles[userId] || null;
  },

  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.from('profiles').update(updates).eq('id', userId).select().single();
      if (!error && data) return data as UserProfile;
    }
    const profiles = getLocalItem<Record<string, UserProfile>>('profiles', {});
    const existing = profiles[userId] || {
      id: userId,
      email: '',
      full_name: 'Scholar',
      education_level: 'Undergraduate',
      course: 'Computer Science',
      preferred_language: 'en',
      daily_goal_hours: 4.0,
      level: 1,
      xp: 0,
      streak_days: 1,
      last_active_date: new Date().toISOString().split('T')[0],
      onboarded: false,
      created_at: new Date().toISOString()
    };
    const updated = { ...existing, ...updates };
    profiles[userId] = updated;
    setLocalItem('profiles', profiles);
    return updated;
  },

  // 2. SUBJECTS & TOPICS
  async getSubjects(userId: string): Promise<Subject[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('subjects').select('*').eq('user_id', userId).order('created_at', { ascending: true });
      if (data) return data;
    }
    const all = getLocalItem<Subject[]>('subjects', []);
    return all.filter(s => s.user_id === userId);
  },

  async addSubject(userId: string, name: string, code?: string, color?: string, description?: string): Promise<Subject> {
    const newSubject: Subject = {
      id: 'subj_' + Date.now() + Math.random().toString(36).substring(2, 7),
      user_id: userId,
      name,
      code: code || '',
      description: description || `Academic syllabus for ${name}`,
      color: color || '#7566E8',
      topics: [
        { id: 'top_1', name: 'Fundamental Concepts & Definitions', completed: false },
        { id: 'top_2', name: 'Core Analytical Principles', completed: false },
        { id: 'top_3', name: 'Advanced Exam Problems', completed: false }
      ],
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('subjects').insert(newSubject).select().single();
      if (data) return data;
    }
    const all = getLocalItem<Subject[]>('subjects', []);
    all.push(newSubject);
    setLocalItem('subjects', all);
    return newSubject;
  },

  async updateSubject(id: string, updates: Partial<Subject>): Promise<Subject | null> {
    const all = getLocalItem<Subject[]>('subjects', []);
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    const updated = { ...all[idx], ...updates };
    all[idx] = updated;
    setLocalItem('subjects', all);

    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('subjects').update(updates).eq('id', id);
    }
    return updated;
  },

  async toggleTopicCompleted(subjectId: string, topicId: string): Promise<void> {
    const all = getLocalItem<Subject[]>('subjects', []);
    const sub = all.find(s => s.id === subjectId);
    if (sub && sub.topics) {
      sub.topics = sub.topics.map(t => t.id === topicId ? { ...t, completed: !t.completed } : t);
      setLocalItem('subjects', all);
      const supabase = getSupabase();
      if (supabase) {
        await supabase.from('subjects').update({ topics: sub.topics }).eq('id', subjectId);
      }
    }
  },

  async addTopicToSubject(subjectId: string, topicName: string): Promise<void> {
    const all = getLocalItem<Subject[]>('subjects', []);
    const sub = all.find(s => s.id === subjectId);
    if (sub) {
      if (!sub.topics) sub.topics = [];
      sub.topics.push({ id: 'top_' + Date.now(), name: topicName, completed: false });
      setLocalItem('subjects', all);
      const supabase = getSupabase();
      if (supabase) {
        await supabase.from('subjects').update({ topics: sub.topics }).eq('id', subjectId);
      }
    }
  },

  async deleteSubject(id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('subjects').delete().eq('id', id);
    }
    const all = getLocalItem<Subject[]>('subjects', []);
    setLocalItem('subjects', all.filter(s => s.id !== id));
  },

  // 3. CHAT SESSIONS & MESSAGES
  async getChatSessions(userId: string): Promise<ChatSession[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('chat_sessions').select('*').eq('user_id', userId).order('updated_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<ChatSession[]>('chat_sessions', []);
    return all.filter(s => s.user_id === userId).sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  },

  async createChatSession(userId: string, title: string, subject = 'General', mode: TutorResponseMode = 'step-by-step'): Promise<ChatSession> {
    const newSession: ChatSession = {
      id: 'chat_' + Date.now(),
      user_id: userId,
      title,
      subject,
      mode,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('chat_sessions').insert(newSession).select().single();
      if (data) return data;
    }
    const all = getLocalItem<ChatSession[]>('chat_sessions', []);
    all.unshift(newSession);
    setLocalItem('chat_sessions', all);
    return newSession;
  },

  async updateChatSessionTitle(sessionId: string, title: string): Promise<void> {
    const all = getLocalItem<ChatSession[]>('chat_sessions', []);
    const s = all.find(x => x.id === sessionId);
    if (s) {
      s.title = title;
      s.updated_at = new Date().toISOString();
      setLocalItem('chat_sessions', all);
    }
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('chat_sessions').update({ title, updated_at: new Date().toISOString() }).eq('id', sessionId);
    }
  },

  async deleteChatSession(sessionId: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('chat_sessions').delete().eq('id', sessionId);
    }
    const all = getLocalItem<ChatSession[]>('chat_sessions', []);
    setLocalItem('chat_sessions', all.filter(s => s.id !== sessionId));
    const msgs = getLocalItem<ChatMessage[]>('chat_messages', []);
    setLocalItem('chat_messages', msgs.filter(m => m.session_id !== sessionId));
  },

  async getChatMessages(sessionId: string): Promise<ChatMessage[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('chat_messages').select('*').eq('session_id', sessionId).order('created_at', { ascending: true });
      if (data) return data;
    }
    const all = getLocalItem<ChatMessage[]>('chat_messages', []);
    return all.filter(m => m.session_id === sessionId);
  },

  async addChatMessage(sessionId: string, userId: string, role: 'user' | 'assistant', content: string, language: any = 'en'): Promise<ChatMessage> {
    const newMsg: ChatMessage = {
      id: 'msg_' + Date.now() + Math.random().toString(36).substring(2, 6),
      session_id: sessionId,
      user_id: userId,
      role,
      content,
      language,
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('chat_messages').insert(newMsg);
      await supabase.from('chat_sessions').update({ updated_at: new Date().toISOString() }).eq('id', sessionId);
    }
    const all = getLocalItem<ChatMessage[]>('chat_messages', []);
    all.push(newMsg);
    setLocalItem('chat_messages', all);
    return newMsg;
  },

  // 4. SMART DOCUMENTS
  async getDocuments(userId: string): Promise<SmartDocument[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('documents').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<SmartDocument[]>('documents', []);
    return all.filter(d => d.user_id === userId);
  },

  async saveDocument(doc: Omit<SmartDocument, 'id' | 'created_at'>): Promise<SmartDocument> {
    const newDoc: SmartDocument = {
      ...doc,
      id: 'doc_' + Date.now(),
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('documents').insert(newDoc).select().single();
      if (data) return data;
    }
    const all = getLocalItem<SmartDocument[]>('documents', []);
    all.unshift(newDoc);
    setLocalItem('documents', all);
    return newDoc;
  },

  async deleteDocument(id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('documents').delete().eq('id', id);
    }
    const all = getLocalItem<SmartDocument[]>('documents', []);
    setLocalItem('documents', all.filter(d => d.id !== id));
  },

  // 5. NOTES
  async getNotes(userId: string): Promise<Note[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('notes').select('*').eq('user_id', userId).order('updated_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<Note[]>('notes', []);
    return all.filter(n => n.user_id === userId).sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  },

  async saveNote(note: Partial<Note> & { user_id: string; title: string }): Promise<Note> {
    const now = new Date().toISOString();
    const isNew = !note.id;
    const toSave: Note = {
      id: note.id || 'note_' + Date.now(),
      user_id: note.user_id,
      title: note.title,
      subject: note.subject || 'General',
      content: note.content || '',
      tags: note.tags || ['Study'],
      is_bookmarked: note.is_bookmarked || false,
      is_pinned: note.is_pinned || false,
      created_at: note.created_at || now,
      updated_at: now
    };
    const supabase = getSupabase();
    if (supabase) {
      if (isNew) {
        const { data } = await supabase.from('notes').insert(toSave).select().single();
        if (data) return data;
      } else {
        const { data } = await supabase.from('notes').update(toSave).eq('id', toSave.id).select().single();
        if (data) return data;
      }
    }
    const all = getLocalItem<Note[]>('notes', []);
    const idx = all.findIndex(n => n.id === toSave.id);
    if (idx >= 0) all[idx] = toSave;
    else all.unshift(toSave);
    setLocalItem('notes', all);
    return toSave;
  },

  async toggleBookmarkNote(id: string): Promise<void> {
    const all = getLocalItem<Note[]>('notes', []);
    const n = all.find(x => x.id === id);
    if (n) {
      n.is_bookmarked = !n.is_bookmarked;
      n.updated_at = new Date().toISOString();
      setLocalItem('notes', all);
    }
  },

  async togglePinNote(id: string): Promise<void> {
    const all = getLocalItem<Note[]>('notes', []);
    const n = all.find(x => x.id === id);
    if (n) {
      n.is_pinned = !n.is_pinned;
      n.updated_at = new Date().toISOString();
      setLocalItem('notes', all);
    }
  },

  async deleteNote(id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('notes').delete().eq('id', id);
    }
    const all = getLocalItem<Note[]>('notes', []);
    setLocalItem('notes', all.filter(n => n.id !== id));
  },

  // 6. QUIZZES & PRACTICE TESTS
  async getQuizzes(userId: string): Promise<Quiz[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('quizzes').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<Quiz[]>('quizzes', []);
    return all.filter(q => q.user_id === userId);
  },

  async saveQuiz(quiz: Omit<Quiz, 'id' | 'created_at'>): Promise<Quiz> {
    const newQuiz: Quiz = {
      ...quiz,
      id: 'quiz_' + Date.now(),
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('quizzes').insert(newQuiz).select().single();
      if (data) return data;
    }
    const all = getLocalItem<Quiz[]>('quizzes', []);
    all.unshift(newQuiz);
    setLocalItem('quizzes', all);
    return newQuiz;
  },

  async deleteQuiz(id: string): Promise<void> {
    const all = getLocalItem<Quiz[]>('quizzes', []);
    setLocalItem('quizzes', all.filter(q => q.id !== id));
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('quizzes').delete().eq('id', id);
    }
  },

  async getQuizAttempts(userId: string): Promise<QuizAttempt[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('quiz_attempts').select('*').eq('user_id', userId).order('completed_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<QuizAttempt[]>('quiz_attempts', []);
    return all.filter(a => a.user_id === userId);
  },

  async saveQuizAttempt(attempt: Omit<QuizAttempt, 'id' | 'completed_at'>): Promise<QuizAttempt> {
    const newAttempt: QuizAttempt = {
      ...attempt,
      id: 'att_' + Date.now(),
      completed_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('quiz_attempts').insert(newAttempt).select().single();
      if (data) return data;
    }
    const all = getLocalItem<QuizAttempt[]>('quiz_attempts', []);
    all.unshift(newAttempt);
    setLocalItem('quiz_attempts', all);
    return newAttempt;
  },

  // 7. FLASHCARD DECKS & CARDS
  async getFlashcardDecks(userId: string): Promise<FlashcardDeck[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('flashcard_decks').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<FlashcardDeck[]>('flashcard_decks', []);
    return all.filter(d => d.user_id === userId);
  },

  async saveFlashcardDeck(deck: Omit<FlashcardDeck, 'id' | 'created_at'>): Promise<FlashcardDeck> {
    const newDeck: FlashcardDeck = {
      ...deck,
      id: 'deck_' + Date.now(),
      card_count: 0,
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('flashcard_decks').insert(newDeck).select().single();
      if (data) return data;
    }
    const all = getLocalItem<FlashcardDeck[]>('flashcard_decks', []);
    all.unshift(newDeck);
    setLocalItem('flashcard_decks', all);
    return newDeck;
  },

  async deleteFlashcardDeck(id: string): Promise<void> {
    const all = getLocalItem<FlashcardDeck[]>('flashcard_decks', []);
    setLocalItem('flashcard_decks', all.filter(d => d.id !== id));
    const cards = getLocalItem<Flashcard[]>('flashcards', []);
    setLocalItem('flashcards', cards.filter(c => c.deck_id !== id));
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('flashcard_decks').delete().eq('id', id);
    }
  },

  async getFlashcards(deckId: string): Promise<Flashcard[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('flashcards').select('*').eq('deck_id', deckId).order('created_at', { ascending: true });
      if (data) return data;
    }
    const all = getLocalItem<Flashcard[]>('flashcards', []);
    return all.filter(c => c.deck_id === deckId);
  },

  async getAllUserFlashcards(userId: string): Promise<Flashcard[]> {
    const all = getLocalItem<Flashcard[]>('flashcards', []);
    return all.filter(c => c.user_id === userId);
  },

  async saveFlashcard(card: Omit<Flashcard, 'id' | 'created_at'>): Promise<Flashcard> {
    const newCard: Flashcard = {
      ...card,
      id: 'card_' + Date.now() + Math.random().toString(36).substring(2, 5),
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('flashcards').insert(newCard).select().single();
      if (data) return data;
    }
    const all = getLocalItem<Flashcard[]>('flashcards', []);
    all.push(newCard);
    setLocalItem('flashcards', all);

    // Update deck card count
    const decks = getLocalItem<FlashcardDeck[]>('flashcard_decks', []);
    const d = decks.find(x => x.id === card.deck_id);
    if (d) {
      d.card_count = (d.card_count || 0) + 1;
      setLocalItem('flashcard_decks', decks);
    }
    return newCard;
  },

  async updateFlashcardSRS(id: string, srsUpdates: Partial<Flashcard>): Promise<void> {
    const all = getLocalItem<Flashcard[]>('flashcards', []);
    const c = all.find(x => x.id === id);
    if (c) {
      Object.assign(c, srsUpdates);
      setLocalItem('flashcards', all);
    }
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('flashcards').update(srsUpdates).eq('id', id);
    }
  },

  async deleteFlashcard(id: string): Promise<void> {
    const all = getLocalItem<Flashcard[]>('flashcards', []);
    const card = all.find(c => c.id === id);
    setLocalItem('flashcards', all.filter(c => c.id !== id));
    if (card) {
      const decks = getLocalItem<FlashcardDeck[]>('flashcard_decks', []);
      const d = decks.find(x => x.id === card.deck_id);
      if (d && (d.card_count || 0) > 0) {
        d.card_count = d.card_count! - 1;
        setLocalItem('flashcard_decks', decks);
      }
    }
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('flashcards').delete().eq('id', id);
    }
  },

  // 8. TASKS & STUDY PLANNER
  async getTasks(userId: string): Promise<Task[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<Task[]>('tasks', []);
    return all.filter(t => t.user_id === userId);
  },

  async saveTask(task: Omit<Task, 'id' | 'created_at'>): Promise<Task> {
    const newTask: Task = {
      ...task,
      id: 'task_' + Date.now() + Math.random().toString(36).substring(2, 5),
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('tasks').insert(newTask).select().single();
      if (data) return data;
    }
    const all = getLocalItem<Task[]>('tasks', []);
    all.unshift(newTask);
    setLocalItem('tasks', all);
    return newTask;
  },

  async toggleTaskCompleted(id: string, completed: boolean): Promise<void> {
    const all = getLocalItem<Task[]>('tasks', []);
    const t = all.find(x => x.id === id);
    if (t) {
      t.completed = completed;
      setLocalItem('tasks', all);
    }
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('tasks').update({ completed }).eq('id', id);
    }
  },

  async deleteTask(id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('tasks').delete().eq('id', id);
    }
    const all = getLocalItem<Task[]>('tasks', []);
    setLocalItem('tasks', all.filter(t => t.id !== id));
  },

  // 9. STUDY SESSIONS & FOCUS LOGS
  async getStudySessions(userId: string): Promise<StudySession[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('study_sessions').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (data) return data;
    }
    const all = getLocalItem<StudySession[]>('study_sessions', []);
    return all.filter(s => s.user_id === userId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async logStudySession(userId: string, durationMinutes: number, subject: string, mode: 'pomodoro' | 'custom' | 'flashcards' | 'practice_test' | 'revision' = 'pomodoro', notes?: string): Promise<StudySession> {
    const newSession: StudySession = {
      id: 'sess_' + Date.now(),
      user_id: userId,
      duration_minutes: durationMinutes,
      subject,
      mode,
      notes,
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('study_sessions').insert(newSession).select().single();
      if (data) return data;
    }
    const all = getLocalItem<StudySession[]>('study_sessions', []);
    all.unshift(newSession);
    setLocalItem('study_sessions', all);
    return newSession;
  },

  // 10. EXAMS & PREPARATION
  async getExams(userId: string): Promise<Exam[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('exams').select('*').eq('user_id', userId).order('exam_date', { ascending: true });
      if (data) return data;
    }
    const all = getLocalItem<Exam[]>('exams', []);
    return all.filter(e => e.user_id === userId).sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime());
  },

  async saveExam(exam: Omit<Exam, 'id' | 'created_at'>): Promise<Exam> {
    const newExam: Exam = {
      ...exam,
      id: 'exam_' + Date.now(),
      preparation_progress: exam.preparation_progress || 45,
      important_topics: exam.important_topics || ['Core Theorems', 'Numerical Problems', 'Previous Year Questions'],
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('exams').insert(newExam).select().single();
      if (data) return data;
    }
    const all = getLocalItem<Exam[]>('exams', []);
    all.push(newExam);
    setLocalItem('exams', all);
    return newExam;
  },

  async updateExam(id: string, updates: Partial<Exam>): Promise<void> {
    const all = getLocalItem<Exam[]>('exams', []);
    const idx = all.findIndex(e => e.id === id);
    if (idx !== -1) {
      all[idx] = { ...all[idx], ...updates };
      setLocalItem('exams', all);
    }
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('exams').update(updates).eq('id', id);
    }
  },

  async deleteExam(id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('exams').delete().eq('id', id);
    }
    const all = getLocalItem<Exam[]>('exams', []);
    setLocalItem('exams', all.filter(e => e.id !== id));
  },

  // 11. TIMETABLE
  async getTimetable(userId: string): Promise<TimetableSlot[]> {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('timetable_slots').select('*').eq('user_id', userId).order('created_at', { ascending: true });
      if (data) return data;
    }
    const all = getLocalItem<TimetableSlot[]>('timetable_slots', []);
    return all.filter(t => t.user_id === userId);
  },

  async saveTimetableSlot(slot: Omit<TimetableSlot, 'id' | 'created_at'>): Promise<TimetableSlot> {
    const newSlot: TimetableSlot = {
      ...slot,
      id: 'slot_' + Date.now(),
      created_at: new Date().toISOString()
    };
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('timetable_slots').insert(newSlot).select().single();
      if (data) return data;
    }
    const all = getLocalItem<TimetableSlot[]>('timetable_slots', []);
    all.push(newSlot);
    setLocalItem('timetable_slots', all);
    return newSlot;
  },

  async deleteTimetableSlot(id: string): Promise<void> {
    const all = getLocalItem<TimetableSlot[]>('timetable_slots', []);
    setLocalItem('timetable_slots', all.filter(s => s.id !== id));
  },

  // 12. DATA MANAGEMENT (RESET & EXPORT)
  async resetUserData(userId: string): Promise<void> {
    const keys = ['profiles', 'subjects', 'chat_sessions', 'chat_messages', 'documents', 'notes', 'quizzes', 'quiz_attempts', 'flashcard_decks', 'flashcards', 'tasks', 'study_sessions', 'exams', 'timetable_slots'];
    for (const key of keys) {
      if (key === 'profiles') {
        const profiles = getLocalItem<Record<string, any>>('profiles', {});
        delete profiles[userId];
        setLocalItem('profiles', profiles);
      } else {
        const list = getLocalItem<any[]>(key, []);
        setLocalItem(key, list.filter(item => item.user_id !== userId));
      }
    }
  }
};
