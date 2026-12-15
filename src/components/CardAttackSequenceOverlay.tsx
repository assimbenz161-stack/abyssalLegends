import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  CardAbilitySequenceId,
  CardAttackSequenceId,
  CardSummonSequenceId,
} from '../types/game';
import {
  cardAbilitySequenceSpec,
  cardAttackSequenceSpec,
  cardSummonSequenceSpec,
  clampAttackSpeed,
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_SUMMON_GIF_URL,
  TERRABANE_ABILITY_DRAW_GIF_URL,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_XXV_BREAKOUT_GIF_URL,
  TERRABANE_XXV_BREAKOUT_ID,
} from '../game/attackSequences';

const WEBP_PRELOAD_CACHE = new Map<string, HTMLImageElement>();

export function preloadSequenceImage(url: string | null | undefined): HTMLImageElement | null {
  if (!url || typeof Image === 'undefined') return null;
  const cached = WEBP_PRELOAD_CACHE.get(url);
  if (cached) return cached;
  const img = new Image();
  img.src = url;
  WEBP_PRELOAD_CACHE.set(url, img);
  return img;
}

if (typeof window !== 'undefined') {
  [
    TERRABANE_XXV_BREAKOUT_GIF_URL,
    TERRABANE_ATTACK_GIF_URL,
    TERRABANE_SUMMON_GIF_URL,
    TERRABANE_ABILITY_DRAW_GIF_URL,
    MALAKOR_ATTACK_GIF_URL,
    MALAKOR_SUMMON_GIF_URL,
  ].forEach((url) => {
    preloadSequenceImage(url);
  });
}

export type ExtractYSequenceId =
  | CardAttackSequenceId
  | CardSummonSequenceId
  | CardAbilitySequenceId;

interface CardAttackSequenceOverlayProps {
  sequenceId: ExtractYSequenceId;
  /** 'attack' uses attack sequence catalog; 'summon' uses summon catalog; 'ability' uses ability catalog. */
  mode?: 'attack' | 'summon' | 'ability';
  /** Optional stage 1-6 to freeze on (from the 6-frame sheet). When null/undefined, plays animated WebP. */
  stageNumber?: number | null;
  paused?: boolean;
  replayKey?: number | string;
  showStageBadge?: boolean;
  /** Scales the overlay relative to the card container (default 1). */
  scale?: number;
  /** Per-card playback speed multiplier (0.25x - 3.0x). */
  speed?: number;
  /** Per-card frame-blending smoothness (0 - 100), kept for API compatibility. */
  smoothness?: number;
  /** Custom horizontal RGBA/WebP sprite strip URL (used for frozen stage or legacy custom fallback). */
  customStripUrl?: string | null;
  /** Frame count inside customStripUrl. */
  customFrameCount?: number;
  /** Custom transparent Animated WebP URL (preferred over legacy GIF). */
  customWebpUrl?: string | null;
  /** Legacy fallback animated URL (accepts Animated WebP or GIF data URLs). */
  customGifUrl?: string | null;
  /** Optional custom overlay box width % (overrides sequence default). */
  boxWidthPct?: number;
  /** Optional custom overlay box height % (overrides sequence default). */
  boxHeightPct?: number;
  /** Optional custom horizontal center % (overrides sequence default). */
  centerLeftPct?: string;
  /** Optional custom vertical center % (overrides sequence default). */
  centerTopPct?: string;
  /** Loop continuously (Studio preview) vs play one-shot cycle (battle). */
  loop?: boolean;
  /** Optional callback fired with current play phase (0..1) during one-shot animation. */
  onPhaseChange?: (phase: number) => void;
  /** Notifies parent when the animated WebP image has loaded and is ready to display. */
  onReadyChange?: (ready: boolean) => void;
  /** Viewport bounding rect of the host card for portal alignment if requested. */
  anchorRect?: DOMRect | null;
  usePortal?: boolean;
}

function isBuiltInSummonId(
  id: ExtractYSequenceId
): id is 'terrabane-summon-rise' | 'malakor-summon-erupt' {
  return id === 'terrabane-summon-rise' || id === 'malakor-summon-erupt';
}

