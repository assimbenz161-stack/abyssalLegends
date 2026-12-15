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
  clampAttackSmoothness,
  clampAttackSpeed,
  MALAKOR_ATTACK_RGBA_SHEET_URL,
  MALAKOR_SUMMON_RGBA_SHEET_URL,
  TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
  TERRABANE_ATTACK_RGBA_SHEET_URL,
  TERRABANE_SUMMON_RGBA_SHEET_URL,
  TERRABANE_XXV_BREAKOUT_ID,
  TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
} from '../game/attackSequences';

const SEQUENCE_IMAGE_CACHE = new Map<string, HTMLImageElement>();

export function preloadSequenceImage(url: string | null | undefined): HTMLImageElement | null {
  if (!url || typeof Image === 'undefined') return null;
  const cached = SEQUENCE_IMAGE_CACHE.get(url);
  if (cached) return cached;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  SEQUENCE_IMAGE_CACHE.set(url, img);
  return img;
}

if (typeof window !== 'undefined') {
  [
    TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
    TERRABANE_ATTACK_RGBA_SHEET_URL,
    TERRABANE_SUMMON_RGBA_SHEET_URL,
    TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
    MALAKOR_ATTACK_RGBA_SHEET_URL,
    MALAKOR_SUMMON_RGBA_SHEET_URL,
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
  /** Optional stage 1-6 to freeze on (from the 6-frame sheet). When null/undefined, plays live 60fps video. */
  stageNumber?: number | null;
  paused?: boolean;
  replayKey?: number | string;
  showStageBadge?: boolean;
  /** Scales the overlay relative to the card container (default 1). */
  scale?: number;
  /** Per-card playback speed multiplier (0.25x - 3.0x). */
  speed?: number;
  /** Per-card frame-blending smoothness (0 - 100). */
  smoothness?: number;
  /** Custom horizontal RGBA/WebP sprite strip URL (from Movie Studio). */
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
  /** Viewport bounding rect of the host card for portal alignment over 3D rows. */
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

/** LVL 2 attacks are CSS composites of Extract Y battlefield textures (no sprite strip to slice). */
function isLvl2CompositeAttackId(id: ExtractYSequenceId): boolean {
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
  smoothness,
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
  const resolvedSmoothness = clampAttackSmoothness(
    smoothness ?? (isSummonMode ? 88 : isAbilityMode ? 85 : 75)
  );

  const isCustomSequence =
    sequenceId === 'custom-movie-gif' ||
    sequenceId === 'custom-movie-summon' ||
    sequenceId === 'custom-movie-ability';
  const stripUrl = isCustomSequence
    ? customStripUrl ?? null
    : activeSpec.rgbaStripUrl ?? customStripUrl ?? null;
  const resolvedAnimatedFallback = customWebpUrl ?? customGifUrl ?? null;
  const gifUrl = isCustomSequence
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
    stageNumber &&
    stageNumber >= 1 &&
    stageNumber <= activeSpec.stages.length
      ? activeSpec.stages[stageNumber - 1]
      : null;

  // If paused without an explicit stage, freeze cleanly on Stage 4 (Peak Emergence/Strike) or Stage 1
  const frozenStage =
    !isCustomSequence && paused
      ? activeStage ?? activeSpec.stages[3] ?? activeSpec.stages[0]
      : activeStage;

  const [playPhase, setPlayPhase] = useState(0);
  const [stripImg, setStripImg] = useState<HTMLImageElement | null>(() => {
    const cached = stripUrl ? SEQUENCE_IMAGE_CACHE.get(stripUrl) ?? null : null;
    return cached && cached.complete && cached.naturalWidth > 0 ? cached : null;
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  const isLvl2Composite = isLvl2CompositeAttackId(sequenceId);
  const useCanvasVideo = Boolean(stripImg && stripImg.naturalWidth > 0) && !isLvl2Composite;

  // Preload RGBA sprite strip from shared cache for instant frame-0 60fps video compositing
  useEffect(() => {
    if (!stripUrl || typeof Image === 'undefined') {
      setStripImg(null);
      return;
    }
    const existing = preloadSequenceImage(stripUrl);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      setStripImg(existing);
      return;
    }
    let cancelled = false;
    const img = existing ?? new Image();
    img.crossOrigin = 'anonymous';
    const onLoad = () => {
      if (!cancelled && img.naturalWidth > 0) setStripImg(img);
    };
    const onError = () => {
      if (!cancelled) setStripImg(null);
    };
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
    if (!img.src) img.src = stripUrl;
    return () => {
      cancelled = true;
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    };
  }, [stripUrl]);

  // Direct zero-rerender 60fps <canvas> loop when RGBA sprite strip is decoded,
  // falling back to React state only for LVL 2 CSS composite textures or unloaded CSS strips.
  useEffect(() => {
    if (sequenceId === 'none') {
      setPlayPhase(0);
      return;
    }

    if (useCanvasVideo) {
      const canvas = canvasRef.current;
      const img = stripImg;
      if (!canvas || !img || !img.naturalWidth || !img.naturalHeight) return;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas.getContext('2d');
      } catch {
        ctx = null;
      }
      if (!ctx) return;

      const srcCellW = img.naturalWidth / frameCount;
      const srcCellH = img.naturalHeight;
      const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      const targetW = Math.max(1, Math.round(canvas.clientWidth * dpr) || Math.round(srcCellW));
      const targetH = Math.max(1, Math.round(canvas.clientHeight * dpr) || Math.round(srcCellH));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const drawStage = (frameIdx: number, alpha: number, extraScale = 1, offsetY = 0) => {
        if (alpha <= 0.005 || !ctx) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const dw = targetW * extraScale;
        const dh = targetH * extraScale;
        const dx = (targetW - dw) * 0.5;
        const dy = (targetH - dh) * 0.5 + offsetY * targetH;
        ctx.drawImage(
          img,
          frameIdx * srcCellW,
          0,
          srcCellW,
          srcCellH,
          dx,
          dy,
          dw,
          dh
        );
        ctx.restore();
      };

      const drawPhase = (phase: number) => {
        if (!ctx) return;
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (frozenStage) {
          const idx = Math.max(0, Math.min(frameCount - 1, frozenStage.stageNumber - 1));
          drawStage(idx, 1, 1, 0);
          if (containerRef.current) containerRef.current.style.opacity = '1';
          return;
        }

        const span = loop ? frameCount : Math.max(1, frameCount - 1);
        const floatFrame = phase * span;
        const currIdx = Math.min(frameCount - 1, Math.floor(floatFrame));
        const nextIdx = loop
          ? (currIdx + 1) % frameCount
          : Math.min(frameCount - 1, currIdx + 1);
        const rawFrac = floatFrame - currIdx;

        let blendWeight = 0;
        if (resolvedSmoothness > 0 && currIdx !== nextIdx) {
          const windowRatio = 0.25 + (resolvedSmoothness / 100) * 0.75;
          const startThreshold = 1 - windowRatio;
          if (rawFrac > startThreshold) {
            const t = (rawFrac - startThreshold) / Math.max(0.01, windowRatio);
            blendWeight = t * t * (3 - 2 * t);
          }
        }

        const activeImpactPulse =
          floatFrame >= 1.5 && floatFrame <= 4.6
            ? Math.sin(((floatFrame - 1.5) / 3.1) * Math.PI)
            : 0;
        const isBreakoutStrike = sequenceId === 'terrabane-lvl1-xxv-breakout-strike';
        const kineticScale =
          resolvedSmoothness >= 40
            ? isSummonMode
              ? 0.96 + Math.min(1, phase * 1.15) * 0.04 + activeImpactPulse * 0.025
              : isBreakoutStrike
                ? 1 + activeImpactPulse * 0.13
                : 1 + activeImpactPulse * 0.028
            : 1;
        const kineticOffsetY =
          resolvedSmoothness >= 40 && isSummonMode
            ? (1 - Math.min(1, phase * 1.25)) * 0.022
            : isBreakoutStrike && resolvedSmoothness >= 40
              ? -activeImpactPulse * 0.045
              : 0;

        if (blendWeight > 0 && currIdx !== nextIdx) {
          const incomingA = Math.pow(blendWeight, 0.72);
          const outgoingA = 1 - Math.pow(blendWeight, 1.8);
          drawStage(currIdx, outgoingA, kineticScale, kineticOffsetY);
          drawStage(nextIdx, incomingA, kineticScale, kineticOffsetY);
        } else {
          drawStage(currIdx, 1, kineticScale, kineticOffsetY);
        }

        if (resolvedSmoothness >= 50 && activeImpactPulse > 0.15) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = activeImpactPulse * (isAbilityMode ? 0.2 : 0.14);
          const glowFrame = blendWeight > 0.5 ? nextIdx : currIdx;
          ctx.drawImage(
            img,
            glowFrame * srcCellW,
            0,
            srcCellW,
            srcCellH,
            0,
            0,
            targetW,
            targetH
          );
          ctx.restore();
        }

        if (containerRef.current) {
          const opacity =
            isSummonMode && !loop && !frozenStage && !paused && phase > 0.96
              ? Math.max(0, 1 - (phase - 0.96) / 0.04)
              : 1;
          containerRef.current.style.opacity = String(opacity);
        }
      };

      if (frozenStage || paused || frameCount <= 1) {
        drawPhase(0);
        return;
      }

      let rafId = 0;
      const startTs = performance.now();
      let crossedRevealThreshold = false;
      onPhaseChangeRef.current?.(0);
      drawPhase(0);

      const tick = (now: number) => {
        const elapsed = now - startTs;
        const phase = loop ? (elapsed % durationMs) / durationMs : Math.min(1, elapsed / durationMs);
        drawPhase(phase);
        if (!loop && !crossedRevealThreshold && phase >= 0.85) {
          crossedRevealThreshold = true;
          onPhaseChangeRef.current?.(phase);
        }
        if (loop || phase < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          onPhaseChangeRef.current?.(1);
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    if (frozenStage || paused || (!stripUrl && !isLvl2Composite) || (frameCount <= 1 && !isLvl2Composite)) {
      setPlayPhase(0);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();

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
  }, [
    sequenceId,
    frozenStage,
    paused,
    stripUrl,
    stripImg,
    useCanvasVideo,
    isLvl2Composite,
    frameCount,
    durationMs,
    loop,
    replayKey,
    resolvedSmoothness,
    isSummonMode,
    isAbilityMode,
  ]);

  if (sequenceId === 'none' || (!stripUrl && !gifUrl)) {
    return null;
  }

  const boxWidthPct = Math.round((propBoxWidthPct ?? activeSpec.boxWidthPct) * scale);
  const boxHeightPct = Math.round((propBoxHeightPct ?? activeSpec.boxHeightPct) * scale);
  const centerLeftPct = propCenterLeftPct ?? activeSpec.centerLeftPct;
  const centerTopPct = propCenterTopPct ?? activeSpec.centerTopPct;

  const span = loop ? frameCount : Math.max(1, frameCount - 1);
  const floatFrame = playPhase * span;
  const currIdx = Math.min(frameCount - 1, Math.floor(floatFrame));
  const nextIdx = loop
    ? (currIdx + 1) % frameCount
    : Math.min(frameCount - 1, currIdx + 1);
  const rawFrac = floatFrame - currIdx;
  let blendWeight = 0;
  if (!useCanvasVideo && resolvedSmoothness > 0 && currIdx !== nextIdx) {
    const windowRatio = 0.25 + (resolvedSmoothness / 100) * 0.75;
    const startThreshold = 1 - windowRatio;
    if (rawFrac > startThreshold) {
      const t = (rawFrac - startThreshold) / Math.max(0.01, windowRatio);
      blendWeight = t * t * (3 - 2 * t);
    }
  }

  const posForIndex = (idx: number) =>
    frameCount <= 1 ? '0% 0%' : `${(idx / (frameCount - 1)) * 100}% 0%`;
  const stripBgSize = `${frameCount * 100}% 100%`;

  const baseOpacity = blendWeight > 0 ? 1 - Math.pow(blendWeight, 2.2) : 1;
  const topOpacity = blendWeight > 0 ? Math.pow(blendWeight, 0.55) : 0;

  // On one-shot summon, keep full opacity until BattleCardTile finishes revealing, then softly crossfade at 0.96 -> 1.0
  const containerOpacity =
    !useCanvasVideo && isSummonMode && !loop && !frozenStage && !paused && playPhase > 0.96
      ? Math.max(0, 1 - (playPhase - 0.96) / 0.04)
      : 1;

  // Avoid ?play= cache-busting so browser never re-downloads or flickers cached GIF assets
  const gifSrc = gifUrl ?? null;

  const overlayContent = (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="card-attack-sequence-overlay"
      data-sequence-mode={isSummonMode ? 'summon' : isAbilityMode ? 'ability' : 'attack'}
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

        {useCanvasVideo ? (
          <canvas
            ref={canvasRef}
            className="w-full h-full block select-none"
          />
        ) : frozenStage && stripUrl ? (
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${stripUrl})`,
              backgroundSize: stripBgSize,
              backgroundPosition: frozenStage.rgbaStripPosition,
            }}
          />
        ) : isLvl2CompositeAttackId(sequenceId) ? (
          sequenceId === 'terrabane-lvl2-basalt-cleave' ? (
            // Attack B — Basalt Cleave Surge: rising vortex pillar + reverse lightning cleave + counter-rotating sparks.
            <div className="absolute inset-0 flex items-center justify-center overflow-visible pointer-events-none">
              <img
                src="/assets/vfx/extract_y/1_summoning_floor_circle.webp"
                alt=""
                className="absolute -bottom-4 w-[150%] max-w-none object-contain"
                style={{
                  filter: 'drop-shadow(0 0 16px #b45309) saturate(1.6)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.55,
                  transform: `scale(${1.15 - playPhase * 0.25})`,
                }}
              />
              <img
                src="/assets/vfx/extract_y/1_summoning_vortex_pillar.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain origin-bottom"
                style={{
                  filter: 'drop-shadow(0 0 22px #d97706) brightness(1.15)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.85,
                  transform: `scaleY(${0.7 + playPhase * 0.45}) scaleX(${1 - playPhase * 0.15})`,
                }}
              />
              <img
                src="/assets/vfx/extract_y/2_ability_lightning_burst.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 0 24px #f59e0b) brightness(1.3)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.95,
                  transform: `scale(${1 + playPhase * 0.2}) rotate(${24 - playPhase * 48}deg)`,
                }}
              />
              <img
                src="/assets/vfx/extract_y/6_impact_sparks_rim.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 0 14px #fbbf24)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.75,
                  transform: `scale(${1 + playPhase * 0.3}) rotate(${-playPhase * 120}deg)`,
                }}
              />
            </div>
          ) : (
            // Attack A — Monolith Quake Slam (legacy Fury Strike recipe): expanding floor ring + plasma slash + sparks + embers.
            <div className="absolute inset-0 flex items-center justify-center overflow-visible pointer-events-none">
              <img
                src="/assets/vfx/extract_y/1_summoning_floor_circle.webp"
                alt=""
                className="absolute -bottom-4 w-[160%] max-w-none object-contain"
                style={{
                  filter: 'drop-shadow(0 0 18px #d97706) saturate(1.8)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.85,
                  transform: `scale(${0.9 + playPhase * 0.3})`,
                }}
              />
              <img
                src="/assets/vfx/extract_y/6_impact_plasma_slash.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 0 24px #f59e0b) brightness(1.2)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.95,
                  transform: `scale(${1 + playPhase * 0.25}) rotate(${-15 + playPhase * 30}deg)`,
                }}
              />
              <img
                src="/assets/vfx/extract_y/6_impact_sparks_rim.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 0 14px #fbbf24)',
                  opacity: Math.sin(playPhase * Math.PI) * 0.8,
                  transform: `scale(${1 + playPhase * 0.4}) rotate(${playPhase * 60}deg)`,
                }}
              />
              {sequenceId === 'terrabane-lvl2-monolith-quake' && (
                <img
                  src="/assets/vfx/extract_y/3_death_shatter_embers.webp"
                  alt=""
                  className="absolute inset-0 w-full h-full object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 12px #f97316)',
                    opacity: Math.sin(playPhase * Math.PI) * 0.7 * (1 - playPhase * 0.4),
                    transform: `translateY(${-playPhase * 18}%) scale(${1 + playPhase * 0.15})`,
                  }}
                />
              )}
            </div>
          )
        ) : frozenStage && activeSpec.sheetUrl ? (
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${activeSpec.sheetUrl})`,
              backgroundSize: frozenStage.bgSize,
              backgroundPosition: frozenStage.bgPosition,
            }}
          />
        ) : stripUrl ? (
          <>
            <div
              className="absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url(${stripUrl})`,
                backgroundSize: stripBgSize,
                backgroundPosition: posForIndex(currIdx),
                opacity: baseOpacity,
              }}
            />
            {topOpacity > 0.01 && (
              <div
                className="absolute inset-0 bg-no-repeat"
                style={{
                  backgroundImage: `url(${stripUrl})`,
                  backgroundSize: stripBgSize,
                  backgroundPosition: posForIndex(nextIdx),
                  opacity: topOpacity,
                }}
              />
            )}
          </>
        ) : gifSrc ? (
          <img
            key={String(replayKey ?? 'loop')}
            src={gifSrc}
            alt=""
            draggable={false}
            className="w-full h-full object-contain select-none"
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
