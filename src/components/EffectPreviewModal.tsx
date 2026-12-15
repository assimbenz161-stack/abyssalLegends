import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Shield, Skull, Sparkles, X } from 'lucide-react';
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
  visualArtOptionById,
} from '../game/effectVisuals';
import { attackArtSpec } from '../game/attackVisuals';
import { EffectAuraOverlay } from './EffectAuraOverlay';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import {
  AbilityTriggerVfxOverlay,
  useBattlefieldVfxConfig,
} from './BattlefieldVfxShowcaseEffects';
import { stepNonEmptyWheelSlot } from '../game/effectVisuals';
import { EXTRACT_Y_TEXTURE_URLS } from '../game/battlefieldVfxExtractY';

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
  /** When true (e.g. Core Principles -> Trigger Abilities), previews ability trigger without painting card aura art. */
  hideAura?: boolean;
  /** Trigger duration in ms (0.5s – 3.0s, or null for infinite). */
  durationMs?: number | null;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

const ORBIT_CARD_ANGLES = [-150, -90, -25, 32, 95, 148];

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

  const [previewSlotIdx, setPreviewSlotIdx] = useState<number>(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      return activeSlotIndex;
    }
    const initial = resolvedSlots.findIndex(
      (s) => s.enabled && s.effectId === resolvedEffectId
    );
    return initial >= 0 ? initial : 0;
  });

  useEffect(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      setPreviewSlotIdx(activeSlotIndex);
    }
  }, [activeSlotIndex]);

  const activeSlotObj = resolvedSlots[previewSlotIdx];
  const resolvedEffectId: WheelEffectId =
    activeSlotObj?.enabled && activeSlotObj.effectId
      ? activeSlotObj.effectId
      : effectId ?? modeIdToWheelEffect(modeId);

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

  // Aura overlay over the card (disabled when hideAura=true from Core Principles -> Trigger Abilities)
  const chosenArtOption =
    visualArtId !== undefined ? visualArtOptionById(visualArtId) : null;
  const aura = hideAura
    ? null
    : visualArtId !== undefined
    ? chosenArtOption?.aura
      ? { ...chosenArtOption.aura, art: chosenArtOption.gradient }
      : null
    : null;

  const attackSpec =
    attackArtId && attackArtId !== 'element'
      ? attackArtSpec(attackArtId, card.element)
      : null;

  const isFountainAura = !hideAura && visualArtId === 'life-fountain';
  const stageGlowColor = isFountainAura
    ? 'rgba(56, 189, 248, 0.92)'
    : aura
    ? aura.ring
    : attackSpec
    ? attackSpec.beamColor
    : effectMeta.glow;

  const footerVisualLabel = hideAura
    ? 'Ability Trigger Only (No Art)'
    : visualArtId !== undefined
    ? chosenArtOption?.label ?? 'NO VISUAL ARTWORK'
    : aura
    ? effectMeta.label
    : 'NO VISUAL ARTWORK';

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

      const color = isFountainAura
        ? '#38bdf8'
        : attackSpec
        ? attackSpec.beamColor
        : effectMeta.color;
      const secondary = isFountainAura
        ? '#e0f7ff'
        : attackSpec
        ? attackSpec.beamSecondary
        : effectMeta.secondary;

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
      vfxRef.current.spawnShockwave(cx, cy, isFountainAura ? '#38bdf8' : secondary);
      vfxRef.current.triggerChargeUp({ x: cx, y: cy, color, secondary });

      if (resolvedEffectId === 'draw') {
        vfxRef.current.spawnSummonPuff(
          cx,
          cy,
          '#38bdf8',
          isFountainAura ? '#e0f7ff' : '#fde68a'
        );
      } else if (resolvedEffectId === 'curse' || resolvedEffectId === 'drain' || resolvedEffectId === 'summon-burst') {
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
      } else if (resolvedEffectId === 'heal' || resolvedEffectId === 'summon-bless') {
        vfxRef.current.spawnSummonPuff(cx, cy, isFountainAura ? '#38bdf8' : color, secondary);
      } else if (resolvedEffectId === 'shield' || resolvedEffectId === 'thorns') {
        vfxRef.current.spawnSummonPuff(cx, cy, color, secondary);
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
      } else if (resolvedEffectId === 'burn' || resolvedEffectId === 'fury' || resolvedEffectId === 'poison' || resolvedEffectId === 'blood') {
        vfxRef.current.triggerBeam({
          fromX: cx,
          fromY: cy - 82,
          toX: cx,
          toY: cy,
          beamColor: color,
          beamSecondary: secondary,
          vfxType: resolvedEffectId === 'poison' ? 'poison' : resolvedEffectId === 'blood' ? 'blood' : 'flame',
        });
      } else {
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
      schedule(() => setArenaShake(false), 280);
    };

    schedule(triggerVfx, 140);
  }, [clearTimers, effectMeta.color, effectMeta.secondary, resolvedEffectId, isFountainAura, attackSpec]);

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

          {/* Radiant Ambient Stage Glow under Card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-[260px] h-[260px] rounded-full blur-2xl opacity-55"
            style={{
              background: `radial-gradient(circle, ${stageGlowColor} 0%, transparent 70%)`,
            }}
          />

          {/* Floating Banner Text + Extracted Crest Above Card */}
          <div
            key={`banner-${animTriggerToken}-${resolvedEffectId}`}
            className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center animate-draw-callout"
          >
            <span
              className="font-display text-lg sm:text-xl font-extrabold tracking-widest text-amber-100 whitespace-nowrap"
              style={{
                textShadow: `0 0 14px ${stageGlowColor}, 0 2px 6px rgba(0,0,0,0.95)`,
              }}
            >
              {bannerText}
            </span>
            <img
              src={EXTRACT_Y_TEXTURE_URLS.abilityBannerCrest}
              alt=""
              draggable={false}
              className="w-40 h-auto -mt-0.5 opacity-95 pointer-events-none select-none"
              style={{ filter: `drop-shadow(0 0 8px ${stageGlowColor})` }}
            />
          </div>

          {/* Centered Card + Attached Scroll Wheel + Orbiting Cards/Effect FX */}
          <div ref={slotRef} className="relative z-10 flex items-center justify-center mt-8">
            {/* Effect-specific orbiting / surrounding visuals */}
            {resolvedEffectId === 'draw' && (
              <div
                key={`orbit-${animTriggerToken}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
              >
                {/* Swirling cyan-gold arcane ring */}
                <div
                  className="absolute w-[248px] h-[248px] rounded-full border border-sky-300/45 shadow-[0_0_26px_rgba(56,189,248,0.45),inset_0_0_24px_rgba(251,191,36,0.28)] animate-orbit-ring"
                  style={{
                    background:
                      'radial-gradient(circle, transparent 58%, rgba(56,189,248,0.16) 72%, transparent 80%)',
                  }}
                >
                  {ORBIT_CARD_ANGLES.slice(0, Math.min(ORBIT_CARD_ANGLES.length, Math.max(1, slotValue))).map((deg, idx) => (
                    <div
                      key={deg}
                      className="absolute left-1/2 top-1/2"
                      style={{
                        transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-116px)`,
                      }}
                    >
                      <div className="animate-orbit-ring-counter">
                        <div
                          className="w-8 h-11 rounded-[4px] border border-amber-200/90 flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.85),0_0_10px_rgba(251,191,36,0.75)]"
                          style={{
                            transform: `rotate(${idx % 2 === 0 ? -12 : 14}deg)`,
                            background:
                              'linear-gradient(155deg, rgba(14,116,144,0.75) 0%, rgba(30,27,75,0.82) 55%, rgba(180,83,9,0.7) 100%)',
                          }}
                        >
                          <div className="w-5 h-7 rounded-[2px] border border-amber-300/70 flex items-center justify-center">
                            <span className="w-2 h-2 rotate-45 bg-amber-200/90 shadow-[0_0_6px_#fde047]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(resolvedEffectId === 'shield' || resolvedEffectId === 'thorns') && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-7 rounded-[22px] z-20 animate-shield-dome border-2 border-sky-300/85 shadow-[0_0_28px_rgba(59,130,246,0.65),inset_0_0_24px_rgba(147,197,253,0.35)] flex items-center justify-center"
              >
                <Shield className="w-12 h-12 text-sky-200/35" />
              </div>
            )}

            {resolvedEffectId === 'curse' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
              >
                <div className="animate-orbit-skull-a flex items-center justify-center w-9 h-9 rounded-full bg-purple-950/95 border border-purple-300 shadow-[0_0_18px_#c084fc]">
                  <Skull className="w-5 h-5 text-purple-200" />
                </div>
                <div className="animate-orbit-skull-b flex items-center justify-center w-9 h-9 rounded-full bg-purple-950/95 border border-purple-300 shadow-[0_0_18px_#c084fc]">
                  <Skull className="w-5 h-5 text-purple-200" />
                </div>
              </div>
            )}

            {resolvedEffectId === 'heal' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 z-20 overflow-hidden"
              >
                {[18, 38, 62, 82].map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="animate-ember-rise absolute bottom-3 w-[2.5px] h-4 opacity-80 bg-gradient-to-t from-emerald-400 via-emerald-200 to-transparent"
                    style={{ left: `${leftPct}%`, animationDelay: `${i * 0.3}s` }}
                  />
                ))}
              </div>
            )}

            {resolvedEffectId === 'burn' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 z-20 overflow-hidden"
              >
                {[15, 36, 54, 74, 88].map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="animate-ember-rise absolute bottom-3 w-[2.5px] h-4 opacity-80 bg-gradient-to-t from-orange-500 via-amber-300 to-transparent"
                    style={{ left: `${leftPct}%`, animationDelay: `${i * 0.28}s` }}
                  />
                ))}
              </div>
            )}

            <div className="relative inline-flex items-center">
              <div
                className="relative rounded-t-[26px] rounded-b-[12px] p-[2px]"
                style={{
                  boxShadow: hideAura
                    ? '0 0 18px rgba(217,119,6,0.28)'
                    : `0 0 22px ${stageGlowColor}`,
                }}
              >
                {vfxConfig['ability-trigger-effect'].enabled && (
                  <AbilityTriggerVfxOverlay
                    key={`ability-${animTriggerToken}-${resolvedEffectId}`}
                    primaryColor={effectMeta.color}
                    secondaryColor={effectMeta.secondary}
                    intensity={Math.min(115, vfxConfig['ability-trigger-effect'].intensity)}
                    speed={vfxConfig['ability-trigger-effect'].speed}
                    showBanner={false}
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
                {aura && (
                  <EffectAuraOverlay
                    key={`${resolvedEffectId}-${animTriggerToken}`}
                    aura={aura}
                    variant="board"
                  />
                )}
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