function isBuiltInAbilityId(id: ExtractYSequenceId): id is 'terrabane-ability-draw' {
  return id === 'terrabane-ability-draw';
}

function isBuiltInAttackId(
  id: ExtractYSequenceId
): id is
  | 'terrabane-hammer-strike'
  | 'terrabane-lvl1-xxv-breakout-strike'
  | 'terrabane-lvl2-monolith-quake'
  | 'terrabane-lvl2-basalt-cleave'
  | 'terrabane-lvl2-fury-strike'
  | 'malakor-caldera-strike' {
  return (
    id === 'terrabane-hammer-strike' ||
    id === 'terrabane-lvl1-xxv-breakout-strike' ||
    id === 'terrabane-lvl2-monolith-quake' ||
    id === 'terrabane-lvl2-basalt-cleave' ||
    id === 'terrabane-lvl2-fury-strike' ||
    id === 'malakor-caldera-strike'
  );
}

/** Legacy LVL 2 composite attacks have no animated WebP picture. */
function isLegacyCompositeAttackId(id: ExtractYSequenceId): boolean {
  return (
    id === 'terrabane-lvl2-monolith-quake' ||
    id === 'terrabane-lvl2-basalt-cleave' ||
    id === 'terrabane-lvl2-fury-strike'
  );
}

