import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * GlassCard with cursor-following radial spotlight effect and optional hover lift.
 */
export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  delay?: number;
}> = ({ children, className = '', hover = false, onClick, delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      onClick={onClick}
      className={`nova-card relative overflow-hidden ${hover ? 'nova-card-hover' : ''} ${className}`}
    >
      {/* Mouse-following spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 rounded-[20px]"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, var(--spotlight-color), transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

/**
 * Primary Aurora Gradient Button with press scale 0.97 & shine sweep.
 */
export const GradientButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: 'sm' | 'md' | 'lg' }
> = ({ children, className = '', size = 'md', ...props }) => {
  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-xs sm:text-sm',
    lg: 'h-11 px-6 text-sm',
  };
  return (
    <button
      {...props}
      className={`nova-btn-primary gap-1.5 disabled:opacity-45 disabled:pointer-events-none ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

/**
 * Pill Chip badge with optional pulsing status dot.
 */
export const Chip: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'violet' | 'cyan' | 'pink' | 'green' | 'amber';
  pulse?: boolean;
  className?: string;
}> = ({ children, tone = 'neutral', pulse = false, className = '' }) => {
  const tones = {
    neutral: 'bg-black/[0.04] dark:bg-white/[0.06] text-[#434A6E] dark:text-[#CBD5E1] border-black/10 dark:border-white/10',
    violet: 'bg-[#7C5CFC]/12 text-[#6D4DF5] dark:text-[#C4B5FD] border-[#7C5CFC]/25',
    cyan: 'bg-[#22D3EE]/12 text-[#0284C7] dark:text-[#67E8F9] border-[#22D3EE]/25',
    pink: 'bg-[#EC4899]/12 text-[#DB2777] dark:text-[#F9A8D4] border-[#EC4899]/25',
    green: 'bg-[#22C55E]/12 text-[#15803D] dark:text-[#86EFAC] border-[#22C55E]/25',
    amber: 'bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FCD34D] border-[#F59E0B]/25',
  };
  const dotColor = {
    neutral: 'bg-slate-400',
    violet: 'bg-[#7C5CFC]',
    cyan: 'bg-[#22D3EE]',
    pink: 'bg-[#EC4899]',
    green: 'bg-[#22C55E]',
    amber: 'bg-[#F59E0B]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor[tone]}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor[tone]}`} />
        </span>
      )}
      {children}
    </span>
  );
};

/**
 * Animated SVG Circular Progress Ring.
 */
export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  stroke?: number;
  id?: string;
  label?: string;
  sublabel?: string;
}> = ({ percent, size = 88, stroke = 8, id = 'ring', label, sublabel }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const gradId = `aurora-ring-${id}`;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C5CFF" />
            <stop offset="50%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="currentColor"
          strokeWidth={stroke}
          fill="transparent"
          className="text-black/[0.06] dark:text-white/[0.08]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - clamped / 100) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          fill="transparent"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono font-bold text-sm text-[#14172D] dark:text-[#F8FAFC] leading-none">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] text-[#687096] dark:text-[#94A3B8] mt-0.5">{sublabel}</span>
        )}
      </div>
    </div>
  );
};

/**
 * Smooth eased number counter respecting prefers-reduced-motion.
 */
export const AnimatedNumber: React.FC<{
  value: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
}> = ({ value, decimals = 0, suffix = '', duration = 600 }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || duration <= 0) {
      setDisplay(value);
      return;
    }

    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDisplay(value);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <span className="font-mono tabular-nums">
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
      {suffix}
    </span>
  );
};

/**
 * Reusable Aurora Stat Card with tinted icon circle, count-up metric, optional progress/sparkline.
 */
export const StatCard: React.FC<{
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass?: string;
  animateIcon?: string;
  progress?: number;
  delay?: number;
  onClick?: () => void;
}> = ({
  label,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  hint,
  icon: Icon,
  iconClass = 'text-[#7C5CFF] bg-[#7C5CFF]/15',
  animateIcon = '',
  progress,
  delay = 0,
  onClick,
}) => (
  <GlassCard hover onClick={onClick} delay={delay} className="p-4 h-full">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-[#687096] dark:text-[#94A3B8] truncate">{label}</div>
        <div className="text-2xl font-bold text-[#14172D] dark:text-[#F8FAFC] mt-1.5 tracking-tight">
          {prefix}
          <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
        </div>
      </div>
      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconClass}`}>
        <Icon className={`w-4 h-4 ${animateIcon}`} />
      </div>
    </div>
    {typeof progress === 'number' && (
      <div className="mt-3">
        <ProgressBar percent={progress} />
      </div>
    )}
    {hint && (
      <div className="text-[11px] text-[#687096] dark:text-[#94A3B8] mt-2 truncate">{hint}</div>
    )}
  </GlassCard>
);

/**
 * Minimal hairline status badge.
 */
export const StatusBadge: React.FC<{
  children: React.ReactNode;
  variant?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
}> = ({ children, variant = 'neutral', className = '' }) => {
  const variants = {
    neutral: 'bg-black/[0.04] dark:bg-white/[0.06] text-[#434A6E] dark:text-[#CBD5E1] border-black/10 dark:border-white/10',
    accent: 'bg-[#7C5CFF]/15 text-[#6D4DF5] dark:text-[#C4B5FD] border-[#7C5CFF]/25',
    success: 'bg-[#22C55E]/15 text-[#15803D] dark:text-[#86EFAC] border-[#22C55E]/25',
    warning: 'bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D] border-[#F59E0B]/25',
    danger: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

/**
 * Empty state with optional illustration or icon badge.
 */
export const EmptyState: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  image?: string;
  action?: React.ReactNode;
}> = ({ icon: Icon, title, description, image, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-7 px-4 rounded-2xl border border-dashed border-[#7C5CFF]/20 dark:border-white/10 bg-white/40 dark:bg-white/[0.02]">
    {image ? (
      <img
        src={image}
        alt={title}
        loading="lazy"
        className="w-28 h-20 object-cover rounded-xl mb-3 opacity-90"
      />
    ) : (
      <div className="w-10 h-10 rounded-full bg-[#7C5CFC]/12 border border-[#7C5CFC]/20 flex items-center justify-center text-[#7C5CFC] dark:text-[#C4B5FD] mb-3">
        <Icon className="w-4 h-4" />
      </div>
    )}
    <h4 className="text-xs font-semibold text-[#14172D] dark:text-[#F8FAFC]">{title}</h4>
    <p className="text-[11px] text-[#687096] dark:text-[#94A3B8] mt-1 max-w-xs leading-relaxed">{description}</p>
    {action && <div className="mt-3.5">{action}</div>}
  </div>
);

/**
 * Skeleton shimmer loader block.
 */
export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`rounded-lg animate-shimmer ${className}`} />
);

/**
 * Animated gradient progress bar.
 */
export const ProgressBar: React.FC<{
  percent: number;
  colorClass?: string;
  className?: string;
}> = ({ percent, colorClass = 'bg-gradient-to-r from-[#7C5CFF] via-[#A855F7] to-[#22D3EE]', className = '' }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div className={`w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={`h-full rounded-full ${colorClass}`}
      />
    </div>
  );
};
