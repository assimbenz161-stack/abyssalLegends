import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import type {
  AttackArtId,
  CardData,
  CardWheelSlot,
  EffectModeId,
  VisualArtId,
  WheelEffectId,
} from '../types/game';
import { BattleCardTile } from './BattleCardTile';
import { BattleVfxCanvas, type BattleVfxHandle } from './BattleVfxCanvas';
import { CardScrollWheel } from './CardScrollWheel';
import {
  WHEEL_EFFECT_META,
  clampSlotDurationMs,
  getCardWheelSlots,
  modeIdToWheelEffect,
  resolveSlotValue,
  stepNonEmptyWheelSlot,
  visualArtOptionById,
} from '../game/effectVisuals';
import { attackArtSpec } from '../game/attackVisuals';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import {
  AbilityTriggerVfxOverlay,
  EffectImpactVfxOverlay,
  ScrollWheelInteractionVfxOverlay,
  TouchedByEffectVfxOverlay,
  useBattlefieldVfxConfig,
} from './BattlefieldVfxShowcaseEffects';
import { preloadExtractYVfxTextures } from '../game/battlefieldVfxExtractY';

interface EffectPreviewModalProps {
  card: CardData;
  /** Primary WheelEffectId (Draw, Heal, Shield, Burn, Curse, Overcharge, Strike). */
  effectId?: WheelEffectId;
  /** Legacy EffectModeId fallback. */
  modeId?: EffectModeId;
  /** Live 5-slot configuration so the wheel on the right of the card matches Forge Col 2/4. */
  slots?: CardWheelSlot[];
  /** Which of the 5 slots is being previewed (0..4). */
  activeSlotIndex?: number;
  /** Selected visual artwork overlay (works for any wheel ability). */
  visualArtId?: VisualArtId;
  /** Optional Attack / Cast VFX art associated with this ability. */
  attackArtId?: AttackArtId;
  /** When true, previews ability trigger without painting card aura art. */
  hideAura?: boolean;
  /** Trigger duration in ms (0.5s – 3.0s, or null for infinite). */
  durationMs?: number | null;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

const OFFENSIVE_EFFECTS = new Set<WheelEffectId>([
  'burn',
  'curse',
  'poison',
  'drain',
  'blood',
  'crit',
  'fury',
  'strike',
  'summon-burst',
]);

const PROTECTIVE_EFFECTS = new Set<WheelEffectId>([
  'shield',
  'thorns',
  'heal',
  'summon-bless',
]);

export const EffectPreviewModal: React.FC<EffectPreviewModalProps> = ({
  card,
  effectId,
  modeId,
  slots,
  activeSlotIndex,
  visualArtId,
  attackArtId,
  hideAura = false,
  durationMs,
  cachedArtMap,
  onClose,
}) => {
  const [animTriggerToken, setAnimTriggerToken] = useState(0);
  const [arenaShake, setArenaShake] = useState(false);
  const vfxConfig = useBattlefieldVfxConfig();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const timersRef = useRef<number[]>([]);

  const resolvedSlots = useMemo(
    () => (slots && slots.length === 5 ? slots : getCardWheelSlots(card)),
    [slots, card]
  );

  const fallbackEffectId = effectId ?? modeIdToWheelEffect(modeId);
  const [previewSlotIdx, setPreviewSlotIdx] = useState<number>(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      return activeSlotIndex;
    }
    const initial = resolvedSlots.findIndex(
      (s) => s.enabled && s.effectId === fallbackEffectId
    );
    return initial >= 0 ? initial : 0;
  });

  useEffect(() => {
    preloadExtractYVfxTextures();
  }, []);

  useEffect(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      setPreviewSlotIdx(activeSlotIndex);
    }
  }, [activeSlotIndex]);

  const activeSlotObj = resolvedSlots[previewSlotIdx];
  const resolvedEffectId: WheelEffectId =
    activeSlotObj?.enabled && activeSlotObj.effectId
      ? activeSlotObj.effectId
      : fallbackEffectId;

  const effectMeta = WHEEL_EFFECT_META[resolvedEffectId];
  const resolvedWheelIndex = previewSlotIdx;

  const slotValue = resolveSlotValue(resolvedSlots[resolvedWheelIndex], resolvedEffectId);
  const bannerText = effectMeta.formatBannerText(slotValue);
  const detailLabel = effectMeta.formatShortDetail(slotValue);

  const effectiveDurationMs =
    durationMs === null
      ? null
      : clampSlotDurationMs(
          durationMs ?? resolvedSlots[resolvedWheelIndex]?.durationMs ?? 1500
        );
  const durationLabel =
    effectiveDurationMs === null
      ? '∞ INFINITE'
      : `${(effectiveDurationMs / 1000).toFixed(1)}s`;

  const chosenArtOption =
    visualArtId !== undefined ? visualArtOptionById(visualArtId) : null;

  const attackSpec =
    attackArtId && attackArtId !== 'element'
      ? attackArtSpec(attackArtId, card.element)
      : null;

  const stageGlowColor = attackSpec ? attackSpec.beamColor : effectMeta.color;

  const footerVisualLabel = hideAura
    ? 'Extract Y Trigger Only'
    : visualArtId !== undefined
    ? chosenArtOption?.label ?? 'EXTRACT Y'
    : 'EXTRACT Y';

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const playEffectAnimation = useCallback(() => {
    clearTimers();
    setAnimTriggerToken((t) => t + 1);
    setArenaShake(false);

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const triggerVfx = () => {
      const stageEl = stageRef.current;
      const slotEl = slotRef.current;
      if (!stageEl || !slotEl || !vfxRef.current) return;

      const stageRect = stageEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const cx = slotRect.left - stageRect.left + slotRect.width * 0.5;
      const cy = slotRect.top - stageRect.top + slotRect.height * 0.5;

      const color = attackSpec ? attackSpec.beamColor : effectMeta.color;
      const secondary = attackSpec ? attackSpec.beamSecondary : effectMeta.secondary;

      const vfxType =
        resolvedEffectId === 'heal' ||
        resolvedEffectId === 'shield' ||
        resolvedEffectId === 'thorns' ||
        resolvedEffectId === 'summon-bless'
          ? 'shield'
          : resolvedEffectId === 'overcharge' || resolvedEffectId === 'draw'
          ? 'lightning'
          : resolvedEffectId === 'curse' || resolvedEffectId === 'summon-burst'
          ? 'skull'
          : resolvedEffectId === 'poison'
          ? 'poison'
          : resolvedEffectId === 'drain'
          ? 'void'
          : resolvedEffectId === 'blood'
          ? 'blood'
          : resolvedEffectId === 'crit'
          ? 'slash'
          : 'flame';

      soundEngine.playAbility(
        attackSpec ? attackSpec.vfxType : vfxType,
        resolvedEffectId === 'overcharge' || resolvedEffectId === 'crit'
      );
      vfxRef.current.spawnShockwave(cx, cy, secondary);

      if (resolvedEffectId === 'curse' || resolvedEffectId === 'drain' || resolvedEffectId === 'summon-burst') {
        vfxRef.current.triggerBeam({
          fromX: cx,
          fromY: cy - 52,
          toX: cx,
          toY: cy,
          beamColor: color,
          beamSecondary: secondary,
          vfxType: resolvedEffectId === 'drain' ? 'void' : 'skull',
          spawnSkulls: true,
        });
      } else if (resolvedEffectId === 'overcharge') {
        vfxRef.current.triggerBeam({
          fromX: cx,
          fromY: cy - 95,
          toX: cx,
          toY: cy,
          beamColor: color,
          beamSecondary: secondary,
          vfxType: 'lightning',
          isCrit: true,
        });
      } else if (
        resolvedEffectId === 'burn' ||
        resolvedEffectId === 'fury' ||
        resolvedEffectId === 'poison' ||
        resolvedEffectId === 'blood'
      ) {
        vfxRef.current.triggerBeam({
          fromX: cx,
          fromY: cy - 82,
          toX: cx,
          toY: cy,
          beamColor: color,
          beamSecondary: secondary,
          vfxType:
            resolvedEffectId === 'poison'
              ? 'poison'
              : resolvedEffectId === 'blood'
              ? 'blood'
              : 'flame',
        });
      } else if (resolvedEffectId === 'crit' || resolvedEffectId === 'strike') {
        vfxRef.current.triggerBeam({
          fromX: cx - 50,
          fromY: cy - 60,
          toX: cx,
          toY: cy,
          beamColor: color,
          beamSecondary: secondary,
          vfxType: attackSpec ? attackSpec.vfxType : 'slash',
          isCrit: resolvedEffectId === 'crit',
        });
      }

      setArenaShake(true);
      schedule(() => setArenaShake(false), 260);
    };

    schedule(triggerVfx, 140);
  }, [clearTimers, effectMeta.color, effectMeta.secondary, resolvedEffectId, attackSpec]);

  useEffect(() => {
    playEffectAnimation();
    const repeatEvery = Math.max(2400, (effectiveDurationMs ?? 1500) + 1200);
    const interval = window.setInterval(() => {
      playEffectAnimation();
    }, repeatEvery);
    return () => {
      window.clearInterval(interval);
      clearTimers();
    };
  }, [playEffectAnimation, clearTimers, effectiveDurationMs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const arenaBg = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;
  const isOffensive = OFFENSIVE_EFFECTS.has(resolvedEffectId);
  const isProtective = PROTECTIVE_EFFECTS.has(resolvedEffectId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/82 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Effect preview: ${effectMeta.label}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[560px] fantasy-panel rounded-xl p-4 sm:p-5 text-[#f3ead8] shadow-[0_24px_70px_rgba(0,0,0,0.95)] border border-[#8e6f43]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5cf87]">
                EFFECT TRIGGER PREVIEW
              </h3>
              <span className="px-2.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/45 font-display text-[10px] font-bold tracking-wider text-amber-200 uppercase">
                {effectMeta.modeTitle}
              </span>
            </div>
            <p className="text-[11px] text-[#cbb89a] mt-0.5">
              <strong className="text-amber-200">{card.name}</strong> executing{' '}
              <strong className="text-amber-300">
                {effectMeta.label} ({detailLabel})
              </strong>{' '}
              · DURATION:{' '}
              <span className="text-[#f3ead8] font-semibold">{durationLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close effect preview"
            className="w-7 h-7 rounded bg-[#99382f] hover:bg-[#b54238] text-white flex items-center justify-center font-bold cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cavern Preview Stage */}
        <div
          ref={stageRef}
          data-testid="effect-preview-stage"
          onWheel={(e) => {
            if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
            e.preventDefault();
            const next = stepNonEmptyWheelSlot(
              resolvedSlots,
              resolvedWheelIndex,
              e.deltaY >= 0 ? 1 : -1
            );
            if (next !== resolvedWheelIndex) {
              soundEngine.playClick();
              setPreviewSlotIdx(next);
              playEffectAnimation();
            }
          }}
          className={`relative w-full h-[390px] sm:h-[420px] rounded-xl overflow-hidden border border-[#6a5233] bg-[#0b090d] shadow-inner select-none flex items-center justify-center ${
            arenaShake ? 'animate-arena-shake' : ''
          }`}
        >
          <img
            src={arenaBg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#0d0a12]/25 to-black/75"
          />

          {/* Centered Card + Attached Scroll Wheel + Extract Y Overlays */}
          <div ref={slotRef} className="relative z-10 flex items-center justify-center mt-10">
            <div className="relative inline-flex items-center">
              <div
                className="relative rounded-t-[26px] rounded-b-[12px] p-[2px]"
                style={{
                  boxShadow: `0 0 18px ${stageGlowColor}66`,
                }}
              >
                {vfxConfig['scroll-wheel-interaction'].enabled && (
                  <ScrollWheelInteractionVfxOverlay
                    key={`wheel-vfx-${animTriggerToken}-${resolvedWheelIndex}`}
                    primaryColor={vfxConfig['scroll-wheel-interaction'].primaryColor}
                    secondaryColor={vfxConfig['scroll-wheel-interaction'].secondaryColor}
                    intensity={vfxConfig['scroll-wheel-interaction'].intensity}
                    speed={vfxConfig['scroll-wheel-interaction'].speed}
                    selectedIndex={resolvedWheelIndex}
                  />
                )}

                {!hideAura && isProtective && vfxConfig['touched-by-effect'].enabled && (
                  <TouchedByEffectVfxOverlay
                    key={`touched-vfx-${animTriggerToken}-${resolvedEffectId}`}
                    primaryColor={effectMeta.color}
                    secondaryColor={effectMeta.secondary}
                    intensity={vfxConfig['touched-by-effect'].intensity}
                    speed={vfxConfig['touched-by-effect'].speed}
                    mode="oneshot"
                  />
                )}

                {vfxConfig['ability-trigger-effect'].enabled && (
                  <AbilityTriggerVfxOverlay
                    key={`ability-${animTriggerToken}-${resolvedEffectId}`}
                    primaryColor={effectMeta.color}
                    secondaryColor={effectMeta.secondary}
                    intensity={Math.min(115, vfxConfig['ability-trigger-effect'].intensity)}
                    speed={vfxConfig['ability-trigger-effect'].speed}
                    bannerTitle={bannerText}
                    showBanner
                    mode="oneshot"
                  />
                )}

                {!hideAura && isOffensive && vfxConfig['effect-impact'].enabled && (
                  <EffectImpactVfxOverlay
                    key={`impact-${animTriggerToken}-${resolvedEffectId}`}
                    primaryColor={effectMeta.color}
                    secondaryColor={effectMeta.secondary}
                    intensity={vfxConfig['effect-impact'].intensity}
                    speed={vfxConfig['effect-impact'].speed}
                    mode="oneshot"
                  />
                )}

                <BattleCardTile
                  card={card}
                  cachedArtMap={cachedArtMap}
                  variant="board"
                  cardScale={1.2}
                  currentHealth={card.health}
                  maxHealth={card.health}
                  ariaLabel={`Preview card ${card.name}`}
                />
              </div>

              {/* 5-Slot Scroll Wheel attached directly to the right edge of the card */}
              <CardScrollWheel
                selectedIndex={resolvedWheelIndex}
                slots={resolvedSlots}
                shape={card.wheelShape ?? 'octagon'}
                showRuneHalo={false}
                haloColor={effectMeta.glow}
                inline
                compact
                interactive
                onSelectSlot={(idx) => {
                  soundEngine.playClick();
                  setPreviewSlotIdx(idx);
                  playEffectAnimation();
                }}
              />
            </div>
          </div>

          <BattleVfxCanvas ref={vfxRef} contained />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 mt-3.5">
          <span className="text-[11px] text-[#b5a58d]">
            Visual Art: <strong className="text-amber-200">{footerVisualLabel}</strong> ·{' '}
            <span className="text-amber-300/90">DURATION: {durationLabel}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                playEffectAnimation();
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
