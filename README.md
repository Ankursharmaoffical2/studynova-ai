<<<<<<< HEAD
# 🌟 StudyNova AI — Full-Stack AI Study Assistant SaaS Platform

> **StudyNova AI** is an enterprise-grade, production-ready AI Study Assistant platform built with **React**, **TypeScript**, **Tailwind CSS**, **Supabase Authentication**, **Supabase Database (PostgreSQL with RLS)**, and a **Secure Server-side AI API**.

---

## 🚀 Key Production Upgrades

### 1. 🔐 Real User Authentication & Separation
- **Full Auth Flow**: Sign Up, Sign In, Sign Out, Forgot Password, and Google OAuth.
- **Row Level Security (RLS)**: Every student has an isolated private workspace. Notes, uploaded documents, chat conversations, flashcards, quizzes, and tasks belong strictly to their `auth.uid()`.
- **Local-First & Cloud Ready**: Operates immediately out-of-the-box with persistent browser storage and switches to Supabase cloud storage the moment credentials are configured in the settings modal or `.env`.

### 2. 🎯 Personalized Multi-Step Onboarding
- When a new student registers, an interactive 3-step setup modal personalizes their learning track:
  1. **Academic Track**: Name, Education level (*High School*, *Undergraduate*, *Postgraduate*, *Competitive*), Course / Major.
  2. **Enrolled Subjects**: Interactive chip selector for current semester courses.
  3. **Learning Preferences**: Preferred AI language (*English*, *Hindi हिंदी*, *Hinglish*), daily study goal hours slider, and upcoming exam countdown date.
- Completing setup awards **+150 XP** and personalizes the entire dashboard.

