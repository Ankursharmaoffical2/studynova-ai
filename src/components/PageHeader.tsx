import React from 'react';
import { motion } from 'framer-motion';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  highlight?: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  highlight,
  subtitle,
  icon: Icon,
  accentClass = 'from-[#7C5CFF] via-[#A855F7] to-[#22D3EE]',
  actions,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="nova-card p-5 sm:p-6 relative overflow-hidden"
    >
      {/* Subtle corner aurora tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full blur-3xl opacity-20 dark:opacity-25 bg-gradient-to-tr from-[#7C5CFF] via-[#A855F7] to-[#EC4899]"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div
            className={`w-11 h-11 rounded-[14px] bg-gradient-to-tr ${accentClass} text-white flex items-center justify-center shrink-0 shadow-[0_6px_20px_-6px_rgba(124,92,252,0.55)]`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            {eyebrow && (
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7C5CFF] dark:text-[#C4B5FD]">
                {eyebrow}
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold text-[#14172D] dark:text-[#F8FAFC] tracking-tight leading-tight">
              {title}{' '}
              {highlight && <span className="nova-gradient-text">{highlight}</span>}
            </h1>
            <p className="text-xs sm:text-sm text-[#687096] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </motion.div>
  );
};
