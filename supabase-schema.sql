-- ============================================================================
-- STUDYNOVA AI - Production Database Schema for Supabase (PostgreSQL with RLS)
-- ============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text not null default 'Scholar',
  avatar_url text,
  education_level text default 'Undergraduate', -- High School, Undergraduate, Postgraduate, Competitive
  course text default 'Computer Science & Engineering',
  preferred_language text default 'en', -- en, hi, hinglish
  daily_goal_hours numeric default 4.0,
  level int default 1,
  xp int default 0,
  streak_days int default 0,
  last_active_date date default current_date,
  onboarded boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 2. SUBJECTS
create table if not exists public.subjects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  code text,
  color text default 'from-purple-500 to-indigo-600',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.subjects enable row level security;

create policy "Users can manage their own subjects"
  on public.subjects for all
  using (auth.uid() = user_id);

-- 3. CHAT SESSIONS & MESSAGES
create table if not exists public.chat_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null default 'New Academic Chat',
  subject text default 'General',
  mode text default 'step-by-step', -- step-by-step, eli5, socratic, exam
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.chat_messages (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.chat_sessions(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  language text default 'en',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

create policy "Users manage own chat sessions" on public.chat_sessions for all using (auth.uid() = user_id);
create policy "Users manage own chat messages" on public.chat_messages for all using (auth.uid() = user_id);

-- 4. SMART DOCUMENTS
create table if not exists public.documents (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  file_type text not null default 'PDF',
  file_size text,
  storage_path text,
  extracted_text text,
  summary text,
  key_points jsonb default '[]'::jsonb,
  key_formulas jsonb default '[]'::jsonb,
  chapter_notes jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.documents enable row level security;
create policy "Users manage own documents" on public.documents for all using (auth.uid() = user_id);

-- 5. NOTES
create table if not exists public.notes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null default 'Untitled Note',
  subject text default 'General',
  content text default '',
  tags text[] default array[]::text[],
  is_bookmarked boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notes enable row level security;
create policy "Users manage own notes" on public.notes for all using (auth.uid() = user_id);

-- 6. QUIZZES & ATTEMPTS
create table if not exists public.quizzes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  subject text default 'General',
  document_id uuid references public.documents(id) on delete set null,
  difficulty text default 'Medium',
  duration_minutes int default 15,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.quiz_attempts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  quiz_id uuid references public.quizzes(id) on delete cascade not null,
  score int not null default 0,
  total_questions int not null default 0,
  percentage numeric not null default 0,
  user_answers jsonb default '{}'::jsonb,
  weak_topics jsonb default '[]'::jsonb,
  completed_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;

create policy "Users manage own quizzes" on public.quizzes for all using (auth.uid() = user_id);
create policy "Users manage own quiz attempts" on public.quiz_attempts for all using (auth.uid() = user_id);

-- 7. FLASHCARDS & DECKS (Spaced Repetition)
create table if not exists public.flashcard_decks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  subject text default 'General',
  color text default 'from-purple-600 to-indigo-700',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.flashcards (
  id uuid default uuid_generate_v4() primary key,
  deck_id uuid references public.flashcard_decks(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  question text not null,
  answer text not null,
  hint text,
  interval int default 1, -- in days
  ease_factor numeric default 2.5,
  repetitions int default 0,
  next_review_date date default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.flashcard_decks enable row level security;
alter table public.flashcards enable row level security;

create policy "Users manage own flashcard decks" on public.flashcard_decks for all using (auth.uid() = user_id);
create policy "Users manage own flashcards" on public.flashcards for all using (auth.uid() = user_id);

-- 8. TASKS & STUDY SESSIONS (Planner)
create table if not exists public.tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  subject text default 'General',
  priority text default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date text,
  completed boolean default false,
  xp_reward int default 30,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.study_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  subject text default 'General',
  duration_minutes int not null default 25,
  mode text default 'pomodoro',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.exams (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  subject text not null,
  code text,
  exam_date date not null,
  target_score text default '90%',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.timetable_slots (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  day text not null,
  time text not null,
  subject text not null,
  room text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.exams enable row level security;
alter table public.timetable_slots enable row level security;

create policy "Users manage own tasks" on public.tasks for all using (auth.uid() = user_id);
create policy "Users manage own study sessions" on public.study_sessions for all using (auth.uid() = user_id);
create policy "Users manage own exams" on public.exams for all using (auth.uid() = user_id);
create policy "Users manage own timetable" on public.timetable_slots for all using (auth.uid() = user_id);

-- Storage bucket for notes & documents
insert into storage.buckets (id, name, public) 
values ('study-documents', 'study-documents', true)
on conflict (id) do nothing;

create policy "Users can upload their own study documents"
on storage.objects for insert
with check (bucket_id = 'study-documents' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can view their own study documents"
on storage.objects for select
using (bucket_id = 'study-documents' and auth.uid()::text = (storage.foldername(name))[1]);
