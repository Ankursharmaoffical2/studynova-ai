import React, { useState } from 'react';
import { Sparkles, Mail, Lock, User, ArrowRight, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'login',
}) => {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
        else {
          showToast('Welcome back! Successfully signed in.', 'success');
          onClose();
        }
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        const res = await signUp(email, password, fullName);
        if (res.error) setError(res.error);
        else {
          showToast('Account created! Welcome to StudyNova AI.', 'success');
          onClose();
        }
      } else if (mode === 'forgot') {
        const res = await resetPassword(email);
        if (res.error) setError(res.error);
        else {
          showToast('Password reset link sent to your email!', 'info');
          setMode('login');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    const res = await signInWithGoogle();
    if (res.error) setError(res.error);
    else {
      showToast('Signed in with Google!', 'success');
      onClose();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0E17]/55 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 relative animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-1.5 rounded-xl bg-white/80 dark:bg-[#161E31] text-[#64748B] dark:text-[#8D98B2] hover:text-[#111827] dark:hover:text-white transition"
          aria-label="Close sign in dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Visual Studio Panel */}
        <div className="hidden md:flex md:col-span-5 flex-col justify-between p-7 bg-gradient-to-br from-[#F4F1FF] via-[#EDE9FE] to-[#E6F2FF] dark:from-[#1D1B3B] dark:via-[#191C36] dark:to-[#13203A] border-r border-[#E4E7F0] dark:border-[#1F2940]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7C5CFC] to-[#8B7CF6] flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-base font-extrabold text-[#111827] dark:text-white tracking-tight">
              StudyNova <span className="text-[#7C5CFC]">AI</span>
            </span>
          </div>

          <div className="space-y-4 my-4">
            <img
              src="/images/hero-study.jpg"
              alt="StudyNova AI workspace"
              className="w-full aspect-[16/10] object-cover rounded-2xl shadow-lg border border-white/80 dark:border-[#1F2940] animate-float-slow"
            />
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#111827] dark:text-white leading-snug">
                Your personal AI tutor, <span className="nova-gradient-text">built for daily study.</span>
              </h3>
              <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2] leading-relaxed">
                Starts completely clean — add your own subjects, notes, PDFs, and real LLM provider.
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-[11px] font-medium text-[#111827] dark:text-[#E5E8F5]">
            {[
              'Real-time streaming AI Tutor (EN / HI / Hinglish)',
              'PDF notes, quizzes & 3D spaced repetition',
              'Cloud sync or 100% private local storage',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5 pr-6">
            <div className="md:hidden w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7C5CFC] to-[#8B7CF6] flex items-center justify-center text-white mb-2 shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-[#111827] dark:text-[#F3F5FA]">
              {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Reset password'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#8D98B2]">
              {mode === 'login'
                ? 'Sign in to continue your saved subjects, chats, and progress.'
                : mode === 'register'
                ? 'Set up your personal workspace in under 30 seconds.'
                : 'Enter your email address to receive a password recovery link.'}
            </p>
          </div>

          {/* Mode Tabs */}
          {mode !== 'forgot' && (
            <div className="flex bg-[#F7F8FB] dark:bg-[#161E31] p-1 rounded-xl border border-[#E4E7F0] dark:border-[#1F2940] text-xs">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); }}
                className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#101624] text-[#7C5CFC] shadow-sm'
                    : 'text-[#64748B] dark:text-[#8D98B2] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); }}
                className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#101624] text-[#7C5CFC] shadow-sm'
                    : 'text-[#64748B] dark:text-[#8D98B2] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Error Callout */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="nova-input w-full pl-10 pr-4 py-2.5 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="nova-input w-full pl-10 pr-4 py-2.5 text-xs"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA]">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(null); }}
                      className="text-[11px] font-semibold text-[#7C5CFC] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="nova-input w-full pl-10 pr-4 py-2.5 text-xs"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="nova-btn-primary w-full py-2.5 text-xs font-semibold gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Google OAuth */}
          {mode !== 'forgot' && (
            <div className="space-y-3">
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[#E4E7F0] dark:border-[#1F2940]" />
                <span className="flex-shrink mx-3 text-[11px] text-[#64748B]">or continue with</span>
                <div className="flex-grow border-t border-[#E4E7F0] dark:border-[#1F2940]" />
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#F7F8FB] dark:bg-[#161E31] border border-[#E4E7F0] dark:border-[#1F2940] hover:border-[#7C5CFC]/45 text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] transition flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="text-center">
              <button
                onClick={() => { setMode('login'); setError(null); }}
                className="text-xs text-[#7C5CFC] hover:underline font-semibold"
              >
                ← Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
