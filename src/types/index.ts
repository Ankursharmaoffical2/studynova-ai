export type EducationLevel = 'High School' | 'Undergraduate' | 'Postgraduate' | 'Competitive';
export type Language = 'en' | 'hi' | 'hinglish';

export type TutorResponseMode = 
  | 'simple'
  | 'hinglish'
  | 'english'
  | 'short'
  | 'detailed'
  | 'exam'
  | 'step-by-step'
  | 'examples'
  | 'code'
  | 'interview';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  education_level: EducationLevel;
  course: string;
  preferred_language: Language;
  daily_goal_hours: number;
  level: number;
  xp: number;
  streak_days: number;
  last_active_date: string;
  onboarded: boolean;
  created_at: string;
}

export interface SubjectTopic {
  id: string;
  name: string;
  completed: boolean;
}

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  code?: string;
  description?: string;
  color?: string;
  icon?: string;
  topics?: SubjectTopic[];
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  mode: TutorResponseMode;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  created_at: string;
}

export interface SmartDocument {
  id: string;
  user_id: string;
  name: string;
  file_type: string;
  file_size?: string;
  storage_path?: string;
  extracted_text: string;
  summary?: string;
  key_points?: string[];
  key_formulas?: { label: string; math: string }[];
  chapter_notes?: { num: number; title: string; content: string }[];
  created_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  content: string;
  tags: string[];
  is_bookmarked: boolean;
  is_pinned?: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
  topic?: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  document_id?: string;
  difficulty: string;
  duration_minutes: number;
  questions: QuizQuestion[];
  created_at: string;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  quiz_id: string;
  quiz_title?: string;
  score: number;
  total_questions: number;
  percentage: number;
  user_answers: Record<string, number>;
  weak_topics: string[];
  completed_at: string;
}

export interface FlashcardDeck {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  color?: string;
  card_count?: number;
  created_at: string;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  user_id: string;
  question: string;
  answer: string;
  hint?: string;
  interval: number; // days
  ease_factor: number;
  repetitions: number;
  next_review_date: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  subject: string;
  priority: 'low' | 'medium' | 'high';
  due_date?: string;
  estimated_minutes?: number;
  completed: boolean;
  xp_reward: number;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject: string;
  duration_minutes: number;
  mode: 'pomodoro' | 'custom' | 'flashcards' | 'practice_test' | 'revision';
  notes?: string;
  created_at: string;
}

export interface Exam {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  code?: string;
  exam_date: string;
  exam_time?: string;
  syllabus?: string;
  target_score: string;
  important_topics?: string[];
  preparation_progress?: number;
  created_at: string;
}

export interface TimetableSlot {
  id: string;
  user_id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  time: string;
  subject: string;
  room?: string;
  created_at: string;
}

export interface EnglishWord {
  word: string;
  phonetic: string;
  part_of_speech: string;
  meaning: string;
  hindi_meaning: string;
  example: string;
}

export type ActiveView = 
  | 'dashboard'
  | 'tutor'
  | 'subjects'
  | 'tools'
  | 'planner'
  | 'notes'
  | 'flashcards'
  | 'practice-tests'
  | 'exam-prep'
  | 'analytics'
  | 'english-gym'
  | 'focus-timer'
  | 'study-history'
  | 'settings';