export const CardAttackSequenceOverlay: React.FC<CardAttackSequenceOverlayProps> = memo(function CardAttackSequenceOverlay(props) {
  const {
    sequenceId,
    mode = 'attack',
    stageNumber = null,
    paused = false,
    replayKey,
    showStageBadge = false,
    scale = 1,
    speed,
    customStripUrl,
    customFrameCount,
    customWebpUrl,
    customGifUrl,
    boxWidthPct: propBoxWidthPct,
    boxHeightPct: propBoxHeightPct,
    centerLeftPct: propCenterLeftPct,
    centerTopPct: propCenterTopPct,
    loop = false,
    onPhaseChange,
    onReadyChange,
    anchorRect = null,
    usePortal = false,
  } = props;

  const isSummonMode =
    mode === 'summon' || isBuiltInSummonId(sequenceId) || sequenceId === 'custom-movie-summon';
  const isAbilityMode =
    !isSummonMode &&
    (mode === 'ability' || isBuiltInAbilityId(sequenceId) || sequenceId === 'custom-movie-ability');
  const attackSpec = cardAttackSequenceSpec(
    isBuiltInAttackId(sequenceId) || sequenceId === 'custom-movie-gif' ? sequenceId : 'none'
  );
  const summonSpec = cardSummonSequenceSpec(
    isBuiltInSummonId(sequenceId) || sequenceId === 'custom-movie-summon' ? sequenceId : 'none'
  );
  const abilitySpec = cardAbilitySequenceSpec(
    isBuiltInAbilityId(sequenceId) || sequenceId === 'custom-movie-ability' ? sequenceId : 'none'
  );
  const activeSpec = isSummonMode ? summonSpec : isAbilityMode ? abilitySpec : attackSpec;

  const resolvedSpeed = clampAttackSpeed(speed);
  const isCustomSequence =
    sequenceId === 'custom-movie-gif' ||
    sequenceId === 'custom-movie-summon' ||
    sequenceId === 'custom-movie-ability';
  const isLegacyComposite = isLegacyCompositeAttackId(sequenceId);

  const stripUrl = isCustomSequence
    ? customStripUrl ?? null
    : activeSpec.rgbaStripUrl ?? customStripUrl ?? null;
  const resolvedAnimatedFallback = customWebpUrl ?? customGifUrl ?? null;
  const gifUrl = isLegacyComposite
    ? null
    : isCustomSequence
      ? resolvedAnimatedFallback
      : activeSpec.gifUrl ?? resolvedAnimatedFallback;
  const frameCount = isCustomSequence
    ? Math.max(1, Math.min(32, customFrameCount ?? 6))
    : Math.max(1, activeSpec.stages.length || 6);
  const baseDurationMs = isCustomSequence
    ? Math.max(640, frameCount * (isSummonMode ? 245 : isAbilityMode ? 240 : 220))
    : activeSpec.durationMs;
  const durationMs = Math.max(360, Math.round(baseDurationMs / resolvedSpeed));

  const activeStage =
    !isCustomSequence &&
    !isLegacyComposite &&
    stageNumber &&
    stageNumber >= 1 &&
    stageNumber <= activeSpec.stages.length
      ? activeSpec.stages[stageNumber - 1]
      : null;

  const frozenStage =
    !isCustomSequence && !isLegacyComposite && paused
      ? activeStage ?? activeSpec.stages[3] ?? activeSpec.stages[0]
      : activeStage;

  const [playPhase, setPlayPhase] = useState(0);
  const [webpReady, setWebpReady] = useState(() => {
    if (!gifUrl) return false;
    if (gifUrl.startsWith('data:')) return true;
    const cached = WEBP_PRELOAD_CACHE.get(gifUrl);
    return Boolean(cached && cached.complete && cached.naturalWidth > 0);
  });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;
  const onReadyChangeRef = useRef(onReadyChange);
  onReadyChangeRef.current = onReadyChange;

  const canRenderCustomStripFallback = Boolean(!gifUrl && isCustomSequence && stripUrl && !isLegacyComposite);
  const hasPlayableVisual = Boolean(gifUrl || frozenStage || canRenderCustomStripFallback);

  useEffect(() => {
    if (!gifUrl) {
      setWebpReady(false);
      onReadyChangeRef.current?.(false);
      return;
    }
    if (gifUrl.startsWith('data:')) {
      setWebpReady(true);
      onReadyChangeRef.current?.(true);
      return;
    }
    const existing = preloadSequenceImage(gifUrl);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      setWebpReady(true);
      onReadyChangeRef.current?.(true);
      return;
    }
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setWebpReady(true);
      onReadyChangeRef.current?.(true);
      return;
    }
    setWebpReady(false);
    onReadyChangeRef.current?.(false);
  }, [gifUrl, replayKey]);

  useEffect(() => {
    if (sequenceId === 'none' || !hasPlayableVisual) {
      setPlayPhase(0);
      return;
    }

    if (frozenStage || paused) {
      setPlayPhase(0);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    onPhaseChangeRef.current?.(0);

    const tick = (now: number) => {
      const elapsed = now - startTs;
      if (loop) {
        const cyc = (elapsed % durationMs) / durationMs;
        setPlayPhase(cyc);
        onPhaseChangeRef.current?.(cyc);
        rafId = requestAnimationFrame(tick);
      } else {
        const clamped = Math.min(1, elapsed / durationMs);
        setPlayPhase(clamped);
        onPhaseChangeRef.current?.(clamped);
        if (clamped < 1) {
          rafId = requestAnimationFrame(tick);
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [sequenceId, hasPlayableVisual, frozenStage, paused, durationMs, loop, replayKey]);

  if (sequenceId === 'none' || !hasPlayableVisual) {
    return null;
  }

  const boxWidthPct = Math.round((propBoxWidthPct ?? activeSpec.boxWidthPct) * scale);
  const boxHeightPct = Math.round((propBoxHeightPct ?? activeSpec.boxHeightPct) * scale);
  const centerLeftPct = propCenterLeftPct ?? activeSpec.centerLeftPct;
  const centerTopPct = propCenterTopPct ?? activeSpec.centerTopPct;

  const span = loop ? frameCount : Math.max(1, frameCount - 1);
  const currIdx = Math.min(frameCount - 1, Math.floor(playPhase * span));
  const posForIndex = (idx: number) =>
    frameCount <= 1 ? '0% 0%' : `${(idx / (frameCount - 1)) * 100}% 0%`;
  const stripBgSize = `${frameCount * 100}% 100%`;

  // On one-shot summon, softly crossfade the WebP out at 0.96 -> 1.0 as the static card reveals underneath
  const containerOpacity =
    isSummonMode && !loop && !frozenStage && !paused && playPhase > 0.96
      ? Math.max(0, 1 - (playPhase - 0.96) / 0.04)
      : 1;

  const overlayContent = (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="card-attack-sequence-overlay"
      data-sequence-mode={isSummonMode ? 'summon' : isAbilityMode ? 'ability' : 'attack'}
      data-webp-ready={webpReady ? 'true' : 'false'}
      className="pointer-events-none absolute z-50 flex items-center justify-center"
      style={{
        left: centerLeftPct,
        top: centerTopPct,
        width: `${boxWidthPct}%`,
        height: `${boxHeightPct}%`,
        transform: 'translate(-50%, -50%)',
        opacity: containerOpacity,
      }}
    >
      <div className="relative w-full h-full">
        {frozenStage && (
          <span
            data-testid={`attack-seq-stage-${frozenStage.stageNumber}`}
            className="sr-only"
          >
            {frozenStage.stageTitle}
          </span>
        )}

        {frozenStage && stripUrl ? (
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${stripUrl})`,
              backgroundSize: stripBgSize,
              backgroundPosition: frozenStage.rgbaStripPosition,
            }}
          />
        ) : frozenStage && activeSpec.sheetUrl ? (
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${activeSpec.sheetUrl})`,
              backgroundSize: frozenStage.bgSize,
              backgroundPosition: frozenStage.bgPosition,
            }}
          />
        ) : gifUrl ? (
          <img
            ref={imgRef}
            key={String(replayKey ?? 'loop')}
            src={gifUrl}
            alt=""
            draggable={false}
            onLoad={() => {
              setWebpReady(true);
              onReadyChangeRef.current?.(true);
            }}
            onError={() => {
              setWebpReady(false);
              onReadyChangeRef.current?.(false);
            }}
            className="w-full h-full object-contain select-none"
          />
        ) : canRenderCustomStripFallback ? (
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${stripUrl})`,
              backgroundSize: stripBgSize,
              backgroundPosition: posForIndex(currIdx),
            }}
          />
        ) : null}
      </div>

      {showStageBadge && frozenStage && (
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-black/90 border border-amber-400/70 font-display text-[9px] font-bold tracking-wider text-amber-200 whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.9)]">
          STAGE {frozenStage.stageNumber}: {frozenStage.stageTitle}
        </div>
      )}
    </div>
  );

  if (usePortal && anchorRect && typeof document !== 'undefined') {
    return createPortal(
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: `${anchorRect.left}px`,
          top: `${anchorRect.top}px`,
          width: `${anchorRect.width}px`,
          height: `${anchorRect.height}px`,
          pointerEvents: 'none',
          zIndex: 9998,
        }}
      >
        {overlayContent}
      </div>,
      document.body
    );
  }

  return overlayContent;
});

interface AttackSequenceFrameThumbProps {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  sequenceId?: ExtractYSequenceId;
  className?: string;
}

export const AttackSequenceFrameThumb: React.FC<AttackSequenceFrameThumbProps> = ({
  stageNumber,
  sequenceId = TERRABANE_XXV_BREAKOUT_ID,
  className = '',
}) => {
  const isSummon = isBuiltInSummonId(sequenceId);
  const isAbility = isBuiltInAbilityId(sequenceId);
  const spec = isSummon
    ? cardSummonSequenceSpec(sequenceId)
    : isAbility
      ? cardAbilitySequenceSpec(sequenceId)
      : cardAttackSequenceSpec(
          sequenceId === 'none' ||
            sequenceId === 'custom-movie-gif' ||
            sequenceId === 'custom-movie-summon' ||
            sequenceId === 'custom-movie-ability'
            ? TERRABANE_XXV_BREAKOUT_ID
            : sequenceId
        );
  const stage = spec.stages[stageNumber - 1] ?? spec.stages[0];
  const stripUrl = spec.rgbaStripUrl ?? '';

  return (
    <div
      className={`relative overflow-hidden bg-[#14110f] bg-no-repeat ${className}`}
      style={{
        backgroundImage: stripUrl ? `url(${stripUrl})` : undefined,
        backgroundSize: `${Math.max(1, spec.stages.length || 6) * 100}% 100%`,
        backgroundPosition: stage?.rgbaStripPosition ?? '0% 0%',
      }}
    />
  );
};
