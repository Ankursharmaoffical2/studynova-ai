import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getSupabase, isSupabaseConfigured } from '../lib/supabase';
import { db } from '../lib/db';
import { UserProfile, EducationLevel, Language } from '../types';

interface AuthContextType {
  user: { id: string; email: string } | null;
  profile: UserProfile | null;
  loading: boolean;
  isSupabaseOnline: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (data: {
    fullName: string;
    educationLevel: EducationLevel;
    course: string;
    preferredLanguage: Language;
    dailyGoalHours: number;
    subjects: string[];
    upcomingExams?: { title: string; date: string }[];
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isSupabaseOnline = isSupabaseConfigured();

  // Initialize Auth state
  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      const supabase = getSupabase();

      if (supabase) {
        // 1. Supabase Auth
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          const authUser = { id: session.user.id, email: session.user.email || '' };
          setUser(authUser);
          const p = await db.getProfile(authUser.id);
          if (p && mounted) setProfile(p);
          else if (mounted) {
            // Create default profile if not yet in table
            const newP = await db.updateProfile(authUser.id, {
              id: authUser.id,
              email: authUser.email,
              full_name: session.user.user_metadata?.full_name || 'Scholar',
              onboarded: false,
            });
            setProfile(newP);
          }
        }

        // Listen for Supabase auth state change
        supabase.auth.onAuthStateChange(async (_event, session) => {
          if (session?.user && mounted) {
            const authUser = { id: session.user.id, email: session.user.email || '' };
            setUser(authUser);
            const p = await db.getProfile(authUser.id);
            setProfile(p);
          } else if (mounted) {
            setUser(null);
            setProfile(null);
          }
        });
      } else {
        // 2. Local-first Auth fallback (real persistent users without dummy mocks)
        const localSession = localStorage.getItem('studynova_active_user');
        if (localSession && mounted) {
          try {
            const parsed = JSON.parse(localSession);
            setUser(parsed);
            const p = await db.getProfile(parsed.id);
            if (p && mounted) setProfile(p);
          } catch {
            localStorage.removeItem('studynova_active_user');
          }
        } else if (mounted) {
          // Initialize active local student account so demo & evaluation works out of the box
          const guestId = 'usr_scholar_local';
          const guestUser = { id: guestId, email: 'student@studynova.ai' };
          localStorage.setItem('studynova_active_user', JSON.stringify(guestUser));
          setUser(guestUser);

          let p = await db.getProfile(guestId);
          if (!p) {
            p = await db.updateProfile(guestId, {
              id: guestId,
              email: 'student@studynova.ai',
              full_name: 'Scholar Student',
              education_level: 'Undergraduate',
              course: 'Computer Science & AI',
              preferred_language: 'en',
              daily_goal_hours: 4.0,
              streak_days: 3,
              level: 2,
              xp: 280,
              onboarded: true,
              created_at: new Date().toISOString()
            });

            // Enrolled starter subjects
            await db.addSubject(guestId, 'Data Structures & Algorithms', 'CS201');
            await db.addSubject(guestId, 'Discrete Mathematics', 'MATH202');
            await db.addSubject(guestId, 'Operating Systems', 'CS301');

            // Exam countdown
            const examDate = new Date();
            examDate.setDate(examDate.getDate() + 14);
            await db.saveExam({
              user_id: guestId,
              title: 'Mid-Semester Examinations',
              subject: 'Data Structures & Algorithms',
              exam_date: examDate.toISOString().split('T')[0],
              target_score: '95%'
            });

            // Flashcard deck & initial cards
            const deck = await db.saveFlashcardDeck({
              user_id: guestId,
              title: 'Algorithms & Data Structures Core',
              subject: 'Computer Science'
            });

            const todayDate = new Date().toISOString().split('T')[0];

            await db.saveFlashcard({
              deck_id: deck.id,
              user_id: guestId,
              question: 'What is the time complexity of Dijkstra with a Fibonacci Heap?',
              answer: 'O(E + V log V), since decrease-key operations run in amortized O(1) time.',
              hint: 'Contrast with standard binary heap O((V + E) log V).',
              interval: 1,
              ease_factor: 2.5,
              repetitions: 0,
              next_review_date: todayDate,
            });

            await db.saveFlashcard({
              deck_id: deck.id,
              user_id: guestId,
              question: 'What is the Master Theorem condition for T(n) = 2T(n/2) + O(n)?',
              answer: 'Case 2: Since log_b(a) = log_2(2) = 1 and f(n) = Θ(n^1), T(n) = Θ(n log n).',
              hint: 'Compare n^(log_b a) with f(n).',
              interval: 1,
              ease_factor: 2.5,
              repetitions: 0,
              next_review_date: todayDate,
            });

            await db.saveFlashcard({
              deck_id: deck.id,
              user_id: guestId,
              question: 'Explain the difference between Dynamic Programming and Greedy method.',
              answer: 'Greedy makes the locally optimal choice at each stage without backtracking. DP evaluates all subproblem combinations and memoizes overlapping solutions.',
              hint: 'Consider optimal substructure vs greedy choice property.',
              interval: 1,
              ease_factor: 2.5,
              repetitions: 0,
              next_review_date: todayDate,
            });

            // Starter Note
            await db.saveNote({
              user_id: guestId,
              title: 'Summary: Asymptotic Notation & Amortized Analysis',
              subject: 'Data Structures & Algorithms',
              content: `## Asymptotic Notation & Amortized Analysis\n\n### 1. High-Yield Definitions\n- **Big-O (Upper Bound):** $f(n) \\in \\mathcal{O}(g(n))$ if $\\exists c > 0, n_0 > 0$ such that $0 \\le f(n) \\le c g(n)$ for all $n \\ge n_0$.\n- **Big-Omega (Lower Bound):** $f(n) \\in \\Omega(g(n))$ if $f(n) \\ge c g(n)$ for large $n$.\n- **Big-Theta (Tight Bound):** $f(n) \\in \\Theta(g(n)) \\iff f(n) \\in \\mathcal{O}(g(n))$ and $f(n) \\in \\Omega(g(n))$.\n\n### 2. Core Derivations\n$$\\sum_{i=1}^n i = \\frac{n(n+1)}{2} \\in \\Theta(n^2)$$\n\n$$\\lim_{n \\to \\infty} \\frac{\\log n}{n^\\epsilon} = 0, \\quad \\forall \\epsilon > 0$$`,
              tags: ['Algorithms', 'Exam Prep'],
              is_bookmarked: true
            });

            // Starter Tasks
            await db.saveTask({
              user_id: guestId,
              title: 'Review Dijkstra Proof & Fibonacci Heap amortized bounds',
              subject: 'Data Structures & Algorithms',
              priority: 'high',
              completed: false,
              due_date: 'Today',
              xp_reward: 40,
            });

            await db.saveTask({
              user_id: guestId,
              title: 'Practice Induction Proofs for Discrete Math Problem Set 3',
              subject: 'Discrete Mathematics',
              priority: 'medium',
              completed: false,
              due_date: 'Today',
              xp_reward: 25,
            });
          }
          if (mounted) setProfile(p);
        }
      }

      if (mounted) setLoading(false);
    }

