import React, { useState } from 'react';
import { aiService } from '../lib/ai';
import { EnglishWord } from '../types';
import { PageHeader } from '../components/PageHeader';
import { 
  Dumbbell, 
  Volume2, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  MessageSquare, 
  BookOpen, 
  RefreshCw,
  Send,
  Zap,
  HelpCircle,
  Award
} from 'lucide-react';

const DAILY_VOCABULARY: EnglishWord[] = [
  {
    word: 'Pragmatic',
    phonetic: '/præɡˈmæt.ɪk/',
    part_of_speech: 'adjective',
    meaning: 'Dealing with things sensibly and realistically in a way that is based on practical rather than theoretical considerations.',
    hindi_meaning: 'व्यावहारिक, यथार्थवादी',
    example: 'In competitive programming, taking a pragmatic approach often beats over-complicating theoretical data structures.'
  },
  {
    word: 'Articulate',
    phonetic: '/ɑːˈtɪk.jə.lət/',
    part_of_speech: 'verb / adjective',
    meaning: 'Having or showing the ability to speak fluently and coherently.',
    hindi_meaning: 'सुस्पष्ट, स्पष्ट रूप से बोलना',
    example: 'During the campus technical interview, she was able to articulate the project architecture with great confidence.'
  },
  {
    word: 'Resilient',
    phonetic: '/rɪˈzɪl.jənt/',
    part_of_speech: 'adjective',
    meaning: 'Able to withstand or recover quickly from difficult conditions.',
    hindi_meaning: 'लचीला, कठिनाइयों से शीघ्र उबरने वाला',
    example: 'Distributed microservices must be engineered to be resilient against unexpected network timeouts.'
  },
  {
    word: 'Substantiate',
    phonetic: '/səbˈstæn.ʃi.eɪt/',
    part_of_speech: 'verb',
    meaning: 'Provide evidence to support or prove the truth of an assertion.',
    hindi_meaning: 'प्रमाणित करना, सिद्ध करना',
    example: 'Always substantiate your engineering design decisions with quantitative benchmark numbers.'
  }
];

