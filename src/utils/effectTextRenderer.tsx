import React from 'react';

export function renderEffectText(
  text: string,
  className = '',
  inkTone: 'dark' | 'parchment' = 'dark'
) {
  if (!text) return null;
  const lines = text.split('\n');
  const labelColorClass =
    inkTone === 'parchment'
      ? 'font-display font-bold text-[#3b1c0a] tracking-wide'
      : 'font-display font-semibold sm:font-bold text-amber-200 tracking-wide';
  const colonColorClass =
    inkTone === 'parchment' ? 'text-[#5c3214] font-bold' : 'text-amber-400/80 font-bold';
  const bodyColorClass =
    inkTone === 'parchment'
      ? 'text-[#1e1409] font-semibold tracking-normal'
      : 'text-[#f5efe2] font-normal tracking-normal';

  return (
    <div className={`space-y-0.5 ${className}`}>
      {lines.map((line, lineIdx) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) {
          return (
            <div key={lineIdx} className={inkTone === 'parchment' ? 'text-[#1e1409]' : undefined}>
              {line}
            </div>
          );
        }
        const abilityPart = line.slice(0, colonIdx).trim();
        const tweakPart = line.slice(colonIdx + 1).trim();
        return (
          <div key={lineIdx} className="flex items-center justify-center gap-1 flex-wrap">
            <span className={labelColorClass}>
              {abilityPart}
            </span>
            <span className={colonColorClass}>:</span>
            <span className={bodyColorClass}>
              {tweakPart}
            </span>
          </div>
        );
      })}
    </div>
  );
}
