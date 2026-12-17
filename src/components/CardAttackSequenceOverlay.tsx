import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  CardAbilitySequenceId,
  CardAttackSequenceId,
  CardSummonSequenceId,
} from '../types/game';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import {
  cardAbilitySequenceSpec,
  cardAttackSequenceSpec,
  cardSummonSequenceSpec,
  clampAttackSmoothness,
  clampAttackSpeed,
  DEFAULT_CARD_ABILITY_SMOOTHNESS,
  DEFAULT_CARD_ATTACK_SMOOTHNESS,
  DEFAULT_CARD_SUMMON_SMOOTHNESS,
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_ATTACK_RGBA_SHEET_URL,
  MALAKOR_SUMMON_GIF_URL,
  MALAKOR_SUMMON_RGBA_SHEET_URL,
  TERRABANE_ABILITY_DRAW_GIF_URL,
  TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_ATTACK_RGBA_SHEET_URL,
  TERRABANE_EXTRACT_Z1_GIF_URL,
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL,
  TERRABANE_EXTRACT_Z2_GIF_URL,
  TERRABANE_EXTRACT_Z2_ID,
  TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL,
  TERRABANE_LVL3_LOCATION_BG_URL,
  TERRABANE_LVL4_LOCATION_BG_URL,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_SUMMON_RGBA_SHEET_URL,
  TERRABANE_XXV_BREAKOUT_GIF_URL,
  TERRABANE_XXV_BREAKOUT_ID,
  TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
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
    TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
    TERRABANE_EXTRACT_Z1_GIF_URL,
    TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL,
    TERRABANE_EXTRACT_Z2_GIF_URL,
    TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL,
    TERRABANE_LVL3_LOCATION_BG_URL,
    TERRABANE_LVL4_LOCATION_BG_URL,
    TERRABANE_ATTACK_GIF_URL,
    TERRABANE_ATTACK_RGBA_SHEET_URL,
    TERRABANE_SUMMON_GIF_URL,
    TERRABANE_SUMMON_RGBA_SHEET_URL,
    TERRABANE_ABILITY_DRAW_GIF_URL,
    TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
    MALAKOR_ATTACK_GIF_URL,
    MALAKOR_ATTACK_RGBA_SHEET_URL,
    MALAKOR_SUMMON_GIF_URL,
    MALAKOR_SUMMON_RGBA_SHEET_URL,
    BUNDLED_ART_URLS.spellScrollUnrollStrip,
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
  /** Optional stage 1-6 to freeze on (from the 6-frame sheet). When null/undefined, plays animated sequence. */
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
  /** Custom horizontal RGBA/WebP sprite strip URL. */
  customStripUrl?: string | null;
  /** Frame count inside customStripUrl. */
  customFrameCount?: number;
  /** Custom transparent Animated WebP URL (fallback when strip unavailable). */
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
  /** Notifies parent when the animated sequence asset has loaded and is ready to display. */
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

function isBuiltInAbilityId(
  id: ExtractYSequenceId
): id is 'terrabane-ability-draw' | 'spell-scroll-unroll' {
  return id === 'terrabane-ability-draw' || id === 'spell-scroll-unroll';
}

function isBuiltInAttackId(
  id: ExtractYSequenceId
): id is
  | 'terrabane-hammer-strike'
  | 'terrabane-extract-z1-strike'
  | 'terrabane-extract-z2-strike'
  | 'terrabane-lvl1-xxv-breakout-strike'
  | 'terrabane-lvl2-monolith-quake'
  | 'terrabane-lvl2-basalt-cleave'
  | 'terrabane-lvl2-fury-strike'
  | 'malakor-caldera-strike' {
  return (
    id === 'terrabane-hammer-strike' ||
    id === 'terrabane-extract-z1-strike' ||
    id === 'terrabane-extract-z2-strike' ||
    id === 'terrabane-lvl1-xxv-breakout-strike' ||
    id === 'terrabane-lvl2-monolith-quake' ||
    id === 'terrabane-lvl2-basalt-cleave' ||
    id === 'terrabane-lvl2-fury-strike' ||
    id === 'malakor-caldera-strike'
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
  const resolvedSmoothness = clampAttackSmoothness(
    smoothness ??
      (isSummonMode
        ? DEFAULT_CARD_SUMMON_SMOOTHNESS
        : isAbilityMode
          ? DEFAULT_CARD_ABILITY_SMOOTHNESS
          : DEFAULT_CARD_ATTACK_SMOOTHNESS)
  );
  const isCustomSequence =
    sequenceId === 'custom-movie-gif' ||
    sequenceId === 'custom-movie-summon' ||
    sequenceId === 'custom-movie-ability';

  const stripUrl = isCustomSequence
    ? customStripUrl ?? null
    : customStripUrl ?? activeSpec.rgbaStripUrl ?? null;
  const resolvedAnimatedFallback = customWebpUrl ?? customGifUrl ?? null;
  const gifUrl = isCustomSequence
    ? resolvedAnimatedFallback
    : resolvedAnimatedFallback ?? activeSpec.gifUrl ?? null;
  const frameCount = isCustomSequence
    ? Math.max(1, Math.min(32, customFrameCount ?? 6))
    : Math.max(1, Math.min(32, customFrameCount ?? (activeSpec.stages.length || 6)));
  const baseDurationMs = isCustomSequence
    ? Math.max(640, frameCount * (isSummonMode ? 245 : isAbilityMode ? 240 : 220))
    : activeSpec.durationMs;
  const durationMs = Math.max(240, Math.round(baseDurationMs / resolvedSpeed));

  const activeStage =
    !isCustomSequence &&
    stageNumber &&
    stageNumber >= 1 &&
    stageNumber <= activeSpec.stages.length
      ? activeSpec.stages[stageNumber - 1]
      : null;

  const frozenStage =
    !isCustomSequence && paused
      ? activeStage ?? activeSpec.stages[3] ?? activeSpec.stages[0]
      : activeStage;

  const [fallbackFrameIdx, setFallbackFrameIdx] = useState(0);
  const [stripImgError, setStripImgError] = useState(false);
  const [stripLoadedUrl, setStripLoadedUrl] = useState<string | null>(() => {
    if (!stripUrl) return null;
    if (stripUrl.startsWith('data:')) return stripUrl;
    const cached = WEBP_PRELOAD_CACHE.get(stripUrl);
    return cached && cached.complete && cached.naturalWidth > 0 ? stripUrl : null;
  });
  const [webpReady, setWebpReady] = useState(() => {
    if (stripUrl) {
      if (stripUrl.startsWith('data:')) return true;
      const cached = WEBP_PRELOAD_CACHE.get(stripUrl);
      if (cached && cached.complete && cached.naturalWidth > 0) return true;
    }
    if (!gifUrl) return false;
    if (gifUrl.startsWith('data:')) return true;
    const cached = WEBP_PRELOAD_CACHE.get(gifUrl);
    return Boolean(cached && cached.complete && cached.naturalWidth > 0);
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stripImgRef = useRef<HTMLImageElement | null>(null);
  const playPhaseRef = useRef(0);
  const lastFallbackIdxRef = useRef(0);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;
  const onReadyChangeRef = useRef(onReadyChange);
  onReadyChangeRef.current = onReadyChange;

  const useCanvasStrip = Boolean(!frozenStage && stripUrl && !stripImgError);
  const canRenderCustomStripFallback = Boolean(!gifUrl && isCustomSequence && stripUrl);
  const hasPlayableVisual = Boolean(gifUrl || stripUrl || frozenStage || canRenderCustomStripFallback);

  const isExtendedStaticBreakout =
    (sequenceId === TERRABANE_EXTRACT_Z1_ID || sequenceId === TERRABANE_EXTRACT_Z2_ID) &&
    !isSummonMode &&
    !isAbilityMode;

  // Load RGBA strip image so 60fps canvas playback tracks speed & smoothness accurately
  useEffect(() => {
    setStripImgError(false);
    if (!stripUrl) {
      stripImgRef.current = null;
      setStripLoadedUrl(null);
      return;
    }

    let cancelled = false;
    const img = stripUrl.startsWith('data:')
      ? (() => {
          const el = new Image();
          el.src = stripUrl;
          return el;
        })()
      : preloadSequenceImage(stripUrl);

    if (!img) {
      setStripImgError(true);
      return;
    }
    stripImgRef.current = img;

    const markReady = () => {
      if (cancelled) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setStripLoadedUrl(stripUrl);
        setWebpReady(true);
        onReadyChangeRef.current?.(true);
      } else {
        setStripImgError(true);
      }
    };

    if (img.complete) {
      markReady();
      return;
    }

    const onLoad = () => markReady();
    const onError = () => {
      if (cancelled) return;
      setStripImgError(true);
    };
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
    return () => {
      cancelled = true;
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    };
  }, [stripUrl]);

  // Fallback WebP readiness tracking when stripUrl is absent or errored
  useEffect(() => {
    if (useCanvasStrip && stripLoadedUrl === stripUrl) {
      setWebpReady(true);
      onReadyChangeRef.current?.(true);
      return;
    }
    if (!gifUrl) {
      if (!stripUrl) {
        setWebpReady(false);
        onReadyChangeRef.current?.(false);
      }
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
    if (!stripLoadedUrl) {
      setWebpReady(false);
      onReadyChangeRef.current?.(false);
    }
  }, [gifUrl, replayKey, useCanvasStrip, stripLoadedUrl, stripUrl]);

  useEffect(() => {
    const drawStripAtPhase = (
      ctx: CanvasRenderingContext2D | null,
      img: HTMLImageElement | null,
      fw: number,
      fh: number,
      phase: number
    ) => {
      if (!ctx || !img || fw <= 0 || fh <= 0) return;
      ctx.clearRect(0, 0, fw, fh);
      if (frameCount <= 1) {
        ctx.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
        return;
      }

      const span = loop ? frameCount : Math.max(1, frameCount - 1);
      const floatFrame = loop ? phase * frameCount : Math.min(span, phase * span);
      const currIdx = loop
        ? Math.floor(floatFrame) % frameCount
        : Math.min(frameCount - 1, Math.floor(floatFrame));
      const nextIdx = loop ? (currIdx + 1) % frameCount : Math.min(frameCount - 1, currIdx + 1);
      const rawFrac = floatFrame - Math.floor(floatFrame);

      let blend = 0;
      if (resolvedSmoothness > 0 && currIdx !== nextIdx) {
        const win = 0.25 + (resolvedSmoothness / 100) * 0.75;
        const startT = 1 - win;
        if (rawFrac > startT) {
          const t = (rawFrac - startT) / Math.max(0.01, win);
          blend = t * t * (3 - 2 * t);
        }
      }

      if (blend > 0 && currIdx !== nextIdx) {
        ctx.save();
        ctx.globalAlpha = 1 - Math.pow(blend, 1.8);
        ctx.drawImage(img, currIdx * fw, 0, fw, fh, 0, 0, fw, fh);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = Math.pow(blend, 0.72);
        ctx.drawImage(img, nextIdx * fw, 0, fw, fh, 0, 0, fw, fh);
        ctx.restore();
      } else {
        ctx.drawImage(img, currIdx * fw, 0, fw, fh, 0, 0, fw, fh);
      }
    };

    const applyContainerVisuals = (phase: number) => {
      const container = containerRef.current;
      if (!container) return;

      const opacity =
        isSummonMode && !loop && !frozenStage && !paused && phase > 0.96
          ? Math.max(0, 1 - (phase - 0.96) / 0.04)
          : 1;
      container.style.opacity = String(opacity);

      if (isExtendedStaticBreakout && !frozenStage && !paused) {
        const arc = Math.pow(Math.max(0, Math.sin(Math.PI * phase)), 0.72);
        const liftPct = -(arc * 22);
        const sc = 1 + arc * 0.18;
        container.style.transform = `translate(-50%, calc(-50% + ${liftPct.toFixed(2)}%)) scale(${sc.toFixed(3)})`;
      }
    };

    if (sequenceId === 'none' || !hasPlayableVisual) {
      playPhaseRef.current = 0;
      return;
    }

    let canvasCtx: CanvasRenderingContext2D | null = null;
    let stripImg: HTMLImageElement | null = null;
    let fw = 0;
    let fh = 0;

    if (useCanvasStrip && stripLoadedUrl === stripUrl) {
      const canvas = canvasRef.current;
      const img = stripImgRef.current;
      if (canvas && img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        try {
          canvasCtx = canvas.getContext('2d');
        } catch {
          canvasCtx = null;
        }
        if (canvasCtx) {
          stripImg = img;
          fw = Math.max(1, Math.round(img.naturalWidth / frameCount));
          fh = Math.max(1, img.naturalHeight);
          if (canvas.width !== fw || canvas.height !== fh) {
            canvas.width = fw;
            canvas.height = fh;
          }
          canvasCtx.imageSmoothingEnabled = true;
          canvasCtx.imageSmoothingQuality = 'high';
        }
      }
    }

    if (frozenStage || paused) {
      playPhaseRef.current = 0;
      drawStripAtPhase(canvasCtx, stripImg, fw, fh, 0);
      applyContainerVisuals(0);
      if (canRenderCustomStripFallback && lastFallbackIdxRef.current !== 0) {
        lastFallbackIdxRef.current = 0;
        setFallbackFrameIdx(0);
      }
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    playPhaseRef.current = 0;
    let revealedNotified = false;
    onPhaseChangeRef.current?.(0);
    drawStripAtPhase(canvasCtx, stripImg, fw, fh, 0);
    applyContainerVisuals(0);

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const nextPhase = loop
        ? (elapsed % durationMs) / durationMs
        : Math.min(1, elapsed / durationMs);
      playPhaseRef.current = nextPhase;

      drawStripAtPhase(canvasCtx, stripImg, fw, fh, nextPhase);
      applyContainerVisuals(nextPhase);

      if (canRenderCustomStripFallback) {
        const span = loop ? frameCount : Math.max(1, frameCount - 1);
        const nextIdx = Math.min(frameCount - 1, Math.floor(nextPhase * span));
        if (nextIdx !== lastFallbackIdxRef.current) {
          lastFallbackIdxRef.current = nextIdx;
          setFallbackFrameIdx(nextIdx);
        }
      }

      if (!loop) {
        if (!revealedNotified && nextPhase >= 0.85) {
          revealedNotified = true;
          onPhaseChangeRef.current?.(nextPhase);
        }
        if (nextPhase >= 1) {
          onPhaseChangeRef.current?.(1);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    sequenceId,
    hasPlayableVisual,
    frozenStage,
    paused,
    durationMs,
    loop,
    replayKey,
    useCanvasStrip,
    stripLoadedUrl,
    stripUrl,
    frameCount,
    resolvedSmoothness,
    isSummonMode,
    isExtendedStaticBreakout,
    canRenderCustomStripFallback,
  ]);

  if (sequenceId === 'none' || !hasPlayableVisual) {
    return null;
  }

  const boxWidthPct = Math.round((propBoxWidthPct ?? activeSpec.boxWidthPct) * scale);
  const boxHeightPct = Math.round((propBoxHeightPct ?? activeSpec.boxHeightPct) * scale);
  const centerLeftPct = propCenterLeftPct ?? activeSpec.centerLeftPct;
  const centerTopPct = propCenterTopPct ?? activeSpec.centerTopPct;

  const posForIndex = (idx: number) =>
    frameCount <= 1 ? '0% 0%' : `${(idx / (frameCount - 1)) * 100}% 0%`;
  const stripBgSize = `${frameCount * 100}% 100%`;

  let breakoutLiftPct = 0;
  let breakoutScale = 1;
  if (isExtendedStaticBreakout && frozenStage) {
    const stageLift = [0, -18, -22, -14, -8, 0];
    const stageScales = [1, 1.14, 1.18, 1.15, 1.12, 1];
    const idx = Math.max(0, Math.min(5, frozenStage.stageNumber - 1));
    breakoutLiftPct = stageLift[idx];
    breakoutScale = stageScales[idx];
  }

  const overlayTransform =
    breakoutLiftPct !== 0 || breakoutScale !== 1
      ? `translate(-50%, calc(-50% + ${breakoutLiftPct.toFixed(2)}%)) scale(${breakoutScale.toFixed(3)})`
      : 'translate(-50%, -50%)';

  const overlayContent = (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="card-attack-sequence-overlay"
      data-sequence-mode={isSummonMode ? 'summon' : isAbilityMode ? 'ability' : 'attack'}
      data-keep-card-static={isExtendedStaticBreakout ? 'true' : undefined}
      data-webp-ready={webpReady ? 'true' : 'false'}
      data-playback-speed={resolvedSpeed}
      className="pointer-events-none absolute z-50 flex items-center justify-center"
      style={{
        left: centerLeftPct,
        top: centerTopPct,
        width: `${boxWidthPct}%`,
        height: `${boxHeightPct}%`,
        transform: overlayTransform,
        opacity: 1,
        willChange: 'transform, opacity',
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
        ) : useCanvasStrip ? (
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain select-none"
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
              backgroundPosition: posForIndex(fallbackFrameIdx),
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
  /** Optional per-card RGBA strip override (e.g. generated Extract Auto LVL 3 strike strip). */
  stripUrl?: string | null;
  className?: string;
}

export const AttackSequenceFrameThumb: React.FC<AttackSequenceFrameThumbProps> = ({
  stageNumber,
  sequenceId = TERRABANE_XXV_BREAKOUT_ID,
  stripUrl: stripUrlOverride,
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
  const stripUrl = stripUrlOverride ?? spec.rgbaStripUrl ?? '';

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