export const EnglishGymView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'vocab' | 'auditor' | 'translation' | 'roleplay'>('vocab');
  const [vocabIndex, setVocabIndex] = useState(0);

  // Sentence Auditor
  const [auditorInput, setAuditorInput] = useState('');
  const [auditorOutput, setAuditorOutput] = useState<string | null>(null);
  const [auditing, setAuditing] = useState(false);

  // Translation workout
  const [hindiPrompt, setHindiPrompt] = useState('मुझे लगता है कि हमें इस प्रोजेक्ट को समय पर पूरा करने के लिए एक सख्त शेड्यूल का पालन करना चाहिए।');
  const [userTranslation, setUserTranslation] = useState('');
  const [translationFeedback, setTranslationFeedback] = useState<string | null>(null);
  const [checkingTranslation, setCheckingTranslation] = useState(false);

  // Roleplay Simulator
  const [scenario, setScenario] = useState('Campus Placement Interview');
  const [chatLog, setChatLog] = useState<{ role: 'coach' | 'user'; text: string }[]>([
    {
      role: 'coach',
      text: "Hello! Welcome to the technical screening round. Could you please introduce yourself and tell me about a challenging academic or engineering project you've worked on recently?"
    }
  ]);
  const [userInput, setUserInput] = useState('');
  const [responding, setResponding] = useState(false);

  // Speak vocabulary word using browser SpeechSynthesis
  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleAuditSentence = async () => {
    if (!auditorInput.trim()) return;
    setAuditing(true);
    setAuditorOutput(null);
    try {
      const res = await aiService.englishGym('sentence-audit', auditorInput);
      setAuditorOutput(res);
    } catch (e: any) {
      console.error(e);
      setAuditorOutput(`⚠️ Real AI Sentence Audit Notice:\n\n${e.message || 'Failed to connect to AI engine. Please configure your API key in AI Engine settings.'}`);
    } finally {
      setAuditing(false);
    }
  };

  const handleCheckTranslation = async () => {
    if (!userTranslation.trim()) return;
    setCheckingTranslation(true);
    setTranslationFeedback(null);
    try {
      const res = await aiService.englishGym(
        'translation-check',
        `Original Hindi: "${hindiPrompt}"\nStudent Translation: "${userTranslation}"\nPlease grade this translation, suggest natural corporate/academic phrasing, and highlight grammar pointers.`
      );
      setTranslationFeedback(res);
    } catch (e: any) {
      console.error(e);
      setTranslationFeedback(`⚠️ Real AI Translation Check Notice:\n\n${e.message || 'Failed to evaluate translation. Please check your API key in AI Engine settings.'}`);
    } finally {
      setCheckingTranslation(false);
    }
  };

  const handleSendRoleplay = async () => {
    if (!userInput.trim() || responding) return;
    const msg = userInput.trim();
    setUserInput('');
    const newLog = [...chatLog, { role: 'user' as const, text: msg }];
    setChatLog(newLog);
    setResponding(true);

    try {
      const res = await aiService.englishGym(
        'interview-roleplay',
        `Scenario: ${scenario}\nConversation history:\n${newLog.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n')}\nReply as the interviewer/coach. Give constructive instant feedback in 1 bullet point, then ask the next follow-up question.`
      );
      setChatLog(prev => [...prev, { role: 'coach', text: res }]);
    } catch (e: any) {
      console.error(e);
      setChatLog(prev => [
        ...prev,
        {
          role: 'coach',
          text: `⚠️ Real AI Roleplay Notice:\n\n${e.message || 'Failed to contact AI model. Please verify your API key in AI Engine settings.'}`
        }
      ]);
    } finally {
      setResponding(false);
    }
  };

  const currentWord = DAILY_VOCABULARY[vocabIndex];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Fluency & Speaking Lab"
        title="English Communication"
        highlight="Gym"
        subtitle="Practice pronunciation, audit grammar, translate Hindi thoughts, and simulate placement interviews with real AI."
        icon={Dumbbell}
        accentClass="from-[#F59E0B] to-[#7C5CFC]"
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#7C5CFC]/15 dark:border-white/[0.08] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('vocab')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'vocab'
              ? 'bg-[#7C5CFC] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
          }`}
        >
          Daily Vocabulary Card
        </button>

        <button
          onClick={() => setActiveTab('auditor')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'auditor'
              ? 'bg-[#7C5CFC] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
          }`}
        >
          Sentence & Grammar Auditor
        </button>

        <button
          onClick={() => setActiveTab('translation')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'translation'
              ? 'bg-[#7C5CFC] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
          }`}
        >
          Hindi to English Workout
        </button>

        <button
          onClick={() => setActiveTab('roleplay')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'roleplay'
              ? 'bg-[#7C5CFC] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
          }`}
        >
          Placement & Viva Simulator
        </button>
      </div>

      {/* Tab 1: Vocabulary */}
      {activeTab === 'vocab' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 space-y-4">
            <div className="nova-card p-6 sm:p-8 space-y-6 relative overflow-hidden border border-[#7C5CFC]/20">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C5CFC] bg-[#F3F0FF] dark:bg-[#1F2940] px-2.5 py-1 rounded-md">
                    Word of the Day
                  </span>
                  <div className="flex items-center gap-3 mt-3">
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111827] dark:text-[#F3F5FA] tracking-tight">
                      {currentWord.word}
                    </h2>
                    <button
                      onClick={() => speakWord(currentWord.word)}
                      className="p-2.5 rounded-xl bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC] hover:scale-105 transition-all shadow-sm"
                      title="Listen to pronunciation"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#64748B] mt-1">
                    <span>{currentWord.phonetic}</span>
                    <span>•</span>
                    <span className="italic">{currentWord.part_of_speech}</span>
                  </div>
                </div>

                <button
                  onClick={() => setVocabIndex((vocabIndex + 1) % DAILY_VOCABULARY.length)}
                  className="nova-btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Next Word</span>
                </button>
              </div>

              {/* Hindi meaning pill */}
              <div className="p-3.5 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] flex items-center gap-3">
                <span className="text-xs font-bold text-[#7C5CFC] uppercase tracking-wider shrink-0">हिंदी अर्थ:</span>
                <span className="text-sm font-semibold text-[#111827] dark:text-[#F3F5FA]">{currentWord.hindi_meaning}</span>
              </div>

              {/* English Meaning */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Definition:</h4>
                <p className="text-sm sm:text-base text-[#111827] dark:text-[#F3F5FA] leading-relaxed">
                  {currentWord.meaning}
                </p>
              </div>

              {/* Example in Context */}
              <div className="space-y-1 p-4 rounded-xl bg-[#F3F0FF]/40 dark:bg-[#7C5CFC]/10 border border-[#7C5CFC]/20">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC]">Example in Context:</h4>
                <p className="text-xs sm:text-sm italic text-[#111827] dark:text-[#F3F5FA] leading-relaxed">
                  &ldquo;{currentWord.example}&rdquo;
                </p>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-4">
            <div className="nova-card p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#111827] dark:text-[#F3F5FA] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#F59E0B]" />
                <span>Vocabulary Playlist</span>
              </h4>
              <div className="space-y-2">
                {DAILY_VOCABULARY.map((v, i) => (
                  <button
                    key={v.word}
                    onClick={() => setVocabIndex(i)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between ${
                      vocabIndex === i
                        ? 'bg-[#F3F0FF] dark:bg-[#1F2940] border-[#7C5CFC] text-[#7C5CFC]'
                        : 'border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC]/40 text-[#111827] dark:text-[#F3F5FA]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{v.word}</div>
                      <div className="text-[10px] text-[#64748B]">{v.hindi_meaning}</div>
                    </div>
                    <span className="text-[10px] font-mono text-[#64748B]">{v.part_of_speech}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Auditor */}
      {activeTab === 'auditor' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="nova-card p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA]">Paste Your Sentence or Paragraph</h3>
              <p className="text-xs text-[#64748B]">Our AI language auditor will review your grammar, syntax, tone, and active phrasing.</p>
            </div>

            <textarea
              rows={6}
              placeholder="e.g. Me and my teammate has successfully implemented the database design and it is working very good without any lags..."
              value={auditorInput}
              onChange={(e) => setAuditorInput(e.target.value)}
              className="nova-input text-xs leading-relaxed"
            />

            <button
              onClick={handleAuditSentence}
              disabled={auditing || !auditorInput.trim()}
              className="nova-btn-primary w-full py-2.5 flex items-center justify-center gap-2 text-xs font-bold"
            >
              <Sparkles className="w-4 h-4" />
              <span>{auditing ? 'Auditing Grammar & Fluency...' : 'Audit Sentence'}</span>
            </button>
          </div>

          <div className="nova-card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA]">Auditor Critique & Upgrades</h3>
            {auditorOutput ? (
              <div className="p-4 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs leading-relaxed text-[#111827] dark:text-[#F3F5FA] whitespace-pre-wrap">
                {auditorOutput}
              </div>
            ) : (
              <div className="p-8 rounded-xl border border-dashed border-[#7C5CFC]/15 dark:border-white/[0.08] text-center text-[#64748B] text-xs">
                Enter your sentence on the left and click Audit to receive instant feedback.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Hindi to English Workout */}
      {activeTab === 'translation' && (
        <div className="nova-card p-6 sm:p-8 space-y-6 max-w-3xl mx-auto">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C5CFC] bg-[#F3F0FF] dark:bg-[#1F2940] px-2 py-0.5 rounded-md">
              Fluency Workout
            </span>
            <h3 className="text-lg font-bold text-[#111827] dark:text-[#F3F5FA] mt-2">
              Express this thought in fluent English:
            </h3>
            <div className="p-4 rounded-xl bg-[#F3F0FF]/50 dark:bg-[#7C5CFC]/10 border border-[#7C5CFC]/20 text-sm font-semibold text-[#7C5CFC] mt-2">
              &ldquo;{hindiPrompt}&rdquo;
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">Your English Translation:</label>
            <textarea
              rows={3}
              placeholder="Type your English translation here..."
              value={userTranslation}
              onChange={(e) => setUserTranslation(e.target.value)}
              className="nova-input text-xs"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                const prompts = [
                  'मुझे लगता है कि हमें इस प्रोजेक्ट को समय पर पूरा करने के लिए एक सख्त शेड्यूल का पालन करना चाहिए।',
                  'क्या आप मुझे इस जटिल एल्गोरिथम की समय जटिलता के बारे में संक्षेप में समझा सकते हैं?',
                  'मैंने पिछले सेमेस्टर में मशीन लर्निंग पर आधारित एक स्वचालित शोध परियोजना पूरी की थी।'
                ];
                const next = prompts[(prompts.indexOf(hindiPrompt) + 1) % prompts.length];
                setHindiPrompt(next);
                setUserTranslation('');
                setTranslationFeedback(null);
              }}
              className="nova-btn-secondary text-xs px-4 py-2"
            >
              New Prompt
            </button>
            <button
              onClick={handleCheckTranslation}
              disabled={checkingTranslation || !userTranslation.trim()}
              className="nova-btn-primary text-xs px-5 py-2 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{checkingTranslation ? 'Evaluating...' : 'Check Translation'}</span>
            </button>
          </div>

          {translationFeedback && (
            <div className="p-4 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs leading-relaxed text-[#111827] dark:text-[#F3F5FA] whitespace-pre-wrap">
              {translationFeedback}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Interview Simulator */}
      {activeTab === 'roleplay' && (
        <div className="nova-card p-6 space-y-4 max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
            <div>
              <h3 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA]">Interactive Communication Simulator</h3>
              <p className="text-xs text-[#64748B]">Practice speaking like a professional engineer or scholar.</p>
            </div>
            <select
              value={scenario}
              onChange={(e) => {
                setScenario(e.target.value);
                setChatLog([
                  {
                    role: 'coach',
                    text: `Welcome to the ${e.target.value} simulator. Please introduce yourself and present your primary objective.`
                  }
                ]);
              }}
              className="nova-input text-xs py-1.5 w-auto"
            >
              <option value="Campus Placement Interview">Campus Placement Interview</option>
              <option value="College Viva Voce Defense">College Viva Voce Defense</option>
              <option value="Technical Project Presentation">Technical Project Presentation</option>
              <option value="Conference Q&A Session">Conference Q&A Session</option>
            </select>
          </div>

          {/* Chat Window */}
          <div className="h-96 overflow-y-auto space-y-3 p-4 rounded-xl bg-white/60 dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
            {chatLog.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#7C5CFC] text-white shadow-sm'
                      : 'bg-white dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#111827] dark:text-[#F3F5FA]'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
                    {m.role === 'user' ? 'You (Candidate)' : 'AI Coach / Interviewer'}
                  </div>
                  <div className="whitespace-pre-wrap">{m.text}</div>
                </div>
              </div>
            ))}
            {responding && (
              <div className="text-xs text-[#64748B] italic animate-pulse">AI Interviewer is formulating feedback & questions...</div>
            )}
          </div>

          {/* Input Box */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Speak or type your answer..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendRoleplay()}
              className="nova-input text-xs"
            />
            <button
              onClick={handleSendRoleplay}
              disabled={responding || !userInput.trim()}
              className="nova-btn-primary px-4 py-2 flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default EnglishGymView;
