import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import type {
  ActiveBoardTargetImpact,
  CardData,
  CardWheelSlot,
  TargetImpactConfig,
} from '../types/game';
import { BattleCardTile } from './BattleCardTile';
import { BattleVfxCanvas, type BattleVfxHandle } from './BattleVfxCanvas';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import {
  formatImpactSpeedLabel,
  targetImpactArtworkById,
  targetImpactEffectMeta,
} from '../game/targetImpactVisuals';
import { getCardWheelSlots } from '../game/effectVisuals';

interface TargetImpactPreviewModalProps {
  cards: CardData[];
  config: TargetImpactConfig;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

export const TargetImpactPreviewModal: React.FC<TargetImpactPreviewModalProps> = ({
  cards,
  config,
  cachedArtMap,
  onClose,
}) => {
  const attackerCard = useMemo(
    () => cards.find((c) => c.id === 'card-terrabane-lvl1') || cards[0],
    [cards]
  );

  const targetCard = useMemo(
    () =>
      cards.find((c) => c.id === 'card-malakor-lvl1' && c.id !== attackerCard?.id) ||
      cards.find((c) => c.id !== attackerCard?.id) ||
      attackerCard,
    [cards, attackerCard]
  );

  const effectMeta = useMemo(() => targetImpactEffectMeta(config.effectId), [config.effectId]);
  const artwork = useMemo(() => targetImpactArtworkById(config.artworkId), [config.artworkId]);

  const previewWheelSlots = useMemo<CardWheelSlot[]>(() => {
    const base = getCardWheelSlots(attackerCard);
    const hasMatch = base.some((s) => s.enabled && s.effectId === effectMeta.wheelEffectId);
    if (hasMatch) return base;
    return base.map((slot, idx) =>
      idx === 1
        ? {
            ...slot,
            effectId: effectMeta.wheelEffectId,
            enabled: true,
          }
        : slot
    );
  }, [attackerCard, effectMeta.wheelEffectId]);

  const activeWheelIdx = useMemo(() => {
    const found = previewWheelSlots.findIndex(
      (s) => s.enabled && s.effectId === effectMeta.wheelEffectId
    );
    return found >= 0 ? found : 1;
  }, [previewWheelSlots, effectMeta.wheelEffectId]);

  const previewImpact = useMemo<ActiveBoardTargetImpact | null>(() => {
    if (config.artworkId === 'none') return null;
    return {
      effectId: config.effectId,
      artworkId: config.artworkId,
      timing: config.timing,
      speed: config.speed,
      transparency: config.transparency,
      turnsRemaining: effectMeta.defaultTurns,
      tickDamage: effectMeta.defaultTickDamage,
      tickHeal: effectMeta.defaultTickHeal,
      sourceCardName: attackerCard?.name ?? 'TERRABANE LVL 1',
    };
  }, [config, effectMeta, attackerCard?.name]);

  const [isAttacking, setIsAttacking] = useState(false);
  const [isTargetHit, setIsTargetHit] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const attackerRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<HTMLDivElement | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const fireBeam = useCallback(() => {
    const stageEl = stageRef.current;
    const fromEl = attackerRef.current;
    const toEl = targetRef.current;
    if (!stageEl || !fromEl || !toEl || !vfxRef.current) return;

    const stageRect = stageEl.getBoundingClientRect();
    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();

    const fromX = fromRect.left - stageRect.left + fromRect.width * 0.55;
    const fromY = fromRect.top - stageRect.top + fromRect.height * 0.42;
    const toX = toRect.left - stageRect.left + toRect.width * 0.45;
    const toY = toRect.top - stageRect.top + toRect.height * 0.56;

    soundEngine.playAbility(effectMeta.vfxType, false);
    setIsAttacking(true);
    const tAtk = window.setTimeout(() => setIsAttacking(false), 360);
    timersRef.current.push(tAtk);

    vfxRef.current.spawnShockwave(fromX, fromY, artwork.primaryColor);
    vfxRef.current.triggerBeam({
      fromX,
      fromY,
      toX,
      toY,
      beamColor: artwork.primaryColor,
      beamSecondary: artwork.secondaryColor,
      vfxType: effectMeta.vfxType,
      isCrit: false,
      spawnSkulls: config.effectId === 'curse' || config.effectId === 'drain',
    });

    const tHit = window.setTimeout(() => {
      setIsTargetHit(true);
      vfxRef.current?.spawnShockwave(toX, toY, artwork.secondaryColor);
      const tEndHit = window.setTimeout(() => setIsTargetHit(false), 260);
      timersRef.current.push(tEndHit);
    }, 220);
    timersRef.current.push(tHit);
  }, [artwork.primaryColor, artwork.secondaryColor, config.effectId, effectMeta.vfxType]);

  const handleReplay = useCallback(() => {
    soundEngine.playClick();
    clearTimers();
    fireBeam();
  }, [clearTimers, fireBeam]);

  useEffect(() => {
    const startTimer = window.setTimeout(fireBeam, 180);
    const intervalMs = Math.max(1100, Math.round(2100 / Math.max(0.5, config.speed)));
    const loopId = window.setInterval(fireBeam, intervalMs);
    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(loopId);
      clearTimers();
    };
  }, [fireBeam, clearTimers, config.speed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const arenaBgSrc = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;

  if (!attackerCard || !targetCard) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="target-impact-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="fantasy-panel rounded-2xl w-full max-w-[720px] overflow-hidden border-2 border-[#a57b42] shadow-[0_24px_70px_rgba(0,0,0,0.95)]">
        {/* Header matching Screenshot 2 */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#4c3923] bg-[#16120f]/95 flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <h3
                id="target-impact-preview-title"
                className="font-display text-sm sm:text-base font-bold tracking-[0.12em] text-[#f5d28c]"
              >
                TARGET IMPACT PREVIEW
              </h3>
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded border text-[10px] font-display font-bold tracking-wider"
                style={{
                  borderColor: `${artwork.primaryColor}aa`,
                  backgroundColor: `${artwork.primaryColor}24`,
                  color: '#fde68a',
                }}
              >
                {effectMeta.badgeLabel}: {artwork.shortName.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#cbb89a] mt-1">
              <strong className="text-[#f3ead8]">{attackerCard.name}</strong> attacking{' '}
              <strong className="text-[#f3ead8]">{targetCard.name}</strong> with{' '}
              <strong className="text-amber-300">{artwork.shortName.toUpperCase()}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Target Impact Preview"
            className="w-7 h-7 rounded border border-rose-400/70 bg-rose-900/70 hover:bg-rose-800 text-rose-100 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Underground Cavern Stage */}
        <div
          ref={stageRef}
          className="relative w-full h-[360px] sm:h-[400px] overflow-hidden bg-[#0b0d12] border-b border-[#4c3923]"
        >
          <img
            src={arenaBgSrc}
            alt="Cavern Battle Arena"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 52% 48%, rgba(12,10,10,0.08) 0%, rgba(7,8,12,0.72) 100%)',
            }}
          />

          {/* Glowing arcane rune circle on the cavern stone floor */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 120"
            className="pointer-events-none absolute bottom-4 right-[10%] w-[260px] h-[120px] opacity-65"
          >
            <ellipse cx="130" cy="60" rx="112" ry="44" fill="none" stroke="#f59e0b" strokeWidth="1.5" opacity="0.55" />
            <ellipse cx="130" cy="60" rx="88" ry="33" fill="none" stroke="#fb923c" strokeWidth="1.1" strokeDasharray="8 6" opacity="0.7" />
            <ellipse cx="130" cy="60" rx="56" ry="20" fill="none" stroke="#fde047" strokeWidth="1" opacity="0.5" />
          </svg>

          {/* Bottom-Left Attacker Card + Scroll Wheel Indicator */}
          <div
            ref={attackerRef}
            className="absolute bottom-6 left-[12%] sm:left-[15%] z-20"
          >
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-[14px]"
                style={{
                  border: `1.5px solid ${artwork.primaryColor}`,
                  boxShadow: `0 0 22px ${artwork.primaryColor}`,
                  opacity: 0.72,
                }}
              />
              <BattleCardTile
                card={attackerCard}
                cachedArtMap={cachedArtMap}
                variant="hero"
                ownerSide="player"
                cardScale={1.06}
                animState={isAttacking ? 'lunge-up' : 'idle'}
                scrollWheelOpen
                scrollWheelIndex={activeWheelIdx}
                wheelSlots={previewWheelSlots}
                scrollWheelSide="right"
                activeWheelEffect={effectMeta.wheelEffectId}
              />
            </div>
          </div>

          {/* Top-Right Target Card engulfed in continuous Target Impact art */}
          <div
            ref={targetRef}
            className="absolute top-6 right-[14%] sm:right-[18%] z-20"
          >
            <div className="relative">
              <BattleCardTile
                card={targetCard}
                cachedArtMap={cachedArtMap}
                variant="hero"
                ownerSide="enemy"
                cardScale={1.06}
                animState={isTargetHit ? 'hit' : 'idle'}
                activeImpacts={previewImpact ? [previewImpact] : undefined}
                impactVariant="preview"
              />
            </div>
          </div>

          {/* Diagonal Fire/Effect Projectile Beam Layer */}
          <BattleVfxCanvas ref={vfxRef} contained />
        </div>

        {/* Footer matching Screenshot 2 */}
        <div className="px-4 sm:px-5 py-3 bg-[#15110e] flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] sm:text-xs text-[#c8b99f]">
            Visual Art:{' '}
            <strong className="text-[#f3ead8]">{artwork.shortName.toUpperCase()}</strong>
            {' · '}
            Speed:{' '}
            <strong className="text-[#f3ead8]">{formatImpactSpeedLabel(config.speed)}</strong>
            {' · '}
            Transparency:{' '}
            <strong className="text-[#f3ead8]">{config.transparency}%</strong>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={handleReplay}
              className="btn-bronze-stone px-3.5 py-1.5 rounded-lg font-display text-xs font-bold tracking-wider text-[#f3ead8] cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              REPLAY
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-bronze-gold px-4 py-1.5 rounded-lg font-display text-xs font-bold tracking-wider text-[#fdecc8] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
