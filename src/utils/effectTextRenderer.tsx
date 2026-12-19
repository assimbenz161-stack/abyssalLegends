import React from 'react';

const KEYWORD_PATTERN =
  /\b(ON SUMMON|ON DEPLOY|ON ATTACK|ON DEATH|ON HIT|ON TURN|START OF TURN|END OF TURN|PASSIVE|ACTIVE|CHAINED|SPELL|SHIELD|ARMOR|GUARD|TAUNT|POISON|TOXIN|BURN|FIRE|FROST|FREEZE|CHILL|LIGHTNING|SHOCK|HEAL|DRAIN|VAMPIRIC|LIFE STEAL|THORNS|PIERCE|CLEAVE|STUN|SLAY|EXECUTION|EVOLVE|EVOLUTION|SUMMON|DRAW|SOUL|CURSE|BLEED|SILENCE|HASTE|STEALTH|VOID|SHADOW|HOLY|LIGHT|EARTH|DARK|ATK|HP|PWR|POWER)\b/gi;

export function renderEffectText(
  text: string,
  _size: 'compact' | 'preview' | 'full' = 'preview',
  theme: 'dark' | 'parchment' = 'dark'
): React.ReactNode {
  if (!text) return null;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  text.replace(KEYWORD_PATTERN, (match, _grp, offset: number) => {
    if (offset > lastIndex) {
      parts.push(text.slice(lastIndex, offset));
    }
    const upper = match.toUpperCase();
    let cls =
      theme === 'parchment'
        ? 'font-bold text-[#6a2614]'
        : 'font-bold text-amber-300';
    if (theme === 'parchment') {
      if (upper === 'FROST' || upper === 'FREEZE' || upper === 'CHILL') cls = 'font-bold text-[#144a6a]';
      else if (upper === 'POISON' || upper === 'TOXIN' || upper === 'HEAL') cls = 'font-bold text-[#1b5431]';
      else if (upper === 'VOID' || upper === 'SHADOW' || upper === 'CURSE' || upper === 'DARK') cls = 'font-bold text-[#4a1c63]';
    } else {
      if (upper === 'FROST' || upper === 'FREEZE' || upper === 'CHILL') cls = 'font-bold text-sky-300';
      else if (upper === 'POISON' || upper === 'TOXIN' || upper === 'HEAL') cls = 'font-bold text-emerald-300';
      else if (upper === 'LIGHTNING' || upper === 'SHOCK') cls = 'font-bold text-yellow-200';
      else if (upper === 'VOID' || upper === 'SHADOW' || upper === 'CURSE' || upper === 'DARK') cls = 'font-bold text-purple-300';
      else if (upper === 'FIRE' || upper === 'BURN' || upper === 'SLAY' || upper === 'EXECUTION') cls = 'font-bold text-orange-300';
      else if (upper === 'SHIELD' || upper === 'ARMOR' || upper === 'GUARD' || upper === 'TAUNT') cls = 'font-bold text-cyan-200';
    }
    parts.push(
      <span key={`kw-${keyCounter++}`} className={cls}>
        {match}
      </span>
    );
    lastIndex = offset + match.length;
    return match;
  });

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}