### 3. 🤖 Real AI Study Tutor (Bilingual & Multi-Persona)
- **Persistent Chat Sessions**: Create new chat, switch past sessions from sidebar history, rename or delete conversations.
- **Pedagogical Personas**:
  - *Step-by-Step Solver*: Detailed numbered derivations with rendered LaTeX formulas.
  - *ELI5 (Explain Like I'm 5)*: Intuitive analogies and real-world examples.
  - *Socratic Guide*: Probes understanding with guided questioning.
  - *Exam Prep Master*: Exam scoring hacks, common traps, and time-saving shortcuts.
- **Live KaTeX Rendering**: Formats display and inline mathematical formulas ($$...$$ and $...$).
- **Multi-Lingual**: English, Hindi (हिंदी), and natural conversational Hinglish.
- **Speech Synthesis (TTS) & Speech-to-Text (STT)**: Web Speech API voice microphone input and audio read-aloud buttons.
- **Regenerate & Clipboard Copy**: One-click regeneration and instant response copy.

### 4. 📄 Smart Document Learning (PDF / DOCX / Text)
- **Real Text Extraction**: Uses `pdfjs-dist` to parse actual text from uploaded lecture slides, research papers, and documents.
- **Document Chat**: Ask questions grounded directly in the uploaded document's extracted text.
- **AI Summary & Key Takeaways**: Auto-generate executive summaries, key principles, and chapter notes.
- **Convert to Note**: Turn any document breakdown into an editable Smart Note with one click.

### 5. 📝 AI Quiz Generator & Mock Exam Engine
- **Generative Tests**: Generate MCQs, diagnostic tests, and timed mock exams from subjects or uploaded documents.
- **Interactive Exam Taker**:
  - Live countdown clock with warning colors.
  - Question navigation palette (answered, flagged, current).
  - Flag for review.
- **Scoring & Performance Tracking**: Grades answers, awards XP (+25 XP per correct choice), identifies weak topics, and provides question-by-question review with pedagogical rationales.

### 6. ⏱️ Personal Study Planner & Pomodoro
- **Pomodoro Focus Station**: 25m Focus / 5m Break / 15m Long Break with circular SVG progress ring and Tibetan singing bowl bell chime.
- **Procedural Ambient Sound Synthesizer**: 100% self-contained Web Audio API generators (Rain, 10Hz Binaural Alpha Brainwaves, Lo-Fi Mellow Chords, White Noise) with volume slider.
- **Real Study Logging**: Completed focus sessions automatically log to the `study_sessions` database table, calculating actual daily study hours!
- **Tasks Manager**: CRUD tasks with priority tags (low/medium/high), toggle complete for XP rewards, filter by all/pending/completed.
- **Weekly Lecture Timetable**: Schedule lecture blocks and lab times.

### 7. 📝 Smart Notes Hub
- **Rich Editor**: Create, edit, organize, and delete study notes.
- **Auto-Save & Cloud Sync**: Automatically persists changes.
- **AI Generate Notes**: Type any topic and have AI draft structured notes with LaTeX equations directly into the editor.
- **Search & Filter**: Search notes by title, content, or subject tag; bookmark favorites.

### 8. 🃏 3D Flashcards & Spaced Repetition (SRS)
- **3D Card Flip**: Smooth CSS 3D perspective flip on click or `Spacebar`.
- **Anki SM-2 Spaced Repetition**: 4 recall ratings (*Again <10m*, *Hard 1d*, *Good 3d*, *Easy 7d*) that update intervals and next review dates in the database.
- **AI Deck Generator**: Generate 3-5 flashcards for any concept.

### 9. 📊 Performance Analytics
- **Real Metrics**: Calculated dynamically from actual completed study sessions, quiz attempts, and tasks.
- **Visual Charts**:
  - Weekly Study Hours vs. Daily Target (area chart).
  - Subject Mastery Radar chart.
  - Quiz Score Progression bar chart.
  - Task completion ratio doughnut chart.
- **Weak Topics**: Dynamically aggregates missed topics from actual quiz attempts with targeted AI revision advice.
- **Meaningful Empty States**: Shows helpful guidance for new accounts.

### 10. 🛠️ Academic AI Tools Hub
1. **Homework Helper**: Complete mathematical and theoretical proofs with boundary conditions.
2. **Code Explainer**: Big-O runtime, memory complexity, bug audit, and clean refactoring.
3. **Symbolic Math Solver**: Step-by-step calculus limits, integrals, and matrix transformations.
4. **Essay & Thesis Assistant**: Thesis statements, structured outlines, and APA citations.
5. **Interactive Mind Map Generator**: Full HTML5 Canvas radial/tree concept graph with drag-to-pan, scroll zoom, node inspection, and PNG export!
6. **Grammar & Tone Auditor**: Academic formality and vocabulary enhancement.
7. **Document Summarizer**: Executive bullet points and key takeaways.

---

## ⚙️ Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, KaTeX, Chart.js, React-Chartjs-2, Canvas-Confetti, PDF.js (`pdfjs-dist`).
- **Backend & AI API**: Node.js, Express, Google Gemini API (secure server-side integration), Dotenv, CORS.
- **Database & Storage**: Supabase Auth, Supabase PostgreSQL with Row Level Security, Local-First fallback engine.

---

## 🏃 Running the Application

### Option 1: 1-Click Launch (Recommended)
Double-click [`run.bat`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/studynova-ai/run.bat) in the project directory. It starts the AI server on port 3001 and launches the Vite React frontend on `http://localhost:3000`.

### Option 2: PowerShell / Terminal
```powershell
# In C:\Users\ASUS\.gemini\antigravity\scratch\studynova-ai
.\run.bat
```
Or manually:
```powershell
# Terminal 1 - AI Server
node server/index.js

# Terminal 2 - Frontend
pnpm run dev
```
Navigate to: **`http://localhost:3000`**

---

## 🗄️ Setting Up Supabase (Optional for Cloud Sync)

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** and paste the contents of [`supabase-schema.sql`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/studynova-ai/supabase-schema.sql).
3. Copy your **Project URL** and **Anon Key** from Project Settings -> API.
4. Click the **Storage Engine** badge in the top navigation bar of StudyNova AI and paste your keys!
=======
"# studynova-ai" 
>>>>>>> 74f9e2ed8263797f70bf7881d25dd76fd3ce6378
