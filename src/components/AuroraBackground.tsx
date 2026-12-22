import React from 'react';

/**
 * Fixed layered Aurora Glassmorphism background:
 * Deep navy base (#070B1A) + 3 drifting blurred gradient orbs (violet, cyan, pink)
 * + subtle noise/grain (3% opacity) + edge-faded dotted grid.
 * Automatically adapts to soft lavender-white pastel orbs in light mode.
 */
export const AuroraBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#F6F4FF] dark:bg-[#070B1A] transition-colors duration-300"
    >
      {/* Violet Orb */}
      <div
        className="aurora-orb-a absolute -top-[18%] -left-[10%] w-[55vw] h-[55vw] max-w-[780px] max-h-[780px] rounded-full blur-[120px] opacity-25 dark:opacity-30"
        style={{ background: 'radial-gradient(circle, #7C5CFF 0%, rgba(124,92,252,0) 70%)' }}
      />
      {/* Cyan Orb */}
      <div
        className="aurora-orb-b absolute top-[12%] -right-[14%] w-[50vw] h-[50vw] max-w-[720px] max-h-[720px] rounded-full blur-[130px] opacity-20 dark:opacity-25"
        style={{ background: 'radial-gradient(circle, #22D3EE 0%, rgba(34,211,238,0) 70%)' }}
      />
      {/* Pink Orb */}
      <div
        className="aurora-orb-c absolute -bottom-[22%] left-[22%] w-[54vw] h-[54vw] max-w-[760px] max-h-[760px] rounded-full blur-[130px] opacity-20 dark:opacity-25"
        style={{ background: 'radial-gradient(circle, #F472B6 0%, rgba(244,114,182,0) 70%)' }}
      />

      {/* Edge-faded dotted grid */}
      <div className="aurora-dot-grid absolute inset-0" />

      {/* Subtle 3% grain overlay */}
      <div className="aurora-grain absolute inset-0" />
    </div>
  );
};
