import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, Sparkles, Send } from 'lucide-react';
import { ActiveView } from '../types';

interface FloatingBuddyProps {
  setActiveView: (view: ActiveView) => void;
  onSendToTutor: (msg: string) => void;
}

export const FloatingBuddy: React.FC<FloatingBuddyProps> = ({
  setActiveView,
  onSendToTutor,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = (text?: string) => {
    const val = (text ?? query).trim();
    if (!val) return;
    setSending(true);
    setTimeout(() => {
      onSendToTutor(val);
      setQuery('');
      setSending(false);
      setIsOpen(false);
      setActiveView('tutor');
    }, 180);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 w-80 sm:w-[360px] rounded-[22px] bg-white/90 dark:bg-[#0D1328]/90 backdrop-blur-2xl border border-[#7C5CFC]/25 dark:border-white/10 shadow-[0_20px_56px_-10px_rgba(124,92,255,0.42)] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/tutor-avatar.jpg"
                  alt="StudyNova AI"
                  loading="lazy"
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-[#7C5CFF]/40"
                />
                <div>
                  <div className="text-xs font-bold text-[#14172D] dark:text-white">Nova AI Assistant</div>
                  <div className="text-[10px] text-[#22C55E] font-medium flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> Ready to stream answers
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close AI chat panel"
                className="p-1.5 rounded-lg text-[#687096] hover:text-[#14172D] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Greeting bubble */}
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 }}
              className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed bg-[#7C5CFF]/10 border border-[#7C5CFF]/20 text-[#14172D] dark:text-[#E2E8F0]"
            >
              Ask me anything in English, Hindi, or Hinglish — I’ll open the full streaming Tutor for you.
            </motion.div>

            {/* Quick suggestion pills */}
            <div className="space-y-1.5">
              {[
                'Explain Dijkstra algorithm step by step',
                'DBMS Normalization 1NF to BCNF in Hinglish',
              ].map((prompt, i) => (
                <motion.button
                  key={prompt}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.05 }}
                  onClick={() => handleSend(prompt)}
                  className="w-full text-left px-3 py-2 rounded-[14px] text-[11px] font-medium bg-black/[0.03] dark:bg-white/[0.04] hover:bg-[#7C5CFF]/15 border border-black/[0.06] dark:border-white/[0.08] hover:border-[#A855F7]/40 text-[#434A6E] dark:text-[#CBD5E1] transition flex items-center justify-between gap-2"
                >
                  <span className="truncate">{prompt}</span>
                  <ArrowRight className="w-3 h-3 shrink-0 text-[#A855F7]" />
                </motion.button>
              ))}
            </div>

            {/* Typing dots when handing off */}
            {sending && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#A855F7] px-1">
                <span>Opening AI Tutor</span>
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7C5CFF] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A855F7] animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EC4899] animate-bounce [animation-delay:240ms]" />
                </span>
              </div>
            )}

            {/* Input */}
            <div className="aurora-input-ring">
              <div className="flex items-center gap-1.5 rounded-[12.5px] bg-white dark:bg-[#090E20] px-2.5 py-1.5">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                  placeholder="Ask a quick question…"
                  className="bg-transparent border-none outline-none flex-1 text-xs text-[#14172D] dark:text-white placeholder:text-[#687096] dark:placeholder:text-[#94A3B8] px-1"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!query.trim()}
                  aria-label="Send quick question"
                  className="nova-btn-primary w-8 h-8 rounded-[10px] disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-right glowing orb trigger */}
      <motion.button
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Open StudyNova AI Assistant"
        className="relative ml-auto flex items-center justify-center w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-[#7C5CFF] via-[#A855F7] to-[#22D3EE] shadow-[0_0_28px_-2px_rgba(124,92,255,0.65),0_0_18px_-4px_rgba(34,211,238,0.45)]"
      >
        <img
          src="/images/tutor-avatar.jpg"
          alt="StudyNova AI Orb"
          className="w-full h-full object-cover rounded-full"
        />
        <span className="absolute top-0.5 right-0.5 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22C55E] border-2 border-[#070B1A]" />
        </span>
      </motion.button>
    </div>
  );
};
