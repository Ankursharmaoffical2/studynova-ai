import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Copy, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Sparkles, 
  Check, 
  MessageSquare,
  Search,
  BookOpen,
  Edit2,
  StopCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { aiService } from '../lib/ai';
import { soundEngine } from '../lib/audio';
import { ChatSession, ChatMessage, TutorResponseMode, Language, EducationLevel, Subject } from '../types';
import katex from 'katex';

interface TutorViewProps {
  initialPrompt?: string;
  clearInitialPrompt?: () => void;
}

export const TutorView: React.FC<TutorViewProps> = ({
  initialPrompt,
  clearInitialPrompt,
}) => {
  const { user, profile, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [activeModelLabel, setActiveModelLabel] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionTitleInput, setSessionTitleInput] = useState('');

  // Settings
  const [level, setLevel] = useState<EducationLevel>(profile?.education_level || 'Undergraduate');
  const [language, setLanguage] = useState<Language>(profile?.preferred_language || 'en');
  const [mode, setMode] = useState<TutorResponseMode>('step-by-step');
  const [selectedSubject, setSelectedSubject] = useState<string>('General');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  // Load chat sessions & subjects
  useEffect(() => {
    if (!user) return;
    async function loadInitial() {
      const [list, subList] = await Promise.all([
        db.getChatSessions(user!.id),
        db.getSubjects(user!.id),
      ]);
      setSessions(list);
      setSubjects(subList);
      if (list.length > 0) {
        setActiveSession(list[0]);
      } else {
        const created = await db.createChatSession(user!.id, 'Introduction & Core Concepts', 'General', 'step-by-step');
        setSessions([created]);
        setActiveSession(created);
      }
    }
    loadInitial();
  }, [user]);

  // Load messages whenever active session changes
  useEffect(() => {
    if (!activeSession) return;
    async function loadMsgs() {
      const msgs = await db.getChatMessages(activeSession!.id);
      setMessages(msgs);
    }
    loadMsgs();
  }, [activeSession]);

  // Handle external prompt passed from Dashboard or Floating Assistant
  useEffect(() => {
    if (initialPrompt && activeSession && user) {
      handleSend(initialPrompt);
      if (clearInitialPrompt) clearInitialPrompt();
    }
  }, [initialPrompt, activeSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, streamingContent]);

  const handleCreateNewChat = async () => {
    if (!user) {
      showToast('Please sign in to start a new chat session.', 'warning');
      return;
    }
    const newSession = await db.createChatSession(user.id, 'New Study Conversation', selectedSubject, mode);
    setSessions([newSession, ...sessions]);
    setActiveSession(newSession);
    setMessages([]);
    soundEngine.playClick();
    showToast('New conversation started.', 'info');
  };

  const handleRenameSession = async (sessionId: string) => {
    if (!sessionTitleInput.trim()) {
      setEditingSessionId(null);
      return;
    }
    await db.updateChatSessionTitle(sessionId, sessionTitleInput.trim());
    setSessions(sessions.map(s => s.id === sessionId ? { ...s, title: sessionTitleInput.trim() } : s));
    if (activeSession?.id === sessionId) {
      setActiveSession({ ...activeSession, title: sessionTitleInput.trim() });
    }
    setEditingSessionId(null);
    showToast('Conversation renamed.', 'info');
  };

  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this conversation?')) return;
    await db.deleteChatSession(id);
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSession?.id === id) {
      setActiveSession(remaining[0] || null);
    }
    showToast('Conversation deleted.', 'info');
  };

  const buildCleanHistory = (list: ChatMessage[]) =>
    list
      .filter((m) => !m.content.startsWith('⚠️'))
      .map((m) => ({ role: m.role, content: m.content }));

  const handleStopGeneration = () => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    setLoading(false);
  };

  const runStreamedReply = async (history: ChatMessage[], sessionObj: ChatSession) => {
    if (!user) return;
    streamAbortRef.current?.abort();
    const controller = new AbortController();
    streamAbortRef.current = controller;

    setLoading(true);
    setStreamingContent('');

    try {
      const result = await aiService.chatStream(
        {
          messages: buildCleanHistory(history),
          level,
          language,
          mode,
          subject: selectedSubject !== 'General' ? selectedSubject : sessionObj.subject,
        },
        {
          signal: controller.signal,
          onMeta: ({ provider, model }) => {
            setActiveModelLabel(`${provider.toUpperCase()} • ${model}`);
          },
          onChunk: (_delta, accumulated) => {
            setStreamingContent(accumulated);
          },
        }
      );

      if (result.reply) {
        const assistantMsg = await db.addChatMessage(sessionObj.id, user.id, 'assistant', result.reply, language);
        setMessages((prev) => [...prev, assistantMsg]);
        if (profile) {
          await updateProfile({ xp: profile.xp + 15 });
        }
        soundEngine.playSuccessChime();
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        showToast('Generation stopped.', 'info');
        return;
      }
      console.error('Tutor AI stream failed:', err);
      const isKeyMissing = err.code === 'AI_KEY_MISSING' || (err.message && err.message.includes('AI_KEY_MISSING'));
      const errorContent = isKeyMissing
        ? `⚠️ **AI API Key Required**\n\nTo chat with the real AI Study Tutor, open **AI Engine** in the top navbar and configure Google Gemini, Groq, OpenAI, Anthropic Claude, OpenRouter, or Local Ollama (no key required).`
        : `⚠️ **AI Provider Notice:** ${err.message || 'Unable to connect to AI provider. Please check your network and API key configuration.'}`;

      const assistantMsg = await db.addChatMessage(sessionObj.id, user.id, 'assistant', errorContent, language);
      setMessages((prev) => [...prev, assistantMsg]);
      showToast(err.message || 'AI request failed.', 'error');
    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
      }
      setStreamingContent('');
      setLoading(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    if (!user) {
      showToast('Please sign in or register to chat with the AI tutor.', 'warning');
      return;
    }
    if (!activeSession) return;

    setInput('');
    soundEngine.playClick();

    // 1. Add user message
    const userMsg = await db.addChatMessage(activeSession.id, user.id, 'user', text, language);
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);

    // Update conversation title if first message
    if (messages.length === 0) {
      const generatedTitle = text.slice(0, 36) + (text.length > 36 ? '...' : '');
      const updatedSession = { ...activeSession, title: generatedTitle };
      setActiveSession(updatedSession);
      setSessions((prev) => prev.map((s) => (s.id === activeSession.id ? updatedSession : s)));
      await db.updateChatSessionTitle(activeSession.id, generatedTitle);
    }

    // 2. Stream real AI response
    await runStreamedReply(updatedHistory, activeSession);
  };

  const handleRegenerate = async () => {
    if (messages.length === 0 || loading || !user || !activeSession) return;
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;

    const historyUpToLastUser = messages.slice(0, lastUserIndex + 1);
    soundEngine.playClick();
    await runStreamedReply(historyUpToLastUser, activeSession);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Explanation copied to clipboard!', 'info');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleMic = () => {
    if (isListening) {
      soundEngine.stopListening();
      setIsListening(false);
    } else {
      const started = soundEngine.startListening(
        (transcript, isFinal) => {
          setInput(transcript);
          if (isFinal) {
            handleSend(transcript);
          }
        },
        (status) => {
          if (status === 'listening') setIsListening(true);
          else setIsListening(false);
        },
        language === 'hi' ? 'hi-IN' : 'en-US'
      );
      if (started) {
        showToast('Listening... Speak your academic question now', 'info');
      }
    }
  };

  // Render LaTeX math and code blocks safely
  const renderFormattedContent = (content: string) => {
    const parts = content.split(/(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      // Code Blocks
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).trim().split('\n');
        const lang = lines[0].trim();
        const code = lines.slice(1).join('\n') || lines[0];
        return (
          <div key={index} className="my-2.5 rounded-xl overflow-hidden border border-[#7C5CFC]/15 dark:border-white/[0.08] bg-[#161E31] text-[#F3F5FA]">
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#101624] text-[11px] font-mono text-[#8D98B2] border-b border-[#1F2940]">
              <span>{lang || 'code'}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(code);
                  showToast('Code copied to clipboard!', 'info');
                }}
                className="hover:text-white transition flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            <pre className="p-3 text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Display LaTeX math ($$...$$)
      if (part.startsWith('$$') && part.endsWith('$$')) {
        const formula = part.slice(2, -2).trim();
        try {
          const html = katex.renderToString(formula, { displayMode: true, throwOnError: false });
          return (
            <div
              key={index}
              className="my-2 p-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] overflow-x-auto text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <pre key={index} className="text-xs font-mono text-[#7C5CFC]">{part}</pre>;
        }
      }

      // Inline LaTeX math ($...$)
      if (part.startsWith('$') && part.endsWith('$')) {
        const formula = part.slice(1, -1).trim();
        try {
          const html = katex.renderToString(formula, { displayMode: false, throwOnError: false });
          return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
        } catch {
          return <span key={index} className="font-mono text-[#7C5CFC]">{part}</span>;
        }
      }

      // Markdown bold & bullets
      const boldFormatted = part.split(/\*\*(.*?)\*\*/g).map((sub, i) => {
        if (i % 2 === 1) return <strong key={i} className="font-bold text-[#111827] dark:text-[#F3F5FA]">{sub}</strong>;
        return sub;
      });

      return <span key={index} className="whitespace-pre-wrap">{boldFormatted}</span>;
    });
  };

  const filteredSessions = searchQuery.trim()
    ? sessions.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : sessions;

  return (
    <div className="flex flex-col lg:flex-row gap-5 h-[calc(100vh-140px)] min-h-[550px] animate-fade-in">
      {/* Left: Chat Sessions History Sidebar */}
      <div className="hidden lg:flex flex-col w-64 nova-card p-3.5 space-y-3 shrink-0">
        <button
          onClick={handleCreateNewChat}
          className="nova-btn-primary w-full py-2.5 text-xs font-semibold gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        {/* Search chats */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="nova-input w-full pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          <div className="text-[10px] font-bold text-[#64748B] dark:text-[#8D98B2] uppercase tracking-wider px-2 py-1">
            Recent Conversations ({sessions.length})
          </div>

          {filteredSessions.map((s) => {
            const isActive = activeSession?.id === s.id;
            return (
              <div
                key={s.id}
                onClick={() => setActiveSession(s)}
                className={`group flex items-center justify-between p-2 rounded-xl cursor-pointer text-xs transition border ${
                  isActive
                    ? 'bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] border-[#7C5CFC]/30 text-[#7C5CFC] dark:text-[#A594FD] font-semibold'
                    : 'bg-transparent border-transparent text-[#64748B] dark:text-[#8D98B2] hover:bg-white/60 dark:hover:bg-[#161E31] hover:text-[#111827]'
                }`}
              >
                <div className="flex items-center gap-2 truncate flex-1 pr-1">
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#7C5CFC]' : 'text-[#64748B]'}`} />
                  {editingSessionId === s.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={sessionTitleInput}
                      onChange={(e) => setSessionTitleInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSession(s.id); }}
                      onBlur={() => handleRenameSession(s.id)}
                      className="nova-input text-xs px-1.5 py-0.5 w-full"
                    />
                  ) : (
                    <span className="truncate">{s.title}</span>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingSessionId(s.id);
                      setSessionTitleInput(s.title);
                    }}
                    className="p-1 hover:text-[#7C5CFC] transition"
                    title="Rename"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteSession(e, s.id)}
                    className="p-1 hover:text-rose-500 transition"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="flex-1 nova-card flex flex-col overflow-hidden">
        {/* Tutor Top Controls */}
        <div className="p-3 sm:p-4 border-b border-[#7C5CFC]/15 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-white/60/60 dark:bg-white/[0.04]/60">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/tutor-avatar.jpg"
              alt="StudyNova AI Tutor"
              className="w-9 h-9 rounded-xl object-cover ring-2 ring-[#7C5CFC]/25 shadow-sm"
            />
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-1.5">
                <span>StudyNova AI Tutor</span>
                <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
              </h2>
              <p className="text-[10px] text-[#64748B] dark:text-[#8D98B2]">Real-time streaming explanations, math proofs & code</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Subject Selector */}
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="nova-input px-2.5 py-1.5 text-xs"
            >
              <option value="General">All Academic Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>

            {/* Response Mode Selector (10 Modes) */}
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TutorResponseMode)}
              className="nova-input px-2.5 py-1.5 text-xs font-semibold text-[#7C5CFC] dark:text-[#A594FD]"
            >
              <option value="step-by-step">Step-by-Step Explanation</option>
              <option value="simple">Explain in Simple Language</option>
              <option value="hinglish">Hinglish Explanation</option>
              <option value="english">English Explanation</option>
              <option value="short">Short Direct Answer</option>
              <option value="detailed">Detailed Analysis</option>
              <option value="exam">University Exam Answer</option>
              <option value="examples">With Real-World Examples</option>
              <option value="code">Code Explanation</option>
              <option value="interview">Tech Interview Answer</option>
            </select>

            {/* Language Pill Selector */}
            <div className="flex items-center bg-[#E4E7F0] dark:bg-[#1F2940] rounded-xl p-0.5">
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  language === 'en' ? 'bg-white dark:bg-[#0D1328]/70 text-[#7C5CFC] shadow-sm' : 'text-[#64748B] dark:text-[#8D98B2]'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('hi')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  language === 'hi' ? 'bg-white dark:bg-[#0D1328]/70 text-[#7C5CFC] shadow-sm' : 'text-[#64748B] dark:text-[#8D98B2]'
                }`}
              >
                हिंदी
              </button>
              <button
                onClick={() => setLanguage('hinglish')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  language === 'hinglish' ? 'bg-white dark:bg-[#0D1328]/70 text-[#7C5CFC] shadow-sm' : 'text-[#64748B] dark:text-[#8D98B2]'
                }`}
              >
                Hinglish
              </button>
            </div>
          </div>
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 text-[#64748B] dark:text-[#8D98B2] animate-fade-in-up">
              <div className="relative animate-float-slow">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-[#7C5CFC]/25 to-[#38BDF8]/25 blur-xl" />
                <img
                  src="/images/tutor-avatar.jpg"
                  alt="StudyNova AI Mascot"
                  className="relative w-20 h-20 rounded-2xl object-cover shadow-lg ring-4 ring-white dark:ring-[#161E31]"
                />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-[#111827] dark:text-[#F3F5FA]">
                  Ask <span className="nova-gradient-text">StudyNova AI</span> anything
                </h3>
                <p className="text-xs max-w-md leading-relaxed">
                  Type or speak any question in English, Hindi, or Hinglish — from coding & DSA to calculus, DBMS, OS, and exam prep.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center max-w-lg pt-1">
                {[
                  'Explain Dijkstra Algorithm step by step',
                  'Schrödinger Wave Equation intuition',
                  'Difference between Process and Thread in OS',
                  'Explain Normalization in DBMS with examples',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="px-3.5 py-2 rounded-xl border border-[#7C5CFC]/15 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] hover:border-[#7C5CFC] hover:-translate-y-0.5 hover:shadow-md text-xs font-medium text-[#111827] dark:text-[#F3F5FA] transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              {msg.role === 'assistant' && (
                <img
                  src="/images/tutor-avatar.jpg"
                  alt="AI"
                  className="w-8 h-8 rounded-xl object-cover shrink-0 shadow-sm mt-0.5 ring-1 ring-[#7C5CFC]/20"
                />
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-tr-xs bg-[#7C5CFC] text-white shadow-sm'
                    : 'rounded-tl-xs bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#111827] dark:text-[#F3F5FA]'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] pb-1.5 mb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <span className="font-semibold text-[#7C5CFC] dark:text-[#A594FD] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                      StudyNova AI Tutor • {mode.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => soundEngine.speak(msg.content, msg.language)}
                        className="hover:text-[#7C5CFC] transition"
                        title="Read Aloud"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="hover:text-[#7C5CFC] transition"
                        title="Copy Answer"
                      >
                        {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {renderFormattedContent(msg.content)}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 justify-start animate-fade-in">
              <div className="w-8 h-8 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center shrink-0 mt-0.5">
                {streamingContent ? <Bot className="w-4 h-4" /> : <Sparkles className="w-4 h-4 animate-spin" />}
              </div>
              {streamingContent ? (
                <div className="max-w-[85%] rounded-2xl rounded-tl-xs px-4 py-3 text-xs sm:text-sm leading-relaxed bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/30 text-[#111827] dark:text-[#F3F5FA]">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] pb-1.5 mb-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
                    <span className="font-semibold text-[#7C5CFC] dark:text-[#A594FD] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                      {activeModelLabel || 'Streaming live response...'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {renderFormattedContent(streamingContent)}
                    <span className="inline-block w-1.5 h-4 bg-[#7C5CFC] align-middle animate-pulse ml-0.5" />
                  </div>
                </div>
              ) : (
                <div className="px-4 py-2.5 rounded-2xl rounded-tl-xs bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs text-[#64748B] dark:text-[#8D98B2] flex items-center gap-2">
                  <span>{activeModelLabel ? `Connecting to ${activeModelLabel}...` : 'Waiting for live AI model response...'}</span>
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7C5CFC] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8B7CF6] animate-bounce delay-150" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-bounce delay-300" />
                  </span>
                </div>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar & Actions */}
        <div className="p-3.5 sm:p-4 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] bg-white dark:bg-[#0D1328]/70 space-y-2">
          {messages.length > 0 && (
            <div className="flex justify-end gap-2">
              <button
                onClick={handleRegenerate}
                disabled={loading}
                className="text-[11px] text-[#7C5CFC] hover:underline flex items-center gap-1 font-semibold disabled:opacity-40"
              >
                <RotateCcw className="w-3 h-3" /> Regenerate Response
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMic}
              className={`p-2.5 rounded-xl border transition shrink-0 ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse border-rose-500'
                  : 'bg-white/60 dark:bg-white/[0.04] border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#7C5CFC] hover:bg-[#F3F0FF]'
              }`}
              title="Voice Input (Speech-to-Text)"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
              placeholder={
                language === 'hi'
                  ? 'अपना प्रश्न यहां पूछें (जैसे: श्रोडिंगर समीकरण समझाइए)...'
                  : language === 'hinglish'
                  ? 'Apna question yahan poocho (e.g. Dijkstra algorithm samjhao)...'
                  : 'Ask any academic question, proof, or programming concept...'
              }
              className="nova-input flex-1 px-4 py-2.5 text-xs sm:text-sm"
            />

            {loading ? (
              <button
                onClick={handleStopGeneration}
                className="p-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white shrink-0 transition"
                title="Stop AI Generation"
              >
                <StopCircle className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className="nova-btn-primary p-2.5 text-white shrink-0 disabled:opacity-40 transition"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