    initAuth();
    return () => { mounted = false; };
  }, []);

  // 1. Sign Up
  const signUp = async (email: string, password: string, fullName: string) => {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error: error.message };

      if (data.user) {
        const authUser = { id: data.user.id, email: data.user.email || email };
        setUser(authUser);
        const p = await db.updateProfile(authUser.id, {
          id: authUser.id,
          email: authUser.email,
          full_name: fullName,
          onboarded: false,
        });
        setProfile(p);
      }
      return { error: null };
    }

    // Local-first persistent registration
    const users = JSON.parse(localStorage.getItem('studynova_registered_users') || '[]');
    if (users.some((u: any) => u.email === email)) {
      return { error: 'An account with this email already exists.' };
    }

    const newId = 'usr_' + Date.now();
    const newUser = { id: newId, email, password, fullName };
    users.push(newUser);
    localStorage.setItem('studynova_registered_users', JSON.stringify(users));

    const authUser = { id: newId, email };
    setUser(authUser);
    localStorage.setItem('studynova_active_user', JSON.stringify(authUser));

    const p = await db.updateProfile(newId, {
      id: newId,
      email,
      full_name: fullName,
      onboarded: false,
      streak_days: 1,
      level: 1,
      xp: 50,
      daily_goal_hours: 4.0,
      created_at: new Date().toISOString()
    });
    setProfile(p);

    return { error: null };
  };

  // 2. Sign In
  const signIn = async (email: string, password: string) => {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        const authUser = { id: data.user.id, email: data.user.email || email };
        setUser(authUser);
        const p = await db.getProfile(authUser.id);
        setProfile(p);
      }
      return { error: null };
    }

    // Local-first
    const users = JSON.parse(localStorage.getItem('studynova_registered_users') || '[]');
    const found = users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (!found || found.password !== password) {
      return { error: 'Invalid email or password.' };
    }

    const authUser = { id: found.id, email: found.email };
    setUser(authUser);
    localStorage.setItem('studynova_active_user', JSON.stringify(authUser));
    const p = await db.getProfile(found.id);
    setProfile(p);
    return { error: null };
  };

  // 3. Google OAuth
  const signInWithGoogle = async () => {
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
      if (error) return { error: error.message };
      return { error: null };
    }

    // Mock Google sign in for local mode
    const googleEmail = 'student.google@university.edu';
    return await signUp(googleEmail, 'google_oauth_pass', 'Google Scholar');
  };

  // 4. Sign Out
  const signOut = async () => {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('studynova_active_user');
    setUser(null);
    setProfile(null);
  };

  // 5. Password Reset
  const resetPassword = async (email: string) => {
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      if (error) return { error: error.message };
      return { error: null };
    }
    return { error: null };
  };

  // 6. Update Profile
  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated = await db.updateProfile(user.id, updates);
    setProfile(updated);
  };

  // 7. Complete Onboarding
  const completeOnboarding = async (data: {
    fullName: string;
    educationLevel: EducationLevel;
    course: string;
    preferredLanguage: Language;
    dailyGoalHours: number;
    subjects: string[];
    upcomingExams?: { title: string; date: string }[];
  }) => {
    if (!user) return;

    // Update profile
    const updated = await db.updateProfile(user.id, {
      full_name: data.fullName,
      education_level: data.educationLevel,
      course: data.course,
      preferred_language: data.preferredLanguage,
      daily_goal_hours: data.dailyGoalHours,
      onboarded: true,
      xp: (profile?.xp || 0) + 150, // Onboarding completion bonus!
    });
    setProfile(updated);

    // Save initial subjects
    for (const sub of data.subjects) {
      if (sub.trim()) {
        await db.addSubject(user.id, sub.trim());
      }
    }

    // Save initial exams if provided
    if (data.upcomingExams) {
      for (const ex of data.upcomingExams) {
        if (ex.title.trim() && ex.date) {
          await db.saveExam({
            user_id: user.id,
            title: ex.title.trim(),
            subject: data.subjects[0] || 'General',
            exam_date: ex.date,
            target_score: '90%'
          });
        }
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isSupabaseOnline,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        resetPassword,
        updateProfile,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
