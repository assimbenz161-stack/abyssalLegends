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
  IRONCLAD_LVL1_GIF_URL,
  IRONCLAD_LVL1_STRIKE_ID,
  IRONCLAD_LVL1_STRIP_URL,
  DRAKOS_LVL1_GIF_URL,
  DRAKOS_LVL1_STRIKE_ID,
  DRAKOS_LVL1_STRIP_URL,
  DUSKWEAVER_LVL1_GIF_URL,
  DUSKWEAVER_LVL1_STRIKE_ID,
  DUSKWEAVER_LVL1_STRIP_URL,
  BLIGHTFANG_LVL1_GIF_URL,
  BLIGHTFANG_LVL1_STRIKE_ID,
  BLIGHTFANG_LVL1_STRIP_URL,
  DAWNBLADE_LVL1_GIF_URL,
  DAWNBLADE_LVL1_STRIKE_ID,
  DAWNBLADE_LVL1_STRIP_URL,
  FROSTVEIL_LVL1_GIF_URL,
  FROSTVEIL_LVL1_STRIKE_ID,
  FROSTVEIL_LVL1_STRIP_URL,
  VOLTREAVER_LVL1_GIF_URL,
  VOLTREAVER_LVL1_STRIKE_ID,
  VOLTREAVER_LVL1_STRIP_URL,
  CRIMSONHORN_LVL1_GIF_URL,
  CRIMSONHORN_LVL1_STRIKE_ID,
  CRIMSONHORN_LVL1_STRIP_URL,
  PYRESOUL_LVL1_GIF_URL,
  PYRESOUL_LVL1_STRIKE_ID,
  PYRESOUL_LVL1_STRIP_URL,
  TIDEMIR_LVL1_GIF_URL,
  TIDEMIR_LVL1_STRIKE_ID,
  TIDEMIR_LVL1_STRIP_URL,
  EMBERFANG_LVL1_GIF_URL,
  EMBERFANG_LVL1_STRIKE_ID,
  EMBERFANG_LVL1_STRIP_URL,
  ZEPHYRA_LVL1_GIF_URL,
  ZEPHYRA_LVL1_STRIKE_ID,
  ZEPHYRA_LVL1_STRIP_URL,
  GRAVEHOWL_LVL1_GIF_URL,
  GRAVEHOWL_LVL1_STRIKE_ID,
  GRAVEHOWL_LVL1_STRIP_URL,
  IRONVOW_LVL1_GIF_URL,
  IRONVOW_LVL1_STRIKE_ID,
  IRONVOW_LVL1_STRIP_URL,
  VALORIS_LVL1_GIF_URL,
  VALORIS_LVL1_STRIKE_ID,
  VALORIS_LVL1_STRIP_URL,
  UMBRIS_LVL1_GIF_URL,
  UMBRIS_LVL1_STRIKE_ID,
  UMBRIS_LVL1_STRIP_URL,
  SYLPHORA_LVL1_STRIKE_ID,
  VORGRIM_LVL1_STRIKE_ID,
  ASTRALON_LVL1_STRIKE_ID,
  NYXARIS_LVL1_STRIKE_ID,
  THORNGUARD_LVL1_STRIKE_ID,
  KRYOVEX_LVL1_STRIKE_ID,
  TERRABANE_LVL1_STRIKE_ID,
  AURELIUS_LVL1_STRIKE_ID,
  VOLTCALIBER_LVL1_STRIKE_ID,
  VEILWING_LVL1_STRIKE_ID,
  CINDERMAW_LVL1_STRIKE_ID,
  BASALTION_LVL1_STRIKE_ID,
  SOLARION_LVL1_STRIKE_ID,
  PLAGUEBORN_LVL1_STRIKE_ID,
  RIFTWARDEN_LVL1_STRIKE_ID,
  GLACIERMAW_LVL1_STRIKE_ID,
  MORGATHA_LVL1_STRIKE_ID,
  KENJIRA_LVL1_STRIKE_ID,
  THALASSOR_LVL1_STRIKE_ID,
  VESPERION_LVL1_STRIKE_ID,
  KAIROZEN_LVL1_STRIKE_ID,
  URSARION_LVL1_STRIKE_ID,
  RAVENNA_LVL1_STRIKE_ID,
  LUMINARA_LVL1_STRIKE_ID,
  MALAKOR_LVL6_STRIKE_ID,
  MALAKOR_LVL6_GIF_URL,
  MALAKOR_LVL6_STRIP_URL,
  MALAKOR_LVL6_LOCATION_BG_URL,
  MALAKOR_LVL6_Z3_HERO_URL,
  MALAKOR_LVL6_Z3_ROCKS_URL,
  BLIGHTFANG_LVL6_STRIKE_ID,
  BLIGHTFANG_LVL6_GIF_URL,
  BLIGHTFANG_LVL6_STRIP_URL,
  BLIGHTFANG_LVL6_LOCATION_BG_URL,
  BLIGHTFANG_LVL6_Z3_HERO_URL,
  EMBERFANG_LVL1_LOCATION_BG_URL,
  ZEPHYRA_LVL1_LOCATION_BG_URL,
  GRAVEHOWL_LVL1_LOCATION_BG_URL,
  IRONVOW_LVL1_LOCATION_BG_URL,
  VALORIS_LVL1_LOCATION_BG_URL,
  UMBRIS_LVL1_LOCATION_BG_URL,
} from '../game/attackSequences';
import type { CardStrikeArchetype } from '../game/attackVisuals';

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
    IRONCLAD_LVL1_GIF_URL,
    IRONCLAD_LVL1_STRIP_URL,
    DRAKOS_LVL1_GIF_URL,
    DRAKOS_LVL1_STRIP_URL,
    DUSKWEAVER_LVL1_GIF_URL,
    DUSKWEAVER_LVL1_STRIP_URL,
    BLIGHTFANG_LVL1_GIF_URL,
    BLIGHTFANG_LVL1_STRIP_URL,
    DAWNBLADE_LVL1_GIF_URL,
    DAWNBLADE_LVL1_STRIP_URL,
    FROSTVEIL_LVL1_GIF_URL,
    FROSTVEIL_LVL1_STRIP_URL,
    VOLTREAVER_LVL1_GIF_URL,
    VOLTREAVER_LVL1_STRIP_URL,
    CRIMSONHORN_LVL1_GIF_URL,
    CRIMSONHORN_LVL1_STRIP_URL,
    PYRESOUL_LVL1_GIF_URL,
    PYRESOUL_LVL1_STRIP_URL,
    TIDEMIR_LVL1_GIF_URL,
    TIDEMIR_LVL1_STRIP_URL,
    EMBERFANG_LVL1_GIF_URL,
    EMBERFANG_LVL1_STRIP_URL,
    ZEPHYRA_LVL1_GIF_URL,
    ZEPHYRA_LVL1_STRIP_URL,
    GRAVEHOWL_LVL1_GIF_URL,
    GRAVEHOWL_LVL1_STRIP_URL,
    IRONVOW_LVL1_GIF_URL,
    IRONVOW_LVL1_STRIP_URL,
    VALORIS_LVL1_GIF_URL,
    MALAKOR_LVL6_GIF_URL,
    MALAKOR_LVL6_STRIP_URL,
    MALAKOR_LVL6_LOCATION_BG_URL,
    MALAKOR_LVL6_Z3_HERO_URL,
    MALAKOR_LVL6_Z3_ROCKS_URL,
    BLIGHTFANG_LVL6_GIF_URL,
    BLIGHTFANG_LVL6_STRIP_URL,
    BLIGHTFANG_LVL6_LOCATION_BG_URL,
    BLIGHTFANG_LVL6_Z3_HERO_URL,
    VALORIS_LVL1_STRIP_URL,
    UMBRIS_LVL1_GIF_URL,
    UMBRIS_LVL1_STRIP_URL,
    EMBERFANG_LVL1_LOCATION_BG_URL,
    ZEPHYRA_LVL1_LOCATION_BG_URL,
    GRAVEHOWL_LVL1_LOCATION_BG_URL,
    IRONVOW_LVL1_LOCATION_BG_URL,
    VALORIS_LVL1_LOCATION_BG_URL,
    UMBRIS_LVL1_LOCATION_BG_URL,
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
  /** Optional anatomical strike archetype VFX (Dragon mouth fire breath, Warrior weapon slash, Mage cast). */
  archetype?: CardStrikeArchetype | null;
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
  | 'malakor-caldera-strike'
  | 'ironclad_lvl1_strike'
  | 'drakos_lvl1_strike'
  | 'duskweaver_lvl1_strike'
  | 'blightfang_lvl1_strike'
  | 'dawnblade_lvl1_strike'
  | 'frostveil_lvl1_strike'
  | 'voltreaver_lvl1_strike'
  | 'crimsonhorn_lvl1_strike'
  | 'pyresoul_lvl1_strike'
  | 'tidemir_lvl1_strike'
  | 'emberfang_lvl1_strike'
  | 'zephyra_lvl1_strike'
  | 'gravehowl_lvl1_strike'
  | 'ironvow_lvl1_strike'
  | 'valoris_lvl1_strike'
  | 'umbris_lvl1_strike'
  | 'sylphora_lvl1_strike'
  | 'vorgrim_lvl1_strike'
  | 'astralon_lvl1_strike'
  | 'nyxaris_lvl1_strike'
  | 'thornguard_lvl1_strike'
  | 'kryovex_lvl1_strike'
  | 'terrabane_lvl1_strike'
  | 'aurelius_lvl1_strike'
  | 'voltcaliber_lvl1_strike'
  | 'veilwing_lvl1_strike'
  | 'cindermaw_lvl1_strike'
  | 'basaltion_lvl1_strike'
  | 'solarion_lvl1_strike'
  | 'plagueborn_lvl1_strike'
  | 'riftwarden_lvl1_strike'
  | 'glaciermaw_lvl1_strike'
  | 'morgatha_lvl1_strike'
  | 'kenjira_lvl1_strike'
  | 'thalassor_lvl1_strike'
  | 'vesperion_lvl1_strike'
  | 'kairozen_lvl1_strike'
  | 'Ursarion_lvl1_strike'
  | 'ursarion_lvl1_strike'
  | 'ravenna_lvl1_strike'
  | 'luminara_lvl1_strike'
  | 'malakor_lvl6_strike'
  | 'blightfang_lvl6_strike' {
  return (
    id === 'terrabane-hammer-strike' ||
    id === 'terrabane-extract-z1-strike' ||
    id === 'terrabane-extract-z2-strike' ||
    id === 'terrabane-lvl1-xxv-breakout-strike' ||
    id === 'terrabane-lvl2-monolith-quake' ||
    id === 'terrabane-lvl2-basalt-cleave' ||
    id === 'terrabane-lvl2-fury-strike' ||
    id === 'malakor-caldera-strike' ||
    id === IRONCLAD_LVL1_STRIKE_ID ||
    id === DRAKOS_LVL1_STRIKE_ID ||
    id === DUSKWEAVER_LVL1_STRIKE_ID ||
    id === BLIGHTFANG_LVL1_STRIKE_ID ||
    id === DAWNBLADE_LVL1_STRIKE_ID ||
    id === FROSTVEIL_LVL1_STRIKE_ID ||
    id === VOLTREAVER_LVL1_STRIKE_ID ||
    id === CRIMSONHORN_LVL1_STRIKE_ID ||
    id === PYRESOUL_LVL1_STRIKE_ID ||
    id === TIDEMIR_LVL1_STRIKE_ID ||
    id === EMBERFANG_LVL1_STRIKE_ID ||
    id === ZEPHYRA_LVL1_STRIKE_ID ||
    id === GRAVEHOWL_LVL1_STRIKE_ID ||
    id === IRONVOW_LVL1_STRIKE_ID ||
    id === VALORIS_LVL1_STRIKE_ID ||
    id === UMBRIS_LVL1_STRIKE_ID ||
    id === SYLPHORA_LVL1_STRIKE_ID ||
    id === VORGRIM_LVL1_STRIKE_ID ||
    id === ASTRALON_LVL1_STRIKE_ID ||
    id === NYXARIS_LVL1_STRIKE_ID ||
    id === THORNGUARD_LVL1_STRIKE_ID ||
    id === KRYOVEX_LVL1_STRIKE_ID ||
    id === TERRABANE_LVL1_STRIKE_ID ||
    id === AURELIUS_LVL1_STRIKE_ID ||
    id === VOLTCALIBER_LVL1_STRIKE_ID ||
    id === VEILWING_LVL1_STRIKE_ID ||
    id === CINDERMAW_LVL1_STRIKE_ID ||
    id === BASALTION_LVL1_STRIKE_ID ||
    id === SOLARION_LVL1_STRIKE_ID ||
    id === PLAGUEBORN_LVL1_STRIKE_ID ||
    id === RIFTWARDEN_LVL1_STRIKE_ID ||
    id === GLACIERMAW_LVL1_STRIKE_ID ||
    id === MORGATHA_LVL1_STRIKE_ID ||
    id === KENJIRA_LVL1_STRIKE_ID ||
    id === THALASSOR_LVL1_STRIKE_ID ||
    id === VESPERION_LVL1_STRIKE_ID ||
    id === KAIROZEN_LVL1_STRIKE_ID ||
    id === URSARION_LVL1_STRIKE_ID ||
    id === RAVENNA_LVL1_STRIKE_ID ||
    id === LUMINARA_LVL1_STRIKE_ID ||
    id === MALAKOR_LVL6_STRIKE_ID ||
    id === BLIGHTFANG_LVL6_STRIKE_ID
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
    archetype: propArchetype = null,
  } = props;

  const resolvedArchetype: CardStrikeArchetype | null = propArchetype ?? null;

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
  const projectileExtRef = useRef<HTMLDivElement | null>(null);
  const projHeadRef = useRef<HTMLDivElement | null>(null);
  const projTailARef = useRef<HTMLDivElement | null>(null);
  const projTailBRef = useRef<HTMLDivElement | null>(null);
  const projRingARef = useRef<HTMLDivElement | null>(null);
  const projRingBRef = useRef<HTMLDivElement | null>(null);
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
    (sequenceId === TERRABANE_EXTRACT_Z1_ID ||
      sequenceId === TERRABANE_EXTRACT_Z2_ID ||
      sequenceId === IRONCLAD_LVL1_STRIKE_ID ||
      sequenceId === DRAKOS_LVL1_STRIKE_ID ||
      sequenceId === DUSKWEAVER_LVL1_STRIKE_ID ||
      sequenceId === BLIGHTFANG_LVL1_STRIKE_ID ||
      sequenceId === DAWNBLADE_LVL1_STRIKE_ID ||
      sequenceId === FROSTVEIL_LVL1_STRIKE_ID ||
      sequenceId === VOLTREAVER_LVL1_STRIKE_ID ||
      sequenceId === CRIMSONHORN_LVL1_STRIKE_ID ||
      sequenceId === PYRESOUL_LVL1_STRIKE_ID ||
      sequenceId === TIDEMIR_LVL1_STRIKE_ID ||
      sequenceId === EMBERFANG_LVL1_STRIKE_ID ||
      sequenceId === ZEPHYRA_LVL1_STRIKE_ID ||
      sequenceId === GRAVEHOWL_LVL1_STRIKE_ID ||
      sequenceId === IRONVOW_LVL1_STRIKE_ID ||
      sequenceId === VALORIS_LVL1_STRIKE_ID ||
      sequenceId === UMBRIS_LVL1_STRIKE_ID ||
      sequenceId === SYLPHORA_LVL1_STRIKE_ID ||
      sequenceId === VORGRIM_LVL1_STRIKE_ID ||
      sequenceId === ASTRALON_LVL1_STRIKE_ID ||
      sequenceId === NYXARIS_LVL1_STRIKE_ID ||
      sequenceId === THORNGUARD_LVL1_STRIKE_ID ||
      sequenceId === KRYOVEX_LVL1_STRIKE_ID ||
      sequenceId === TERRABANE_LVL1_STRIKE_ID ||
      sequenceId === AURELIUS_LVL1_STRIKE_ID ||
      sequenceId === VOLTCALIBER_LVL1_STRIKE_ID ||
      sequenceId === VEILWING_LVL1_STRIKE_ID ||
      sequenceId === CINDERMAW_LVL1_STRIKE_ID ||
      sequenceId === BASALTION_LVL1_STRIKE_ID ||
      sequenceId === SOLARION_LVL1_STRIKE_ID ||
      sequenceId === PLAGUEBORN_LVL1_STRIKE_ID ||
      sequenceId === RIFTWARDEN_LVL1_STRIKE_ID ||
      sequenceId === GLACIERMAW_LVL1_STRIKE_ID ||
      sequenceId === MORGATHA_LVL1_STRIKE_ID ||
      sequenceId === KENJIRA_LVL1_STRIKE_ID ||
      sequenceId === THALASSOR_LVL1_STRIKE_ID ||
      sequenceId === VESPERION_LVL1_STRIKE_ID ||
      sequenceId === KAIROZEN_LVL1_STRIKE_ID ||
      sequenceId === URSARION_LVL1_STRIKE_ID ||
      sequenceId === RAVENNA_LVL1_STRIKE_ID ||
      sequenceId === LUMINARA_LVL1_STRIKE_ID ||
      sequenceId === MALAKOR_LVL6_STRIKE_ID ||
      sequenceId === BLIGHTFANG_LVL6_STRIKE_ID) &&
    !isSummonMode &&
    !isAbilityMode;

  const unboundedProjectileKind:
    | 'void-vortex'
    | 'fireball-barrage'
    | 'ice-shards'
    | 'lightning-arc'
    | 'solar-feathers'
    | 'tidal-wave'
    | 'storm-arrow'
    | 'sonic-howl'
    | null =
    !isSummonMode && !isAbilityMode
      ? sequenceId === DUSKWEAVER_LVL1_STRIKE_ID ||
          sequenceId === RIFTWARDEN_LVL1_STRIKE_ID ||
          sequenceId === MORGATHA_LVL1_STRIKE_ID ||
          sequenceId === VESPERION_LVL1_STRIKE_ID
        ? 'void-vortex'
        : sequenceId === DRAKOS_LVL1_STRIKE_ID ||
            sequenceId === CINDERMAW_LVL1_STRIKE_ID ||
            sequenceId === MALAKOR_LVL6_STRIKE_ID
          ? 'fireball-barrage'
          : sequenceId === FROSTVEIL_LVL1_STRIKE_ID ||
              sequenceId === SYLPHORA_LVL1_STRIKE_ID ||
              sequenceId === KRYOVEX_LVL1_STRIKE_ID ||
              sequenceId === GLACIERMAW_LVL1_STRIKE_ID
            ? 'ice-shards'
            : sequenceId === VOLTREAVER_LVL1_STRIKE_ID ||
                sequenceId === ASTRALON_LVL1_STRIKE_ID ||
                sequenceId === VOLTCALIBER_LVL1_STRIKE_ID ||
                sequenceId === KENJIRA_LVL1_STRIKE_ID ||
                sequenceId === RAVENNA_LVL1_STRIKE_ID ||
                sequenceId === BLIGHTFANG_LVL6_STRIKE_ID
              ? 'lightning-arc'
              : sequenceId === PYRESOUL_LVL1_STRIKE_ID ||
                  sequenceId === SOLARION_LVL1_STRIKE_ID ||
                  sequenceId === KAIROZEN_LVL1_STRIKE_ID ||
                  sequenceId === LUMINARA_LVL1_STRIKE_ID
                ? 'solar-feathers'
                : sequenceId === TIDEMIR_LVL1_STRIKE_ID ||
                    sequenceId === THALASSOR_LVL1_STRIKE_ID
                  ? 'tidal-wave'
                  : sequenceId === ZEPHYRA_LVL1_STRIKE_ID
                    ? 'storm-arrow'
                    : sequenceId === GRAVEHOWL_LVL1_STRIKE_ID ||
                        sequenceId === VEILWING_LVL1_STRIKE_ID
                      ? 'sonic-howl'
                      : null
      : null;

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

      const projEl = projectileExtRef.current;
      if (projEl && unboundedProjectileKind) {
        const computeTravel = (rawPhase: number) => {
          if (frozenStage || paused) {
            const st = frozenStage?.stageNumber ?? 4;
            if (st < 3 || st > 5) return { active: false, u: 0, alpha: 0 };
            return {
              active: true,
              u: st === 3 ? 0.28 : st === 4 ? 0.62 : 0.90,
              alpha: st === 3 ? 0.92 : st === 4 ? 1 : 0.55,
            };
          }
          if (rawPhase < 0.28 || rawPhase > 0.95) return { active: false, u: 0, alpha: 0 };
          const u = Math.min(1, Math.max(0, (rawPhase - 0.28) / 0.67));
          const fadeIn = Math.min(1, u / 0.14);
          const fadeOut = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;
          return { active: true, u, alpha: fadeIn * fadeOut };
        };

        const { active, u, alpha } = computeTravel(phase);
        projEl.style.opacity = active ? alpha.toFixed(3) : '0';

        const head = projHeadRef.current;
        const tailA = projTailARef.current;
        const tailB = projTailBRef.current;
        const ringA = projRingARef.current;
        const ringB = projRingBRef.current;

        if (unboundedProjectileKind === 'fireball-barrage') {
          // Drakos: lead blazing fireball flies outward along a slight arc + 2 trailing fireballs + expanding heat rings
          const headX = u * 185;
          const headY = -Math.sin(u * Math.PI) * 18;
          const headScale = 0.45 + Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * 0.95;
          if (head) {
            head.style.transform = `translate(${headX.toFixed(1)}%, ${headY.toFixed(1)}%) scale(${headScale.toFixed(3)}) rotate(${(u * 260).toFixed(1)}deg)`;
            head.style.opacity = active ? Math.min(1, alpha * 1.15).toFixed(3) : '0';
          }
          const ua = Math.max(0, u - 0.16);
          if (tailA) {
            tailA.style.transform = `translate(${(ua * 165).toFixed(1)}%, ${(12 - Math.sin(ua * Math.PI) * 26).toFixed(1)}%) scale(${(0.32 + Math.min(1, ua * 1.5) * 0.58).toFixed(3)}) rotate(${(ua * -320).toFixed(1)}deg)`;
            tailA.style.opacity = active && u > 0.12 ? Math.min(0.95, alpha * 1.1).toFixed(3) : '0';
          }
          const ub = Math.max(0, u - 0.28);
          if (tailB) {
            tailB.style.transform = `translate(${(ub * 150).toFixed(1)}%, ${(-10 + Math.sin(ub * Math.PI) * 28).toFixed(1)}%) scale(${(0.28 + Math.min(1, ub * 1.6) * 0.46).toFixed(3)}) rotate(${(ub * 380).toFixed(1)}deg)`;
            tailB.style.opacity = active && u > 0.22 ? Math.min(0.9, alpha * 1.05).toFixed(3) : '0';
          }
          if (ringA) {
            const rs = 0.35 + u * 1.55;
            ringA.style.transform = `translate(${(u * 40).toFixed(1)}%, -50%) scale(${rs.toFixed(3)})`;
            ringA.style.opacity = active ? Math.max(0, (1 - u * 1.25) * 0.9).toFixed(3) : '0';
          }
          if (ringB) {
            const ur = Math.max(0, u - 0.22);
            const rs = 0.3 + ur * 1.85;
            ringB.style.transform = `translate(${(25 + ur * 75).toFixed(1)}%, -50%) scale(${rs.toFixed(3)})`;
            ringB.style.opacity = active && u > 0.2 ? Math.max(0, (1 - ur * 1.35) * 0.85).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'void-vortex') {
          // Duskweaver: spinning eclipse void orb + crescent sigil slicing through tilted counter-rotating rune rings
          const headX = u * 195;
          const headY = Math.sin(u * Math.PI * 2) * 8;
          const orbScale = 0.4 + Math.min(1, u * 1.6) * 0.85;
          if (head) {
            head.style.transform = `translate(${headX.toFixed(1)}%, ${headY.toFixed(1)}%) scale(${orbScale.toFixed(3)}) rotate(${(u * 420).toFixed(1)}deg)`;
            head.style.opacity = active ? alpha.toFixed(3) : '0';
          }
          if (tailA) {
            tailA.style.transform = `translateX(${(u * 14).toFixed(1)}%) scaleX(${Math.max(0.15, Math.min(1.08, u * 1.45)).toFixed(3)})`;
            tailA.style.opacity = active ? alpha.toFixed(3) : '0';
          }
          if (tailB) {
            const ub = Math.max(0, u - 0.14);
            tailB.style.transform = `translate(${(ub * 175).toFixed(1)}%, ${(-Math.sin(ub * Math.PI * 2) * 16).toFixed(1)}%) scale(${(0.45 + Math.min(1, ub * 1.5) * 0.55).toFixed(3)}) rotate(${(ub * -520).toFixed(1)}deg)`;
            tailB.style.opacity = active && u > 0.1 ? Math.min(0.95, alpha).toFixed(3) : '0';
          }
          if (ringA) {
            ringA.style.transform = `translate(${(16 + u * 22).toFixed(1)}%, -50%) scale(${(0.5 + u * 1.25).toFixed(3)}) rotate(${(u * 210).toFixed(1)}deg)`;
            ringA.style.opacity = active ? Math.max(0, (1 - u * 0.95) * 0.95).toFixed(3) : '0';
          }
          if (ringB) {
            const ur = Math.max(0, u - 0.18);
            ringB.style.transform = `translate(${(78 + ur * 44).toFixed(1)}%, -50%) scale(${(0.4 + ur * 1.4).toFixed(3)}) rotate(${(ur * -260).toFixed(1)}deg)`;
            ringB.style.opacity = active && u > 0.16 ? Math.max(0, (1 - ur * 1.1) * 0.92).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'ice-shards') {
          // Frostveil: 3 fanning razor diamond ice spears launching forward straight off the blade tip
          if (head) {
            head.style.transform = `translate(${(u * 185).toFixed(1)}%, ${(-u * 18).toFixed(1)}%) scale(${(0.7 + u * 0.55).toFixed(3)}) rotate(${(u * 18).toFixed(1)}deg)`;
            head.style.opacity = active ? alpha.toFixed(3) : '0';
          }
          if (tailA) {
            const ua = Math.max(0, u - 0.08);
            tailA.style.transform = `translate(${(ua * 165).toFixed(1)}%, ${(12 + ua * 34).toFixed(1)}%) scale(${(0.6 + ua * 0.45).toFixed(3)}) rotate(${(12 + ua * 24).toFixed(1)}deg)`;
            tailA.style.opacity = active ? Math.min(0.95, alpha).toFixed(3) : '0';
          }
          if (tailB) {
            const ub = Math.max(0, u - 0.16);
            tailB.style.transform = `translate(${(ub * 148).toFixed(1)}%, ${(-26 - ub * 36).toFixed(1)}%) scale(${(0.55 + ub * 0.4).toFixed(3)}) rotate(${(-14 - ub * 28).toFixed(1)}deg)`;
            tailB.style.opacity = active && u > 0.12 ? Math.min(0.92, alpha).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'lightning-arc') {
          // Voltreaver: jagged forked storm bolts crackling outward from the spear tip
          const flicker = 0.72 + Math.sin(u * 46) * 0.28;
          if (head) {
            head.style.transform = `translateX(${(u * 38).toFixed(1)}%) scaleX(${(0.3 + Math.min(1, u * 1.9) * 1.15).toFixed(3)})`;
            head.style.opacity = active ? (alpha * flicker).toFixed(3) : '0';
          }
          if (tailA) {
            tailA.style.transform = `translate(${(u * 155).toFixed(1)}%, ${(Math.sin(u * 28) * 18).toFixed(1)}%) scale(${(0.5 + Math.sin(u * Math.PI) * 0.7).toFixed(3)})`;
            tailA.style.opacity = active ? alpha.toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'solar-feathers') {
          // Pyresoul: 3 golden blazing phoenix feathers arching and fluttering gracefully outward
          if (head) {
            head.style.transform = `translate(${(u * 170).toFixed(1)}%, ${(-Math.sin(u * Math.PI) * 42).toFixed(1)}%) rotate(${(-18 + u * 54).toFixed(1)}deg) scale(${(0.85 + Math.sin(u * Math.PI) * 0.35).toFixed(3)})`;
            head.style.opacity = active ? alpha.toFixed(3) : '0';
          }
          if (tailA) {
            const ua = Math.max(0, u - 0.14);
            tailA.style.transform = `translate(${(ua * 152).toFixed(1)}%, ${(16 - Math.sin(ua * Math.PI) * 24).toFixed(1)}%) rotate(${(12 + ua * 68).toFixed(1)}deg) scale(0.76)`;
            tailA.style.opacity = active && u > 0.1 ? Math.min(0.95, alpha).toFixed(3) : '0';
          }
          if (tailB) {
            const ub = Math.max(0, u - 0.24);
            tailB.style.transform = `translate(${(ub * 135).toFixed(1)}%, ${(-28 + ub * 18).toFixed(1)}%) rotate(${(-32 + ub * 48).toFixed(1)}deg) scale(0.68)`;
            tailB.style.opacity = active && u > 0.18 ? Math.min(0.9, alpha).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'tidal-wave') {
          // Tidemir: cresting aqua wave crescent + spraying ocean droplets arcing outward
          if (head) {
            head.style.transform = `translate(${(u * 178).toFixed(1)}%, ${(-Math.sin(u * Math.PI) * 22).toFixed(1)}%) scale(${(0.58 + u * 0.85).toFixed(3)}) rotate(${(-8 + u * 22).toFixed(1)}deg)`;
            head.style.opacity = active ? alpha.toFixed(3) : '0';
          }
          if (tailA) {
            const ua = Math.max(0, u - 0.16);
            tailA.style.transform = `translate(${(ua * 145).toFixed(1)}%, ${(22 - Math.sin(ua * Math.PI) * 18).toFixed(1)}%) scale(${(0.55 + ua * 0.5).toFixed(3)})`;
            tailA.style.opacity = active && u > 0.12 ? Math.min(0.92, alpha).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'storm-arrow') {
          // Zephyra: supersonic storm-feathered gale arrow + wind wake chevron + sonic gust ring
          if (head) {
            head.style.transform = `translate(${(u * 215).toFixed(1)}%, ${(-Math.sin(u * Math.PI) * 6).toFixed(1)}%) scaleX(${(0.82 + u * 0.38).toFixed(3)})`;
            head.style.opacity = active ? Math.min(1, alpha * 1.15).toFixed(3) : '0';
          }
          if (tailA) {
            tailA.style.transform = `translateX(${(u * 55).toFixed(1)}%) scaleX(${(0.35 + Math.min(1, u * 1.8) * 1.1).toFixed(3)})`;
            tailA.style.opacity = active ? Math.min(0.95, alpha).toFixed(3) : '0';
          }
          if (ringA) {
            const rs = 0.4 + u * 1.4;
            ringA.style.transform = `translate(${(22 + u * 70).toFixed(1)}%, -50%) scale(${rs.toFixed(3)})`;
            ringA.style.opacity = active ? Math.max(0, (1 - u * 1.2) * 0.92).toFixed(3) : '0';
          }
        } else if (unboundedProjectileKind === 'sonic-howl') {
          // Gravehowl: 3 forward-surging violet sonar howl crescents + spectral claw streaks
          if (head) {
            head.style.transform = `translate(${(u * 190).toFixed(1)}%, -50%) scale(${(0.45 + u * 1.15).toFixed(3)})`;
            head.style.opacity = active ? Math.min(1, alpha * 1.1).toFixed(3) : '0';
          }
          if (tailA) {
            const ua = Math.max(0, u - 0.14);
            tailA.style.transform = `translate(${(ua * 165).toFixed(1)}%, -50%) scale(${(0.42 + ua * 1.05).toFixed(3)})`;
            tailA.style.opacity = active && u > 0.1 ? Math.min(0.94, alpha).toFixed(3) : '0';
          }
          if (tailB) {
            const ub = Math.max(0, u - 0.28);
            tailB.style.transform = `translate(${(ub * 145).toFixed(1)}%, -50%) scale(${(0.38 + ub * 0.95).toFixed(3)})`;
            tailB.style.opacity = active && u > 0.2 ? Math.min(0.88, alpha).toFixed(3) : '0';
          }
        }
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
      className="pointer-events-none absolute z-50 flex items-center justify-center overflow-visible"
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
      <div className="relative w-full h-full overflow-visible">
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

        {/* Bespoke character-specific unbounded projectiles (Drakos: flying fireballs vs Duskweaver: void sigil vortex) */}
        {unboundedProjectileKind && (
          <div
            ref={projectileExtRef}
            aria-hidden="true"
            className="pointer-events-none absolute overflow-visible"
            style={{
              left:
                unboundedProjectileKind === 'void-vortex'
                  ? '66%'
                  : unboundedProjectileKind === 'solar-feathers'
                    ? '60%'
                    : unboundedProjectileKind === 'storm-arrow'
                      ? '68%'
                      : unboundedProjectileKind === 'sonic-howl'
                        ? '62%'
                        : '64%',
              top:
                unboundedProjectileKind === 'void-vortex'
                  ? '38.5%'
                  : unboundedProjectileKind === 'tidal-wave'
                    ? '52%'
                    : unboundedProjectileKind === 'storm-arrow'
                      ? '41%'
                      : unboundedProjectileKind === 'sonic-howl'
                        ? '45%'
                        : '47%',
              width: '120%',
              height: '72%',
              transform: 'translateY(-50%)',
              opacity: 0,
              willChange: 'opacity',
            }}
          >
            {unboundedProjectileKind === 'fireball-barrage' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Expanding heat/flame shockwave rings ejected straight from Drakos's jaws */}
                <div
                  ref={projRingARef}
                  className="absolute left-0 top-1/2 w-[36%] aspect-[1/2] pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 60 120" className="w-full h-full overflow-visible">
                    <ellipse
                      cx="30"
                      cy="60"
                      rx="18"
                      ry="52"
                      fill="none"
                      stroke="#fb923c"
                      strokeWidth="5"
                      strokeDasharray="18 8 10 6"
                      opacity="0.9"
                    />
                    <ellipse
                      cx="30"
                      cy="60"
                      rx="15"
                      ry="46"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="2.5"
                      opacity="0.85"
                    />
                  </svg>
                </div>
                <div
                  ref={projRingBRef}
                  className="absolute left-0 top-1/2 w-[32%] aspect-[1/2] pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 60 120" className="w-full h-full overflow-visible">
                    <ellipse
                      cx="30"
                      cy="60"
                      rx="16"
                      ry="48"
                      fill="none"
                      stroke="#ea580c"
                      strokeWidth="4.5"
                      strokeDasharray="14 10"
                      opacity="0.8"
                    />
                  </svg>
                </div>

                {/* Trailing small fireball #1 */}
                <div
                  ref={projTailARef}
                  className="absolute left-[4%] top-[28%] w-[26%] aspect-square pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(249,115,22,0.9)]">
                    <path
                      d="M90 50 C88 22, 64 14, 42 26 C26 35, 16 42, 4 50 C20 56, 28 66, 44 74 C66 86, 88 78, 90 50 Z"
                      fill="#ea580c"
                    />
                    <path
                      d="M84 50 C82 32, 66 26, 50 35 C38 42, 30 46, 22 50 C34 55, 42 62, 54 66 C68 72, 82 68, 84 50 Z"
                      fill="#fb923c"
                    />
                    <circle cx="66" cy="50" r="14" fill="#fef08a" />
                    <circle cx="70" cy="48" r="7" fill="#fffbeb" />
                  </svg>
                </div>

                {/* Trailing small fireball #2 */}
                <div
                  ref={projTailBRef}
                  className="absolute left-[2%] top-[44%] w-[21%] aspect-square pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible drop-shadow-[0_0_10px_rgba(234,88,12,0.9)]">
                    <path
                      d="M88 50 C84 26, 62 18, 42 30 C24 40, 12 45, 2 50 C16 55, 28 62, 46 72 C68 84, 84 74, 88 50 Z"
                      fill="#dc2626"
                    />
                    <circle cx="64" cy="50" r="17" fill="#fb923c" />
                    <circle cx="68" cy="49" r="9" fill="#fef9c3" />
                  </svg>
                </div>

                {/* LEAD ROARING SPINNING DRAGON FIREBALL COMET */}
                <div
                  ref={projHeadRef}
                  className="absolute left-[6%] top-[22%] w-[44%] aspect-square pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg
                    viewBox="0 0 140 140"
                    className="w-full h-full overflow-visible drop-shadow-[0_0_22px_rgba(251,146,60,0.95)]"
                  >
                    <defs>
                      <radialGradient id={`drakos-ball-core-${String(replayKey ?? 'fb')}`} cx="62%" cy="50%" r="52%">
                        <stop offset="0%" stopColor="#fffbeb" />
                        <stop offset="32%" stopColor="#fde047" />
                        <stop offset="68%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#b91c1c" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    {/* Outer blazing magma tail & jagged flame licks */}
                    <path
                      d="M118 70 C118 34, 86 18, 56 30 C38 38, 22 44, 6 40 C22 52, 16 62, 2 70 C20 76, 18 88, 6 98 C24 94, 42 102, 58 110 C88 122, 118 106, 118 70 Z"
                      fill="#dc2626"
                      opacity="0.92"
                    />
                    <path
                      d="M114 70 C112 42, 86 28, 62 40 C46 48, 30 54, 18 70 C32 84, 46 92, 64 100 C88 112, 112 96, 114 70 Z"
                      fill="#f97316"
                    />
                    {/* Round blazing fireball body + swirling molten cracks */}
                    <circle cx="80" cy="70" r="34" fill={`url(#drakos-ball-core-${String(replayKey ?? 'fb')})`} />
                    <path
                      d="M60 54 Q76 42 94 58 Q104 72 88 86 Q68 94 56 76"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.9"
                    />
                    <circle cx="86" cy="68" r="14" fill="#fef9c3" />
                    <circle cx="90" cy="66" r="7" fill="#ffffff" />
                    {/* Orbiting molten embers */}
                    <circle cx="28" cy="34" r="4.5" fill="#fde047" />
                    <circle cx="42" cy="108" r="4" fill="#fb923c" />
                    <circle cx="14" cy="84" r="3.2" fill="#fed7aa" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'void-vortex' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Helical double-spiral arcane energy ribbons weaving out from Duskweaver's palm */}
                <div
                  ref={projTailARef}
                  className="absolute left-0 top-[24%] w-[190%] h-[52%] pointer-events-none"
                  style={{ transformOrigin: '0% 50%', opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 520 120" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id={`void-helix-a-${String(replayKey ?? 'vh')}`} x1="0%" y1="50%" x2="100%" y2="50%">
                        <stop offset="0%" stopColor="#f5d0fe" stopOpacity="0.95" />
                        <stop offset="42%" stopColor="#a855f7" stopOpacity="0.82" />
                        <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 60 C44 10, 92 110, 140 60 C188 10, 236 110, 284 60 C332 14, 384 106, 432 60 C464 30, 492 74, 520 60"
                      fill="none"
                      stroke={`url(#void-helix-a-${String(replayKey ?? 'vh')})`}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M0 60 C44 110, 92 10, 140 60 C188 110, 236 10, 284 60 C332 106, 384 14, 432 60 C464 90, 492 46, 520 60"
                      fill="none"
                      stroke={`url(#void-helix-a-${String(replayKey ?? 'vh')})`}
                      strokeWidth="3"
                      strokeLinecap="round"
                      opacity="0.8"
                    />
                    {/* Sharp floating 4-point astral rune diamonds */}
                    <polygon points="84,18 90,28 84,38 78,28" fill="#f5d0fe" opacity="0.92" />
                    <polygon points="178,82 184,92 178,102 172,92" fill="#d8b4fe" opacity="0.86" />
                    <polygon points="274,16 280,26 274,36 268,26" fill="#c084fc" opacity="0.72" />
                    <polygon points="368,84 373,92 368,100 363,92" fill="#a855f7" opacity="0.5" />
                  </svg>
                </div>

                {/* Tilted 3D broken arcane rune ring #1 */}
                <div
                  ref={projRingARef}
                  className="absolute left-0 top-1/2 w-[38%] aspect-[1/1.8] pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 80 140" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(192,132,252,0.85)]">
                    <ellipse cx="40" cy="70" rx="26" ry="62" fill="none" stroke="#d8b4fe" strokeWidth="3.5" strokeDasharray="24 12 8 10" />
                    <ellipse cx="40" cy="70" rx="18" ry="46" fill="none" stroke="#9333ea" strokeWidth="2.5" strokeDasharray="10 14" />
                    <polygon points="40,2 44,12 40,22 36,12" fill="#f5d0fe" />
                    <polygon points="40,118 44,128 40,138 36,128" fill="#e879f9" />
                  </svg>
                </div>

                {/* Tilted 3D broken arcane rune ring #2 */}
                <div
                  ref={projRingBRef}
                  className="absolute left-0 top-1/2 w-[42%] aspect-[1/1.8] pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 80 140" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(168,85,247,0.85)]">
                    <ellipse cx="40" cy="70" rx="28" ry="64" fill="none" stroke="#e879f9" strokeWidth="3" strokeDasharray="18 14 6 12" />
                    <polygon points="10,70 18,66 26,70 18,74" fill="#f5d0fe" />
                    <polygon points="54,70 62,66 70,70 62,74" fill="#d8b4fe" />
                  </svg>
                </div>

                {/* Secondary orbiting crescent void blade */}
                <div
                  ref={projTailBRef}
                  className="absolute left-[4%] top-[28%] w-[30%] aspect-square pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(192,132,252,0.9)]">
                    <path d="M52 8 C84 18, 92 66, 54 92 C72 68, 70 30, 52 8 Z" fill="#e879f9" opacity="0.92" />
                    <path d="M56 16 C78 28, 82 64, 58 84 C68 62, 68 34, 56 16 Z" fill="#fdf4ff" />
                  </svg>
                </div>

                {/* LEAD SPINNING ECLIPSE VOID SIGIL ORB */}
                <div
                  ref={projHeadRef}
                  className="absolute left-[6%] top-[22%] w-[42%] aspect-square pointer-events-none"
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                >
                  <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible drop-shadow-[0_0_22px_rgba(168,85,247,0.98)]">
                    <path d="M70 8 C108 12, 132 48, 122 86 C110 52, 88 28, 52 24 Z" fill="#c084fc" />
                    <path d="M70 132 C32 128, 8 92, 18 54 C30 88, 52 112, 88 116 Z" fill="#e879f9" />
                    <circle cx="70" cy="70" r="30" fill="#1e0a3c" stroke="#f5d0fe" strokeWidth="4" />
                    <circle cx="70" cy="70" r="19" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeDasharray="8 6" />
                    <polygon points="70,38 76,64 102,70 76,76 70,102 64,76 38,70 64,64" fill="#fdf4ff" />
                    <circle cx="70" cy="70" r="6" fill="#ffffff" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'ice-shards' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Frostveil: 3 sharp faceted diamond ice spears fanning outward */}
                <div ref={projHeadRef} className="absolute left-[4%] top-[30%] w-[48%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 120 48" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(56,189,248,0.92)]">
                    <polygon points="6,24 38,8 116,24 38,40" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
                    <polygon points="22,24 44,14 98,24 44,24" fill="#e0f2fe" opacity="0.95" />
                  </svg>
                </div>
                <div ref={projTailARef} className="absolute left-[2%] top-[44%] w-[36%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(125,211,252,0.85)]">
                    <polygon points="4,20 34,6 96,20 34,34" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.8" />
                    <polygon points="18,20 38,11 80,20" fill="#f0f9ff" opacity="0.9" />
                  </svg>
                </div>
                <div ref={projTailBRef} className="absolute left-[6%] top-[16%] w-[30%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(186,230,253,0.85)]">
                    <polygon points="4,20 30,8 96,20 30,32" fill="#7dd3fc" stroke="#f0f9ff" strokeWidth="1.6" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'lightning-arc' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Voltreaver: jagged forked cyan storm bolts */}
                <div ref={projHeadRef} className="absolute left-0 top-[20%] w-[160%] h-[60%] pointer-events-none" style={{ transformOrigin: '0% 50%', opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 360 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(56,189,248,0.98)]">
                    <polyline points="0,60 44,44 76,72 128,32 164,68 220,26 266,64 316,38 358,56" fill="none" stroke="#38bdf8" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
                    <polyline points="0,60 44,44 76,72 128,32 164,68 220,26 266,64 316,38 358,56" fill="none" stroke="#f0f9ff" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
                    <polyline points="76,72 108,94 148,88 188,108" fill="none" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" />
                    <polyline points="128,32 174,10 218,16" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
                <div ref={projTailARef} className="absolute left-[10%] top-[34%] w-[24%] aspect-square pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(125,211,252,0.95)]">
                    <polygon points="40,4 48,30 76,40 48,50 40,76 32,50 4,40 32,30" fill="#e0f2fe" />
                    <circle cx="40" cy="40" r="9" fill="#ffffff" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'solar-feathers' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Pyresoul: 3 golden blazing phoenix feathers arching outward */}
                <div ref={projHeadRef} className="absolute left-[6%] top-[30%] w-[36%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 120 60" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]">
                    <path d="M6 34 Q44 4 114 26 Q66 54 6 34 Z" fill="#f59e0b" />
                    <path d="M18 32 Q52 14 104 26 Q64 42 18 32 Z" fill="#fef08a" />
                    <line x1="2" y1="36" x2="96" y2="27" stroke="#fffbeb" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>
                <div ref={projTailARef} className="absolute left-[2%] top-[46%] w-[30%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 120 60" className="w-full h-full overflow-visible drop-shadow-[0_0_10px_rgba(249,115,22,0.9)]">
                    <path d="M6 34 Q44 4 114 26 Q66 54 6 34 Z" fill="#ea580c" />
                    <path d="M20 32 Q54 16 100 26 Q64 40 20 32 Z" fill="#fde047" />
                  </svg>
                </div>
                <div ref={projTailBRef} className="absolute left-[8%] top-[18%] w-[26%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 120 60" className="w-full h-full overflow-visible drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]">
                    <path d="M6 34 Q44 4 114 26 Q66 54 6 34 Z" fill="#fbbf24" />
                    <path d="M22 32 Q56 18 98 26 Q64 38 22 32 Z" fill="#fffbeb" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'storm-arrow' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Zephyra: gale wind wake ribbon trailing behind arrow */}
                <div ref={projTailARef} className="absolute left-0 top-[30%] w-[160%] h-[40%] pointer-events-none" style={{ transformOrigin: '0% 50%', opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 360 80" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                    <path d="M0,40 C65,12 140,68 215,36 C270,14 315,52 360,40" fill="none" stroke="#5eead4" strokeWidth="4" strokeLinecap="round" opacity="0.88" />
                    <path d="M12,48 C82,66 155,16 235,44 C285,58 322,30 356,40" fill="none" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" opacity="0.72" />
                  </svg>
                </div>
                {/* Sonic wind shock ring at bow release */}
                <div ref={projRingARef} className="absolute left-[4%] top-1/2 w-[30%] aspect-[1/2] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 60 120" className="w-full h-full overflow-visible">
                    <ellipse cx="30" cy="60" rx="14" ry="48" fill="none" stroke="#5eead4" strokeWidth="3.5" strokeDasharray="16 8" opacity="0.92" />
                    <ellipse cx="30" cy="60" rx="10" ry="38" fill="none" stroke="#ecfeff" strokeWidth="2" opacity="0.85" />
                  </svg>
                </div>
                {/* Lead sleek feathered storm-lightning arrow */}
                <div ref={projHeadRef} className="absolute left-[2%] top-[34%] w-[54%] aspect-[3/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 180 60" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(45,212,191,0.95)]">
                    <line x1="14" y1="30" x2="148" y2="30" stroke="#99f6e4" strokeWidth="5" strokeLinecap="round" />
                    <line x1="18" y1="30" x2="146" y2="30" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                    {/* Broadhead cyan-gold arrowhead */}
                    <polygon points="134,14 176,30 134,46 146,30" fill="#2dd4bf" stroke="#f0fdfa" strokeWidth="2" />
                    <polygon points="142,22 172,30 142,38" fill="#fef08a" />
                    {/* Emerald & gold fletching */}
                    <polygon points="6,14 34,26 24,30 6,30" fill="#fde047" />
                    <polygon points="6,46 34,34 24,30 6,30" fill="#2dd4bf" />
                  </svg>
                </div>
              </div>
            ) : unboundedProjectileKind === 'sonic-howl' ? (
              <div className="relative w-full h-full overflow-visible">
                {/* Gravehowl: 3 concentric forward-traveling violet sonic howl wave crescents */}
                <div ref={projHeadRef} className="absolute left-[6%] top-1/2 w-[42%] aspect-[1/1.5] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 150" className="w-full h-full overflow-visible drop-shadow-[0_0_18px_rgba(192,132,252,0.96)]">
                    <path d="M22 14 Q86 75 22 136 Q56 75 22 14 Z" fill="#a855f7" opacity="0.92" />
                    <path d="M32 24 Q78 75 32 126 Q56 75 32 24 Z" fill="#f3e8ff" />
                    <polygon points="74,40 94,48 76,56" fill="#e879f9" />
                    <polygon points="76,94 96,102 74,110" fill="#e879f9" />
                  </svg>
                </div>
                <div ref={projTailARef} className="absolute left-[4%] top-1/2 w-[36%] aspect-[1/1.4] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 140" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(168,85,247,0.88)]">
                    <path d="M20 14 Q82 70 20 126 Q50 70 20 14 Z" fill="#9333ea" opacity="0.88" />
                    <path d="M28 24 Q72 70 28 116 Q48 70 28 24 Z" fill="#d8b4fe" />
                  </svg>
                </div>
                <div ref={projTailBRef} className="absolute left-[2%] top-1/2 w-[30%] aspect-[1/1.3] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 130" className="w-full h-full overflow-visible drop-shadow-[0_0_10px_rgba(192,132,252,0.8)]">
                    <path d="M20 16 Q76 65 20 114 Q46 65 20 16 Z" fill="#c084fc" opacity="0.82" />
                  </svg>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full overflow-visible">
                {/* Tidemir: curling turquoise tidal wave crescent + seafoam droplets */}
                <div ref={projHeadRef} className="absolute left-[4%] top-[18%] w-[52%] aspect-square pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(45,212,191,0.9)]">
                    <path d="M16 96 Q68 98 92 52 Q104 22 72 16 Q56 16 58 34 Q78 34 74 52 Q58 76 16 80 Z" fill="#0d9488" opacity="0.92" />
                    <path d="M22 88 Q68 88 86 50 Q94 30 74 24 Q84 36 74 52 Q58 72 22 78 Z" fill="#5eead4" />
                    <circle cx="62" cy="22" r="5" fill="#f0fdfa" />
                    <circle cx="88" cy="18" r="4" fill="#ccfbf1" />
                    <circle cx="104" cy="40" r="3.5" fill="#99f6e4" />
                  </svg>
                </div>
                <div ref={projTailARef} className="absolute left-[8%] top-[54%] w-[36%] aspect-[2/1] pointer-events-none" style={{ opacity: 0, willChange: 'transform, opacity' }}>
                  <svg viewBox="0 0 100 50" className="w-full h-full overflow-visible">
                    <circle cx="24" cy="22" r="6" fill="#5eead4" opacity="0.88" />
                    <circle cx="52" cy="16" r="4.5" fill="#f0fdfa" opacity="0.92" />
                    <circle cx="76" cy="30" r="5.5" fill="#2dd4bf" opacity="0.8" />
                    <circle cx="90" cy="14" r="3.5" fill="#ccfbf1" opacity="0.85" />
                  </svg>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Archetype-specific live VFX accent layer (Dragon mouth fire breath / Warrior weapon slash / Mage arcane cast) */}
        {resolvedArchetype && !isSummonMode && !isAbilityMode && (
          <svg
            viewBox="0 0 240 180"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            style={{
              opacity: frozenStage
                ? frozenStage.stageNumber >= 2 && frozenStage.stageNumber <= 5
                  ? 0.92
                  : 0.2
                : 0.88,
            }}
          >
            <defs>
              <linearGradient id={`dragon-breath-grad-${String(replayKey ?? 'd')}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
                <stop offset="32%" stopColor="#f97316" stopOpacity="0.88" />
                <stop offset="75%" stopColor="#dc2626" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`warrior-slash-grad-${String(replayKey ?? 'w')}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.95" />
                <stop offset="42%" stopColor="#c084fc" stopOpacity="0.88" />
                <stop offset="85%" stopColor="#6b21a8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`mage-cast-grad-${String(replayKey ?? 'm')}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
              </radialGradient>
            </defs>

            {resolvedArchetype === 'dragon_breath' && (
              <g>
                {/* Roaring mouth fire breath cone surging from jaw */}
                <path
                  d="M118 66 Q165 56 236 28 Q242 64 236 102 Q165 82 118 74 Z"
                  fill={`url(#dragon-breath-grad-${String(replayKey ?? 'd')})`}
                  style={{ mixBlendMode: 'screen' }}
                  className={frozenStage ? '' : 'animate-pulse'}
                />
                <path
                  d="M120 70 Q175 65 224 58"
                  stroke="#fef9c3"
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity="0.85"
                  fill="none"
                  style={{ mixBlendMode: 'screen' }}
                />
                <circle cx="122" cy="70" r="10" fill="#fef08a" opacity="0.72" style={{ mixBlendMode: 'screen' }} />
                <circle cx="188" cy="48" r="3.5" fill="#fde047" opacity="0.9" />
                <circle cx="204" cy="76" r="2.8" fill="#fb923c" opacity="0.9" />
                <circle cx="218" cy="39" r="2.5" fill="#fed7aa" opacity="0.85" />
              </g>
            )}

            {resolvedArchetype === 'warrior_slash' && (
              <g>
                {/* Sweeping metallic crescent weapon slash & impact shockwave */}
                <path
                  d="M36 126 Q116 14 206 86 Q134 52 52 138 Z"
                  fill={`url(#warrior-slash-grad-${String(replayKey ?? 'w')})`}
                  style={{ mixBlendMode: 'screen' }}
                  className={frozenStage ? '' : 'animate-pulse'}
                />
                <ellipse
                  cx="120"
                  cy="132"
                  rx="62"
                  ry="16"
                  fill="none"
                  stroke="#e9d5ff"
                  strokeWidth="2.5"
                  opacity="0.75"
                  style={{ mixBlendMode: 'screen' }}
                />
                <circle cx="176" cy="74" r="3" fill="#f8fafc" opacity="0.95" />
                <circle cx="162" cy="54" r="2.4" fill="#d8b4fe" opacity="0.9" />
              </g>
            )}

            {resolvedArchetype === 'mage_blast' && (
              <g>
                <circle
                  cx="120"
                  cy="86"
                  r="42"
                  fill={`url(#mage-cast-grad-${String(replayKey ?? 'm')})`}
                  style={{ mixBlendMode: 'screen' }}
                  className={frozenStage ? '' : 'animate-pulse'}
                />
                <circle
                  cx="120"
                  cy="86"
                  r="52"
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  strokeDasharray="10 6"
                  opacity="0.8"
                />
              </g>
            )}
          </svg>
        )}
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
