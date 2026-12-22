import React, { createContext, useContext, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, X } from 'lucide-react';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: ToastType = 'info') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const typeStyles: Record<ToastType, string> = {
    info: 'border-[#7C5CFF]/40 text-[#14172D] dark:text-[#E9D5FF] shadow-[0_12px_32px_-8px_rgba(124,92,255,0.4)]',
    success: 'border-[#22C55E]/40 text-[#14172D] dark:text-[#DCFCE7] shadow-[0_12px_32px_-8px_rgba(34,197,94,0.35)]',
    warning: 'border-[#F59E0B]/40 text-[#14172D] dark:text-[#FEF3C7] shadow-[0_12px_32px_-8px_rgba(245,158,11,0.35)]',
    error: 'border-rose-500/45 text-[#14172D] dark:text-rose-100 shadow-[0_12px_32px_-8px_rgba(244,63,94,0.35)]',
  };

  const icons: Record<ToastType, React.ReactNode> = {
    info: <Info className="w-4 h-4 text-[#A855F7] shrink-0" />,
    success: <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />,
    error: <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />,
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-20 right-5 z-[60] flex flex-col gap-2.5 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 48, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[16px] border bg-white/90 dark:bg-[#0D1328]/90 backdrop-blur-2xl text-xs font-medium max-w-sm ${typeStyles[t.type]}`}
            >
              {icons[t.type]}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="text-[#687096] hover:text-[#14172D] dark:hover:text-white transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};
