import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import type { CardData, SummonArtId } from '../types/game';
import { BattleCardTile } from './BattleCardTile';
import { BattleVfxCanvas, type BattleVfxHandle } from './BattleVfxCanvas';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { resolveCardSummonPlayback } from '../game/attackSequences';
import {
  SummoningVfxOverlay,
  useBattlefieldVfxConfig,
} from './BattlefieldVfxShowcaseEffects';
import { preloadExtractYVfxTextures } from '../game/battlefieldVfxExtractY';

interface SummonPreviewModalProps {
  card: CardData;
  summonArtId?: SummonArtId;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

type SummonPhase = 'portal' | 'summon' | 'settled';

export const SummonPreviewModal: React.FC<SummonPreviewModalProps> = ({
  card,
  cachedArtMap,
  onClose,
}) => {
  const [animTriggerToken, setAnimTriggerToken] = useState(0);
  const [summonPhase, setSummonPhase] = useState<SummonPhase>('portal');
  const [arenaShake, setArenaShake] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const vfxConfig = useBattlefieldVfxConfig();
  const summonVfx = vfxConfig['summoning-effect'];

  const colors = useMemo(
    () => ({
      color: summonVfx.primaryColor || '#f97316',
      secondary: summonVfx.secondaryColor || '#fde047',
    }),
    [summonVfx.primaryColor, summonVfx.secondaryColor]
  );

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const getSlotCenter = () => {
    const slotEl = slotRef.current;
    const stageEl = stageRef.current;
    if (!slotEl || !stageEl) return null;
    const slotRect = slotEl.getBoundingClientRect();
    const stageRect = stageEl.getBoundingClientRect();
    return {
      cx: slotRect.left - stageRect.left + slotRect.width * 0.5,
      cy: slotRect.top - stageRect.top + slotRect.height * 0.5,
    };
  };

  const summonPlayback = useMemo(() => resolveCardSummonPlayback(card), [card]);
  const hasExtractYSummon = summonPlayback.sequenceId !== 'none';

  useEffect(() => {
    preloadExtractYVfxTextures();
  }, []);

  const playSummonAnimation = useCallback(() => {
    clearTimers();
    setAnimTriggerToken((t) => t + 1);
    setSummonPhase(hasExtractYSummon ? 'summon' : 'portal');
    setArenaShake(false);

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    if (hasExtractYSummon) {
      const impactAt = Math.round(summonPlayback.durationMs * 0.65);
      schedule(() => {
        const pos = getSlotCenter();
        if (pos && vfxRef.current) {
          soundEngine.playCardSlam();
          vfxRef.current.spawnShockwave(pos.cx, pos.cy, colors.color);
        }
        setArenaShake(true);
        schedule(() => setArenaShake(false), 320);
      }, impactAt);

      schedule(() => {
        setSummonPhase('settled');
      }, summonPlayback.durationMs + 80);
      return;
    }

    // Phase 1: Extract Y floor portal opens, then Phase 2 materializes the unit
    schedule(() => {
      setSummonPhase('summon');
      const pos = getSlotCenter();
      if (pos && vfxRef.current) {
        soundEngine.playCardSlam();
        vfxRef.current.spawnShockwave(pos.cx, pos.cy, colors.color);
      }
      setArenaShake(true);
      schedule(() => setArenaShake(false), 320);
    }, 340);

    schedule(() => {
      setSummonPhase('settled');
    }, 1750);
  }, [clearTimers, colors.color, hasExtractYSummon, summonPlayback.durationMs]);

  useEffect(() => {
    playSummonAnimation();
    const loopDelay = hasExtractYSummon ? Math.max(3200, summonPlayback.durationMs + 1400) : 3200;
    const interval = window.setInterval(() => {
      playSummonAnimation();
    }, loopDelay);
    return () => {
      window.clearInterval(interval);
      clearTimers();
    };
  }, [playSummonAnimation, clearTimers, hasExtractYSummon, summonPlayback.durationMs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const arenaBg = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;
  const cardVisible = summonPhase !== 'portal';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label="Summon preview: Extract Y"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[540px] fantasy-panel rounded-xl p-4 sm:p-5 text-[#f3ead8] shadow-[0_24px_70px_rgba(0,0,0,0.95)] border border-[#7c613d]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5cf87]">
                SUMMONING ART PREVIEW
              </h3>
              <span
                className="px-2 py-0.5 rounded border font-display text-[10px] font-bold tracking-wider text-amber-100"
                style={{ backgroundColor: `${colors.color}33`, borderColor: colors.color }}
              >
                {hasExtractYSummon ? 'EXTRACT Y · XXV' : 'EXTRACT Y'}
              </span>
            </div>
            <p className="text-[11px] text-[#cbb89a] mt-0.5">
              <strong className="text-amber-200">{card.name}</strong> emerging from empty battlefield slot ·{' '}
              <span className="text-amber-300 font-semibold">
                {summonPhase === 'portal'
                  ? 'Opening Rift...'
                  : summonPhase === 'summon'
                  ? 'Summoning Unit!'
                  : 'Bound to Slot'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summon preview"
            className="w-7 h-7 rounded bg-[#99382f] hover:bg-[#b54238] text-white flex items-center justify-center font-bold cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mini Battlefield Stage */}
        <div
          ref={stageRef}
          data-testid="summon-preview-stage"
          className={`relative w-full h-[380px] sm:h-[410px] rounded-xl overflow-hidden border border-[#6a5233] bg-[#0b090d] shadow-inner select-none flex flex-col justify-between p-4 sm:p-6 ${
            arenaShake ? 'animate-arena-shake' : ''
          }`}
        >
          <img
            src={arenaBg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-70 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#0d0a12]/30 to-black/75"
          />

          {/* Top Opponent Slots Row */}
          <div className="relative z-10 grid grid-cols-3 items-center justify-items-center gap-3 pt-1">
            {[0, 1, 2].map((i) => (
              <div
                key={`top-slot-${i}`}
                className="w-[84px] h-[114px] sm:w-[94px] sm:h-[126px] rounded-xl border border-[#7c613d]/55 bg-[#120e0a]/60 flex items-center justify-center opacity-75"
              >
                <span className="w-8 h-8 rounded-full border border-[#7c613d]/50 flex items-center justify-center">
                  <span className="w-2.5 h-2.5 rotate-45 bg-[#7c613d]/55" />
                </span>
              </div>
            ))}
          </div>

          {/* Center Battlefield Seam */}
          <div aria-hidden="true" className="relative z-10 w-full flex items-center justify-center">
            <div
              className="w-full h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(168,125,68,0.65) 50%, transparent 100%)',
              }}
            />
          </div>

          {/* Player Summon Row */}
          <div className="relative z-10 grid grid-cols-3 items-center justify-items-center gap-3 pb-1">
            <div className="w-[88px] h-[120px] sm:w-[100px] sm:h-[134px] rounded-xl border border-[#7c613d]/60 bg-[#120e0a]/65 flex items-center justify-center opacity-80">
              <span className="w-8 h-8 rounded-full border border-[#7c613d]/50 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rotate-45 bg-[#7c613d]/55" />
              </span>
            </div>

            {/* Center animated summon slot */}
            <div
              ref={slotRef}
              className="relative flex items-center justify-center w-[98px] h-[134px] sm:w-[112px] sm:h-[150px]"
            >
              {/* Empty battlefield rune slot underneath */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-xl border border-[#9b7644]/75 bg-[#140f0b]/80 flex items-center justify-center shadow-inner"
              >
                <span
                  className="w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-300"
                  style={{
                    borderColor: summonPhase === 'portal' ? colors.color : 'rgba(155,118,68,0.55)',
                    boxShadow:
                      summonPhase === 'portal' ? `0 0 18px ${colors.color}` : undefined,
                  }}
                >
                  <span
                    className="w-3 h-3 rotate-45"
                    style={{
                      backgroundColor:
                        summonPhase === 'portal' ? colors.secondary : 'rgba(155,118,68,0.55)',
                    }}
                  />
                </span>
              </div>

              {/* Extract Y Runic Floor Portal & Vortex overlay */}
              {!hasExtractYSummon && summonVfx.enabled && summonPhase !== 'settled' && (
                <SummoningVfxOverlay
                  key={`summon-extract-${animTriggerToken}`}
                  primaryColor={colors.color}
                  secondaryColor={colors.secondary}
                  intensity={summonVfx.intensity}
                  speed={summonVfx.speed}
                  mode="oneshot"
                />
              )}

              {/* Materializing Card keyed cleanly on animTriggerToken when summon fires */}
              {cardVisible && (
                <div
                  key={`card-${animTriggerToken}`}
                  className={`relative z-20 inline-flex ${
                    hasExtractYSummon ? '' : 'animate-summon-materialize'
                  }`}
                >
                  <BattleCardTile
                    card={card}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    cardScale={0.92}
                    currentHealth={card.health}
                    maxHealth={card.health}
                    animState={hasExtractYSummon && summonPhase === 'summon' ? 'summon' : 'idle'}
                    summonSequenceActive={hasExtractYSummon && summonPhase === 'summon'}
                    summonSequenceReplayKey={animTriggerToken}
                    ariaLabel={`Summon preview card ${card.name}`}
                  />
                </div>
              )}
            </div>

            <div className="w-[88px] h-[120px] sm:w-[100px] sm:h-[134px] rounded-xl border border-[#7c613d]/60 bg-[#120e0a]/65 flex items-center justify-center opacity-80">
              <span className="w-8 h-8 rounded-full border border-[#7c613d]/50 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rotate-45 bg-[#7c613d]/55" />
              </span>
            </div>
          </div>

          <BattleVfxCanvas ref={vfxRef} contained />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 mt-3">
          <span className="text-[11px] text-[#b5a58d]">
            Portal Art: <strong className="text-amber-200">Extract Y Sheet</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                playSummonAnimation();
              }}
              className="btn-bronze-stone px-3.5 py-1.5 rounded font-display text-xs font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              REPLAY
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-bronze-gold px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
