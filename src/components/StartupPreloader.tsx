import React from 'react';

interface StartupPreloaderProps {
  progress: number;
  statusLabel: string;
  fadingOut?: boolean;
}

export const StartupPreloader: React.FC<StartupPreloaderProps> = ({
  progress,
  statusLabel,
  fadingOut = false,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      data-testid="startup-preloader"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-[#090b10] transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 50% 35%, rgba(168, 108, 42, 0.20) 0%, rgba(28, 22, 18, 0.65) 45%, #07080c 100%)',
      }}
    >
      {/* Subtle rotating runic sigil backdrop */}
      <div className="relative flex flex-col items-center max-w-md w-full">
        <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full animate-[spin_14s_linear_infinite]"
          >
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(217, 155, 56, 0.35)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <circle
              cx="60"
              cy="60"
              r="45"
              fill="none"
              stroke="rgba(245, 200, 110, 0.55)"
              strokeWidth="2"
              strokeDasharray="24 12"
            />
          </svg>
          <div className="w-16 h-16 rounded-full border-2 border-[#c89648] bg-gradient-to-b from-[#2b2016] to-[#110d0a] flex items-center justify-center shadow-[0_0_26px_rgba(217,155,56,0.45)]">
            <span className="font-display text-2xl font-extrabold tracking-widest text-[#f7d894]">
              AL
            </span>
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.22em] text-transparent bg-clip-text bg-gradient-to-b from-[#ffe8b3] via-[#dfb160] to-[#9b6a27] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] text-center">
          ABYSSAL LEGENDS
        </h1>
        <p className="mt-1.5 text-[11px] uppercase tracking-[0.28em] text-[#b89f79] text-center">
          Forging The Battlefield
        </p>

        {/* Ornate Progress Bar */}
        <div className="mt-7 w-full fantasy-panel rounded-xl px-5 py-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#d7c6a9] font-medium truncate pr-3">{statusLabel}</span>
            <span className="font-mono-nums font-bold text-[#f6d285] shrink-0">{pct}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-[#0e0b09] border border-[#6e522f] overflow-hidden p-[2px]">
            <div
              className="h-full rounded-full transition-[width] duration-150 ease-out"
              style={{
                width: `${pct}%`,
                background:
                  'linear-gradient(90deg, #8b4513 0%, #c97b2a 45%, #f5c96b 85%, #fff0b8 100%)',
                boxShadow: '0 0 14px rgba(245, 201, 107, 0.55)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
