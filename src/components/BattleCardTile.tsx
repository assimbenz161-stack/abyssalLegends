import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  ActiveBoardTargetImpact,
  CardData,
  CardWheelSlot,
  EffectModeId,
  ElementType,
  HeroFieldConfig,
  RarityTier,
  WheelEffectId,
} from '../types/game';
import { FantasyArt } from './FantasyArt';
import { SpellScrollCard } from './SpellScrollCard';
import { HeroCircleMedallion } from './HeroCircleMedallion';
import {
  CrestButtonEmblem,
  ElementEmblem,
  RarityGemIcon,
} from './PowerSocketIcon';
import { AttackStatIcon, HealthStatIcon } from './StatIcon';
import {
  CardScrollWheel,
  WheelEffectBadge,
} from './CardScrollWheel';
import {
  getCardWheelSlots,
  isWheelSlotActive,
  isWheelSlotUnlocked,
} from '../game/effectVisuals';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { formatStatDisplay } from '../game/cardLogic';
import {
  getCardFrameSpec,
  getCardStyleSpec,
  getPowerStyleSpec,
  getRarityButtonColors,
} from '../game/cardForgeStyles';
import { CardFrameOrnament } from './CardFrameOrnament';
import { renderEffectText } from '../utils/effectTextRenderer';
import {
  resolveCardAbilityPlayback,
  resolveCardAttackPlayback,
  resolveCardSummonPlayback,
} from '../game/attackSequences';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import { TargetImpactOverlay } from './TargetImpactOverlay';
import { useCardDisplaySettings } from './CardDisplaySettingsContext';
import {
  isFieldCardHoverScaleDisabled,
  isFieldRarityEffectDisabled,
  isRarityEffectButtonDisabled,
  shouldShowCardSubtitle,
  shouldShowHandCardName,
  type CardSubtitleContext,
} from '../game/displaySettings';
import {
  isCardHero,
  resolveHeroCommanderProfile,
  shouldDisplayHeroAttack,
} from '../game/heroLogic';

// Every rarity shares one neutral grey frame — rarity is shown by the gem, not by frame color.
const GREY_FRAME = {
  border: '#8b8f96',
  glow: 'rgba(148,163,184,0.28)',
  labelColor: '#d3d7dc',
};

const RARITY_FRAME: Record<RarityTier, { border: string; glow: string; labelColor: string }> = {
  COMMON: { ...GREY_FRAME },
  UNCOMMON: { ...GREY_FRAME },
  RARE: { ...GREY_FRAME },
  EPIC: { ...GREY_FRAME },
  LEGENDARY: { ...GREY_FRAME },
};

// Element auras no longer tint the frame — grey stays the base so blue/yellow read as game state.
const ELEMENT_AURA: Record<ElementType, string> = {
  FIRE: 'rgba(148,163,184,0.20)',
  'POISON / DARK': 'rgba(148,163,184,0.20)',
  DARK: 'rgba(148,163,184,0.20)',
  LIGHT: 'rgba(148,163,184,0.20)',
  LIGHTNING: 'rgba(148,163,184,0.20)',
  FROST: 'rgba(148,163,184,0.20)',
  EARTH: 'rgba(148,163,184,0.20)',
};

// Battle state colors: playable card = blue, clicked/selected card = yellow.
const PLAYABLE_BORDER = '#60a5fa';
const PLAYABLE_GLOW = 'rgba(96,165,250,0.72)';

// Responsive proportions calibrated from Phone (390px) -> Laptop (1024x640) -> Desktop (1440x900) -> Full HD (1920x1080)
export const MONSTER_SLOT_SIZE =
  'w-[68px] h-[94px] sm:w-[clamp(78px,7.0vw,120px)] sm:h-[clamp(104px,14.8vh,146px)]';
export const HERO_SLOT_SIZE =
  'w-[98px] h-[112px] sm:w-[clamp(116px,10.6vw,170px)] sm:h-[clamp(122px,17.2vh,176px)]';
export const HAND_CARD_SIZE =
  'w-[74px] h-[104px] sm:w-[clamp(90px,8.2vw,124px)] sm:h-[clamp(114px,16.5vh,158px)]';

// Base dimensions for scaling calculations
export const BASE_MONSTER_WIDTH = 120;
export const BASE_MONSTER_HEIGHT = 146;
export const BASE_HERO_WIDTH = 170;
export const BASE_HERO_HEIGHT = 176;
export const BASE_HAND_WIDTH = 124;
export const BASE_HAND_HEIGHT = 158;

interface BattleCardTileProps {
  card: CardData;
  cachedArtMap?: Record<string, string>;
  variant: 'board' | 'hero' | 'hand';
  ownerSide?: 'player' | 'enemy';
  currentHealth?: number;
  maxHealth?: number;
  attackOverride?: number;
  powerOverride?: number;
  isCommander?: boolean;
  isSelected?: boolean;
  /** Card can be played right now (summonable this turn) — draws a blue frame. */
  isPlayable?: boolean;
  isValidTarget?: boolean;
  /** Color of the target diamonds when isValidTarget (red/green/blue/purple). */
  targetColor?: 'red' | 'green' | 'blue' | 'purple';
  isSpent?: boolean;
  /** Player board slot index, used as a hit target for custom hand dragging. */
  dataSlot?: number;
  /** Hand cards gently enlarge on hover instead of opening the big preview. */
  enlargeOnHover?: boolean;
  /** Scale multiplier for enlarge mode. Default 1.3. */
  enlargeScale?: number;
  /** Global scale multiplier for card size. Default 1.0. */
  cardScale?: number;
  /** Small direct-hover scale multiplier. Default 1.15. */
  smallHoverScale?: number;
  /** Delay (ms) before the small direct-hover scale engages. Default 0. */
  smallHoverDelayMs?: number;
  /** Transition duration (ms) of the small direct-hover scale. Default 150. */
  smallHoverDurationMs?: number;
  isDragOrigin?: boolean;
  canAcceptDrop?: boolean;
  isDraggingActive?: boolean;
  /** True only when this field monster has the Field Drag ability and remaining drags this turn. */
  canBoardDrag?: boolean;
  /** Remaining Field Drag uses this turn (displayed as a compact top-center rune tag). */
  dragsRemaining?: number;
  /** Highlight when hovered as a valid Field Drag drop destination. */
  isBoardDropHighlight?: boolean;
  animState?: 'idle' | 'hit' | 'lunge-up' | 'lunge-down' | 'summon' | 'transform';
  /** Independent concurrent hit flag (allows hit flash/shake alongside lunge/summon/transform). */
  isHit?: boolean;
  /** Independent concurrent summon flag. */
  isSummoning?: boolean;
  /** Independent concurrent transform flag. */
  isTransforming?: boolean;
  /** Independent concurrent lunge direction flag. */
  lungeDirection?: 'up' | 'down' | null;
  /** Duration for the summon slam animation. */
  animDurationMs?: number;
  effectOpen?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
  onDropCard?: (e: React.DragEvent<HTMLDivElement>) => void;
  onToggleEffect?: () => void;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onMouseDown?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onHoverStart?: (anchorEl: HTMLElement) => void;
  onHoverEnd?: () => void;
  tileRef?: (el: HTMLElement | null) => void;
  ariaLabel?: string;
  boardTargetAttr?: string;
  scrollWheelOpen?: boolean;
  scrollWheelIndex?: number;
  wheelSlots?: CardWheelSlot[];
  activeEffectMode?: EffectModeId | null;
  activeWheelEffect?: WheelEffectId | null;
  /** Persistent selected wheel effect badge shown beside the card when wheel is closed. */
  selectedWheelBadgeEffect?: WheelEffectId | null;
  scrollWheelAlignLeft?: boolean;
  /** Side the wheel opens on for this card: auto (room), left or right. */
  scrollWheelSide?: 'auto' | 'left' | 'right';
  onFieldWheelStep?: (dir: 1 | -1) => void;
  onFieldWheelSelectSlot?: (slotIndex: number) => void;
  onFieldWheelHoldStartSlot?: (slotIndex: number, e: React.MouseEvent<HTMLButtonElement>) => void;
  onFieldWheelHoldEndSlot?: (slotIndex: number) => void;
  showHoverNameplate?: boolean;
  /** Let the compact hand-card name plate wrap to two lines instead of truncating. */
  namePlateWrap?: boolean;
  /**
   * Forge/studio preview only: render the portrait crystal-clear — lifts the heavy black
   * gradient + inset shadow overlays and stops the breathe animation so the art reads
   * at full quality (battle rendering is unchanged).
   */
  clearPortraitPreview?: boolean;
  /** Continuous Target Impacts active on this board unit (burn, poison, curse, etc.). */
  activeImpacts?: ActiveBoardTargetImpact[];
  /** Rendering scale hint for TargetImpactOverlay. */
  impactVariant?: 'board' | 'hero' | 'preview';
  /** Trigger or display the card's custom multi-stage attack animation sequence overlay. */
  attackSequenceActive?: boolean;
  /** Optional 1-6 stage index to freeze on (for Studio frame inspection). */
  attackSequenceStage?: number | null;
  attackSequencePaused?: boolean;
  attackSequenceReplayKey?: number | string;
  showAttackSequenceStageBadge?: boolean;
  /** Whether the attack sequence preview loops continuously (e.g. Studio stage). */
  attackSequenceLoop?: boolean;
  /** When true, Extract Z3 Super Power is actively channeling/launching out of this card, hiding inner portrait & honoring Location ON/OFF. */
  superPowerBreakoutActive?: boolean;
  /** Trigger or display the card's Extract Y HD summoning-into-the-field sequence. */
  summonSequenceActive?: boolean;
  /** Optional 1-6 stage index to freeze on (for summon stage inspection). */
  summonSequenceStage?: number | null;
  summonSequencePaused?: boolean;
  summonSequenceReplayKey?: number | string;
  showSummonSequenceStageBadge?: boolean;
  /** Whether the summon sequence preview loops continuously (e.g. Studio stage). */
  summonSequenceLoop?: boolean;
  /** Trigger or display the card's Extract Y HD ability activation sequence (e.g. Draw 1 Card). */
  abilitySequenceActive?: boolean;
  /** Optional 1-6 stage index to freeze on (for ability stage inspection). */
  abilitySequenceStage?: number | null;
  abilitySequencePaused?: boolean;
  abilitySequenceReplayKey?: number | string;
  showAbilitySequenceStageBadge?: boolean;
  /** Whether the ability sequence preview loops continuously (e.g. Studio stage). */
  abilitySequenceLoop?: boolean;
  /** Number of full turns this board unit has survived (used for Transform mission unlock). */
  turnsSurvived?: number;
  /** Subtle Extract Y animated prepare/thinking aura (e.g. Terrabane or ready Transform). */
  prepareThinkingVfx?: boolean;
  /** Play Extract Y AbilityTriggerVfxOverlay oneshot when triggering a wheel ability without custom sheet. */
  abilityVfxActive?: boolean;
  abilityVfxTitle?: string;
  abilityVfxPrimaryColor?: string;
  abilityVfxSecondaryColor?: string;
  /** Optional circular Hero medallion & ring customization config (Hero slot). */
  heroConfig?: HeroFieldConfig;
  /** When true, skips sprite-sheet summon overlays and plays a clean small fade-in summon instead. */
  suppressSummonSheet?: boolean;
}

export const BattleCardTile: React.FC<BattleCardTileProps> = memo(function BattleCardTile({
  card,
  cachedArtMap,
  variant,
  ownerSide = 'player',
  currentHealth,
  maxHealth,
  attackOverride,
  powerOverride,
  isCommander = false,
  isSelected = false,
  isPlayable = false,
  isValidTarget = false,
  targetColor = 'red',
  isSpent = false,
  dataSlot,
  enlargeOnHover = false,
  enlargeScale = 1.3,
  cardScale = 1.0,
  smallHoverScale = 1.15,
  smallHoverDelayMs = 0,
  smallHoverDurationMs = 150,
  isDragOrigin = false,
  canAcceptDrop = false,
  isDraggingActive = false,
  canBoardDrag = false,
  dragsRemaining = 0,
  isBoardDropHighlight = false,
  animState = 'idle',
  isHit = false,
  isSummoning = false,
  isTransforming = false,
  lungeDirection = null,
  animDurationMs,
  effectOpen = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  onDropCard,
  onToggleEffect,
  onClick,
  onDoubleClick,
  onContextMenu,
  onMouseDown,
  onHoverStart,
  onHoverEnd,
  tileRef,
  ariaLabel,
  boardTargetAttr,
  scrollWheelOpen = false,
  scrollWheelIndex = 0,
  wheelSlots,
  activeEffectMode = null,
  activeWheelEffect = null,
  selectedWheelBadgeEffect = null,
  scrollWheelAlignLeft = false,
  scrollWheelSide = 'auto',
  onFieldWheelStep,
  onFieldWheelSelectSlot,
  onFieldWheelHoldStartSlot,
  onFieldWheelHoldEndSlot,
  showHoverNameplate = false,
  namePlateWrap = false,
  clearPortraitPreview = false,
  activeImpacts,
  impactVariant,
  attackSequenceActive = false,
  attackSequenceStage = null,
  attackSequencePaused = false,
  attackSequenceReplayKey,
  showAttackSequenceStageBadge = false,
  attackSequenceLoop = false,
  superPowerBreakoutActive = false,
  summonSequenceActive = false,
  summonSequenceStage = null,
  summonSequencePaused = false,
  summonSequenceReplayKey,
  showSummonSequenceStageBadge = false,
  summonSequenceLoop = false,
  abilitySequenceActive = false,
  abilitySequenceStage = null,
  abilitySequencePaused = false,
  abilitySequenceReplayKey,
  showAbilitySequenceStageBadge = false,
  abilitySequenceLoop = false,
  turnsSurvived = 0,
  prepareThinkingVfx = false,
  abilityVfxActive = false,
  abilityVfxTitle,
  abilityVfxPrimaryColor,
  abilityVfxSecondaryColor,
  heroConfig,
  suppressSummonSheet = false,
}) {
  const localRef = useRef<HTMLDivElement | null>(null);
  const [summonRevealed, setSummonRevealed] = useState(false);
  const handleSummonPhaseChange = useCallback((phase: number) => {
    if (phase >= 0.85) {
      setSummonRevealed((prev) => (prev ? prev : true));
    }
  }, []);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  const [dragOverSelf, setDragOverSelf] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [sequenceWebpReady, setSequenceWebpReady] = useState(false);
  const smallHoverTimerRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const pendingTiltRef = useRef<{ rx: number; ry: number; sx: number; sy: number } | null>(null);
  // Cache the tile rect on hover enter: reading getBoundingClientRect() on
  // every mousemove forces a layout flush while CSS animations/breathe are
  // running — a major source of hover lag after sequences/auras mount.
  const hoverRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(
    null
  );
  // Hearthstone-style held-card rotation, accumulated from pointer velocity while grabbed.
  const [grab, setGrab] = useState<{ rx: number; ry: number } | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastMouseRef = useRef<{ x: number; y: number } | null>(null);
  const onFieldWheelStepRef = useRef(onFieldWheelStep);
  onFieldWheelStepRef.current = onFieldWheelStep;
  const lastWheelTimeRef = useRef(0);
  const hasFieldWheelHandler = Boolean(onFieldWheelStep);

  useEffect(() => {
    return () => {
      if (smallHoverTimerRef.current !== null) {
        window.clearTimeout(smallHoverTimerRef.current);
        smallHoverTimerRef.current = null;
      }
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const el = localRef.current;
    if (!el || variant === 'hand' || !hasFieldWheelHandler) return;
    const handleNativeWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (now - lastWheelTimeRef.current < 25) return;
      lastWheelTimeRef.current = now;
      const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      onFieldWheelStepRef.current?.(primaryDelta >= 0 ? 1 : -1);
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, [variant, hasFieldWheelHandler]);

  const rStyle = RARITY_FRAME[card.rarity];
  const frameSpec = getCardFrameSpec(card.cardFrame);
  const styleSpec = getCardStyleSpec(card.cardStyle);
  const powerSpec = getPowerStyleSpec(card.powerStyle);
  const rarityTheme = getRarityButtonColors(card.rarity);
  const hasCustomFrame = Boolean(card.cardFrame && card.cardFrame !== 'default');
  const isCrestStyle = styleSpec.layout === 'crest-bar';
  const elemGlow = ELEMENT_AURA[card.element] || rStyle.glow;
  const isHero = variant === 'hero';
  const isSummonedMonster = variant === 'board';
  const isOnField = isHero || isSummonedMonster;

  // Options → Card Text & Effect Button (applies in hand, field, and all previews)
  const displaySettings = useCardDisplaySettings();
  const effectiveHeroConfig: HeroFieldConfig =
    heroConfig ??
    ({
      heroNames: [...displaySettings.heroNames],
      ...(displaySettings.heroCardIds !== undefined
        ? { heroCardIds: [...displaySettings.heroCardIds] }
        : {}),
      heroOverridesEnabled: displaySettings.heroOverridesEnabled,
      heroProfilesByCardId: displaySettings.heroProfilesByCardId,
      heroNoAttack: displaySettings.heroNoAttack,
    } as HeroFieldConfig);
  const resolvedHeroProfile = isHero
    ? resolveHeroCommanderProfile(card, {
        ...effectiveHeroConfig,
        heroNoAttack: ownerSide !== 'enemy' && Boolean(effectiveHeroConfig.heroNoAttack),
      })
    : null;
  const displayHp = currentHealth ?? (resolvedHeroProfile ? resolvedHeroProfile.health : card.health);
  const displayMaxHp = maxHealth ?? (resolvedHeroProfile ? resolvedHeroProfile.health : card.health);
  const cardIsHeroIdentity = isHero || isCardHero(card, effectiveHeroConfig);
  const displayAtk = isHero
    ? attackOverride !== undefined
      ? Math.max(0, attackOverride)
      : resolvedHeroProfile!.attack
    : attackOverride !== undefined
    ? Math.max(0, attackOverride)
    : card.attack;
  const showHeroAttack = isHero ? shouldDisplayHeroAttack(displayAtk, true) : true;
  const displayPower = powerOverride ?? card.power;
  const atkLabel = formatStatDisplay(displayAtk);
  const hpLabel = formatStatDisplay(displayHp);
  const powerLabel = formatStatDisplay(displayPower);
  const atkTileFontScale = atkLabel.length >= 6 ? 0.76 : atkLabel.length >= 5 ? 0.85 : 1;
  const hpTileFontScale = hpLabel.length >= 6 ? 0.76 : hpLabel.length >= 5 ? 0.85 : 1;
  const powerOrbWidthFactor = powerLabel.length >= 5 ? 1.48 : powerLabel.length === 4 ? 1.24 : 1;
  const powerOrbFontScale = powerLabel.length >= 5 ? 0.74 : powerLabel.length === 4 ? 0.84 : 1;
  const isDamaged = displayHp < displayMaxHp;
  const isCritical = displayHp > 0 && displayHp <= displayMaxHp * 0.35;

  const fieldRarityEffectDisabled = isOnField && isFieldRarityEffectDisabled(displaySettings);
  const rarityEffectDisabled =
    isRarityEffectButtonDisabled(displaySettings) || fieldRarityEffectDisabled;
  const resolvedEffectOpen = effectOpen && !rarityEffectDisabled;
  const subtitleContext: CardSubtitleContext =
    variant === 'hand' ? 'hand' : isOnField || variant === 'board' ? 'field' : 'preview';
  const showSubtitle = shouldShowCardSubtitle(displaySettings, subtitleContext);
  const showHandCardName = shouldShowHandCardName(displaySettings);
  // Options → "FIELD CARD SCALE ON HOVER" off: field cards never scale/tilt
  // on hover. A spent (already acted) field card never does either — it
  // stays put and costs zero hover re-renders.
  const fieldHoverScaleDisabled =
    isOnField && (isFieldCardHoverScaleDisabled(displaySettings) || isSpent);
  const handleToggleEffectGuarded = () => {
    if (rarityEffectDisabled) return;
    onToggleEffect?.();
  };
  const hasFoil = card.rarity === 'LEGENDARY' || card.rarity === 'EPIC' || card.rarity === 'RARE';

  // Calculate scaled dimensions (combining global slot/hand scale with independent forged card width & height)
  const cardWidthFactor = Math.max(
    0.5,
    Math.min(2.0, (card.cardWidth ?? card.cardScale ?? 100) / 100)
  );
  const cardHeightFactor = Math.max(
    0.5,
    Math.min(2.0, (card.cardHeight ?? card.cardScale ?? 100) / 100)
  );
  const typeWidthFactor = Math.max(
    0.25,
    Math.min(3.0, (card.typeWidth ?? card.typeScale ?? 100) / 100)
  );
  const typeHeightFactor = Math.max(
    0.25,
    Math.min(3.0, (card.typeHeight ?? card.typeScale ?? 100) / 100)
  );
  const slotScale = cardScale || 1.0;
  const offsetScale =
    slotScale * (isHero ? 170 / 228 : isSummonedMonster ? 120 / 228 : 124 / 228);
  const typeOffsetX = Math.round(
    Math.max(-40, Math.min(40, card.typeOffsetX ?? 0)) * offsetScale
  );
  const typeOffsetY = Math.round(
    Math.max(-40, Math.min(40, card.typeOffsetY ?? 0)) * offsetScale
  );
  const heroWidthMultiplier = isHero ? (heroConfig?.heroWidthScale ?? 100) / 100 : 1;
  const heroHeightMultiplier = isHero ? (heroConfig?.heroHeightScale ?? 100) / 100 : 1;
  const heroScaleMultiplier = isHero ? (heroConfig?.heroScale ?? 1.0) : 1.0;
  const heroTileOffsetX = isHero ? (heroConfig?.heroOffsetX ?? 0) : 0;
  const heroTileOffsetY = isHero ? (heroConfig?.heroOffsetY ?? 0) : 0;

  const scale = slotScale * Math.min(1.2, Math.max(0.68, Math.min(cardWidthFactor, cardHeightFactor)));
  const scaledWidth = isHero
    ? Math.round(BASE_HERO_WIDTH * slotScale * cardWidthFactor * heroWidthMultiplier * heroScaleMultiplier)
    : isSummonedMonster
    ? Math.round(BASE_MONSTER_WIDTH * slotScale * cardWidthFactor)
    : Math.round(BASE_HAND_WIDTH * slotScale * cardWidthFactor);
  const scaledHeight = isHero
    ? Math.round(BASE_HERO_HEIGHT * slotScale * cardHeightFactor * heroHeightMultiplier * heroScaleMultiplier)
    : isSummonedMonster
    ? Math.round(BASE_MONSTER_HEIGHT * slotScale * cardHeightFactor)
    : Math.round(BASE_HAND_HEIGHT * slotScale * cardHeightFactor);
  const boardPowerOrbPx = Math.max(14, Math.round(22 * scale));
  const topRowOrbPx = Math.max(14, Math.round((isHero ? 25 : 20) * scale));
  // Match GameCard's emblem-to-card-width ratio (28 / 228 = ~12.3%) across all field variants
  const boardEmblemPx = Math.max(11, Math.round(15 * scale));
  const topRowEmblemPx = Math.max(11, Math.round((isHero ? 21 : 15.5) * scale));
  // Match GameCard's relative (0, 0) center anchor (~13.6% left, ~9.5% top) so forged offsets align cleanly
  const boardAnchorLeftPx = Math.round(16 * slotScale);
  const boardAnchorTopPx = Math.round(14 * slotScale);
  const attackSizeFactor = Math.max(0.6, Math.min(1.6, (card.attackSize ?? 100) / 100));
  const healthSizeFactor = Math.max(0.6, Math.min(1.6, (card.healthSize ?? 100) / 100));
  const statAttackOffsetX = Math.round(
    Math.max(-24, Math.min(24, card.attackOffsetX ?? 0)) * offsetScale
  );
  const statAttackOffsetY = Math.round(
    Math.max(-24, Math.min(24, card.attackOffsetY ?? 0)) * offsetScale
  );
  const statHealthOffsetX = Math.round(
    Math.max(-24, Math.min(24, card.healthOffsetX ?? 0)) * offsetScale
  );
  const statHealthOffsetY = Math.round(
    Math.max(-24, Math.min(24, card.healthOffsetY ?? 0)) * offsetScale
  );
  const showBoardAttackIcon =
    card.attackIcon !== 'none' &&
    Boolean(card.attackIcon || card.attackIconColor);
  const showBoardHealthIcon =
    card.healthIcon !== 'none' &&
    Boolean(card.healthIcon || card.healthIconColor);
  const showTopRowAttackIcon =
    card.attackIcon !== 'none' &&
    (isHero || Boolean(card.attackIcon || card.attackIconColor));
  const showTopRowHealthIcon =
    card.healthIcon !== 'none' &&
    (isHero || Boolean(card.healthIcon || card.healthIconColor));

  const commanderColor = ownerSide === 'enemy' ? '#f97316' : '#f5b942';
  const commanderGlow = 'rgba(148,163,184,0.35)';

  const borderCol = dragOverSelf || isBoardDropHighlight
    ? '#fde047'
    : isSelected
    ? '#fde047'
    : isValidTarget
    ? '#c69742'
    : isPlayable
    ? PLAYABLE_BORDER // Cards that can be played right now are blue
    : '#8b8f96'; // Neutral grey base — no rarity/element frame colors

  // Resting outer glow: blue while the card is playable, neutral grey otherwise.
  const baseGlow = isPlayable ? PLAYABLE_GLOW : rStyle.glow;

  const hitActive = isHit || animState === 'hit';
  const summonAnimationActive = isSummoning || animState === 'summon';
  const transformActive = isTransforming || animState === 'transform';
  const effectiveLunge =
    lungeDirection ?? (animState === 'lunge-up' ? 'up' : animState === 'lunge-down' ? 'down' : null);

  const attackPlayback = resolveCardAttackPlayback(card);
  const resolvedAttackSequenceId = attackPlayback.sequenceId;
  const hasAttackAsset = Boolean(attackPlayback.gifUrl || attackPlayback.stripUrl);
  const hasAttackWebpOrFrozen = Boolean(
    hasAttackAsset || attackSequenceStage || attackSequencePaused
  );
  const attackSequencePlaying =
    resolvedAttackSequenceId !== 'none' &&
    hasAttackWebpOrFrozen &&
    Boolean(attackSequenceActive || effectiveLunge !== null);
  const hideStaticCardForAttack =
    attackSequencePlaying &&
    attackPlayback.replacesStaticCard &&
    hasAttackAsset &&
    sequenceWebpReady &&
    !attackSequencePaused;

  const keepStaticCardStillForAttack =
    Boolean(superPowerBreakoutActive) ||
    (attackSequencePlaying &&
      attackPlayback.keepCardStatic &&
      hasAttackAsset &&
      !attackSequencePaused);

  const hideArtworkForBreakout =
    Boolean(superPowerBreakoutActive) ||
    (attackSequencePlaying &&
      attackPlayback.hideArtworkOnBreakout &&
      hasAttackAsset &&
      sequenceWebpReady &&
      !attackSequencePaused);

  const summonPlayback = resolveCardSummonPlayback(card);
  const resolvedSummonSequenceId = summonPlayback.sequenceId;
  const hasSummonAsset = Boolean(summonPlayback.gifUrl || summonPlayback.stripUrl);
  const hasSummonWebpOrFrozen = Boolean(
    hasSummonAsset || summonSequenceStage || summonSequencePaused
  );
  const summonSequencePlaying =
    !suppressSummonSheet &&
    resolvedSummonSequenceId !== 'none' &&
    hasSummonWebpOrFrozen &&
    Boolean(summonSequenceActive || summonAnimationActive);
  const hideStaticCardForSummon =
    summonSequencePlaying &&
    summonPlayback.replacesStaticCard &&
    hasSummonAsset &&
    sequenceWebpReady &&
    !summonSequencePaused &&
    (summonSequenceLoop || !summonRevealed);

  const abilityPlayback = resolveCardAbilityPlayback(card);
  const resolvedAbilitySequenceId = abilityPlayback.sequenceId;
  const hasAbilityAsset = Boolean(abilityPlayback.gifUrl || abilityPlayback.stripUrl);
  const hasAbilityWebpOrFrozen = Boolean(
    hasAbilityAsset || abilitySequenceStage || abilitySequencePaused
  );
  const abilitySequencePlaying =
    resolvedAbilitySequenceId !== 'none' &&
    hasAbilityWebpOrFrozen &&
    Boolean(abilitySequenceActive);
  const hideStaticCardForAbility =
    abilitySequencePlaying &&
    abilityPlayback.replacesStaticCard &&
    hasAbilityAsset &&
    sequenceWebpReady &&
    !abilitySequencePaused;

  const hideStaticCardForSequence =
    hideStaticCardForAttack || hideStaticCardForSummon || hideStaticCardForAbility;
  const activeSequencePlaying =
    attackSequencePlaying || summonSequencePlaying || abilitySequencePlaying;

  const suppressCardLunge = hideStaticCardForAttack || keepStaticCardStillForAttack;

  const animClass = transformActive
    ? 'animate-card-transform-in-place'
    : effectiveLunge === 'up' && !suppressCardLunge
    ? 'animate-lunge-up'
    : effectiveLunge === 'down' && !suppressCardLunge
    ? 'animate-lunge-down'
    : summonAnimationActive && suppressSummonSheet
    ? 'animate-hero-fade-in'
    : summonAnimationActive && !hideStaticCardForSummon
    ? 'animate-summon-enlarge'
    : '';

  // Only playable hand cards use browser-level grab tilt; field tiles never use HTML5 drag.
  const canGrab = draggable && variant === 'hand' && isPlayable;
  const hideCursorWhileGrabbing = () => document.body.classList.add('abyssal-card-grabbing');
  const showCursorAgain = () => document.body.classList.remove('abyssal-card-grabbing');

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // Clear forge/studio previews stay pixel-stable: no 3D tilt resampling of the portrait.
    if (clearPortraitPreview) return;
    // FIELD CARD SCALE ON HOVER off (or already-acted/spent field card): hover
    // is fully inert — no tilt state writes, no re-renders, no layout reads.
    if (fieldHoverScaleDisabled) return;
    // Use the rect cached on hover-enter; fall back to a fresh read only if the
    // cache is missing/invalid (never on every move — that forces layout).
    let rect = hoverRectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      const live = e.currentTarget.getBoundingClientRect();
      if (live.width <= 0 || live.height <= 0) return;
      rect = { left: live.left, top: live.top, width: live.width, height: live.height };
      hoverRectRef.current = rect;
    }
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    pendingTiltRef.current = {
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 15,
      sx: px * 100,
      sy: py * 100,
    };
    if (tiltRafRef.current === null) {
      tiltRafRef.current = requestAnimationFrame(() => {
        tiltRafRef.current = null;
        const next = pendingTiltRef.current;
        if (!next) return;
        // Skip the state write (and full tile re-render) when the tilt values
        // barely changed — mousemove fires far more often than frames.
        setTilt((prev) => {
          if (
            prev.active &&
            Math.abs(prev.rx - next.rx) < 0.15 &&
            Math.abs(prev.ry - next.ry) < 0.15 &&
            Math.abs(prev.sx - next.sx) < 0.5 &&
            Math.abs(prev.sy - next.sy) < 0.5
          ) {
            return prev;
          }
          return { ...next, active: true };
        });
      });
    }

    // Hearthstone-style hold: the card stays centered exactly under the cursor and
    // rotates continuously with pointer velocity (pull right yaws it, vertical rolls it).
    if (pointerStartRef.current && e.buttons === 1 && canGrab) {
      const last = lastMouseRef.current ?? { x: e.clientX, y: e.clientY };
      const vx = e.clientX - last.x;
      const vy = e.clientY - last.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      setGrab((prev) => {
        const base = prev ?? { rx: 0, ry: 0 };
        const rx = Math.max(-26, Math.min(26, base.rx - vy * 0.3));
        const ry = Math.max(-34, Math.min(34, base.ry + vx * 0.34));
        return Math.abs(rx - base.rx) < 0.01 && Math.abs(ry - base.ry) < 0.01
          ? prev
          : { rx, ry };
      });
    }
  };

  const resetTilt = () => {
    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    pendingTiltRef.current = null;
    hoverRectRef.current = null;
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
    setGrab(null);
    pointerStartRef.current = null;
    lastMouseRef.current = null;
    showCursorAgain();
  };

  const handleTileMouseEnter = () => {
    // Inert field cards (scale-on-hover off / spent): no hover state, no rect
    // snapshot, no preview callbacks — hovering does nothing at all.
    if (fieldHoverScaleDisabled) return;
    // Snapshot the rect once here so mousemove tilt never forces layout.
    if (localRef.current) {
      const r = localRef.current.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        hoverRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    }
    if (smallHoverTimerRef.current !== null) {
      window.clearTimeout(smallHoverTimerRef.current);
      smallHoverTimerRef.current = null;
    }
    if (smallHoverDelayMs <= 0) {
      setHovered(true);
    } else {
      smallHoverTimerRef.current = window.setTimeout(() => {
        smallHoverTimerRef.current = null;
        setHovered(true);
      }, smallHoverDelayMs);
    }
    if (localRef.current) onHoverStart?.(localRef.current);
  };

  const handleTileMouseLeave = () => {
    if (smallHoverTimerRef.current !== null) {
      window.clearTimeout(smallHoverTimerRef.current);
      smallHoverTimerRef.current = null;
    }
    setHovered(false);
    resetTilt();
    onHoverEnd?.();
  };

  const tiltScale = dragOverSelf || isBoardDropHighlight
    ? 1.07
    : isSelected
    ? 1.07
    : isOnField && !fieldHoverScaleDisabled
    ? hovered && tilt.active
      ? smallHoverScale
      : 1
    : 1;

  const enlargeActive = enlargeOnHover && variant === 'hand' && hovered;
  // Any card on the field lifts slightly and zooms a little in place on hover or while scroll wheel is open.
  const fieldHoverZoom =
    !summonAnimationActive &&
    !keepStaticCardStillForAttack &&
    (hovered || scrollWheelOpen) &&
    isOnField &&
    !fieldHoverScaleDisabled &&
    !dragOverSelf &&
    !isBoardDropHighlight &&
    !isDragOrigin;
  const resolvedWheelSlots = wheelSlots ?? getCardWheelSlots(card);
  const transformSlot =
    resolvedWheelSlots.find((s) => isWheelSlotActive(s) && s.effectId === 'transform') ?? null;
  const transformReady = transformSlot
    ? isWheelSlotUnlocked(transformSlot, turnsSurvived)
    : false;

  // The wheel is drawn in a portal over the page, so no card or row can cover it.
  // Each card opens it on the side that has room, so it never runs off the screen.
  const [wheelPortal, setWheelPortal] = useState<{ rect: DOMRect; alignLeft: boolean } | null>(
    null
  );
  useLayoutEffect(() => {
    if (!scrollWheelOpen) {
      setWheelPortal(null);
      return;
    }
    const el = localRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const roomNeeded = 118;
      let alignLeft = scrollWheelAlignLeft;
      if (scrollWheelSide === 'left') {
        alignLeft = true;
      } else if (scrollWheelSide === 'right') {
        alignLeft = false;
      } else {
        if (!alignLeft && window.innerWidth - rect.right < roomNeeded) alignLeft = true;
        if (alignLeft && rect.left < roomNeeded) alignLeft = false;
      }
      setWheelPortal({ rect, alignLeft });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [scrollWheelOpen, scrollWheelAlignLeft, scrollWheelSide]);

  useEffect(() => {
    if (!summonSequencePlaying) {
      setSummonRevealed(false);
    }
  }, [summonSequencePlaying, summonSequenceReplayKey]);

  useEffect(() => {
    if (!activeSequencePlaying) {
      setSequenceWebpReady(false);
    }
  }, [activeSequencePlaying, resolvedAttackSequenceId, resolvedSummonSequenceId, resolvedAbilitySequenceId]);

  // Adjustable direct hover zoom (default 1.15) — lifts the card gently off the board without 3D Z-buffer clipping.
  const effectiveScale = fieldHoverZoom
    ? smallHoverScale
    : enlargeActive
    ? Math.max(tiltScale, enlargeScale)
    : tiltScale;
  const grabLift = grab !== null && canGrab && !isDragOrigin;
  const animTransitionDuration = grabLift
    ? '70ms'
    : tilt.active
    ? '0ms'
    : `${smallHoverDurationMs}ms`;
  const clampTilt = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const card3DTransform =
    summonAnimationActive || keepStaticCardStillForAttack
      ? 'none'
      : isDragOrigin
    ? 'translate3d(0, -4px, 0) scale(0.94)'
    : grabLift && grab
    ? `perspective(920px) rotateX(${clampTilt(tilt.rx * 0.4 + grab.rx, -30, 30)}deg) rotateY(${clampTilt(
        tilt.ry * 0.4 + grab.ry,
        -38,
        38
      )}deg) scale(1.14)`
    : (hovered && tilt.active) || enlargeActive || fieldHoverZoom
    ? `perspective(920px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translate3d(0, ${
        fieldHoverZoom ? -6 : 0
      }px, 0) scale(${effectiveScale})`
    : 'none';

  const wheelLayer =
    scrollWheelOpen && wheelPortal && typeof document !== 'undefined'
      ? createPortal(
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: `${wheelPortal.rect.left}px`,
              top: `${wheelPortal.rect.top}px`,
              width: `${wheelPortal.rect.width}px`,
              height: `${wheelPortal.rect.height}px`,
              pointerEvents: 'none',
              zIndex: 9999,
            }}
          >
            <CardScrollWheel
              selectedIndex={scrollWheelIndex}
              slots={resolvedWheelSlots}
              shape={card.wheelShape ?? 'octagon'}
              showRuneHalo={false}
              alignLeft={wheelPortal.alignLeft}
              anchorOffsetX={
                variant === 'board' ? Math.round(((effectiveScale - 1) * scaledWidth) / 2) : 0
              }
              anchorOffsetY={variant === 'board' && fieldHoverZoom ? -6 : 0}
              compact={variant === 'board'}
              interactive={Boolean(onFieldWheelSelectSlot)}
              turnsSurvived={turnsSurvived}
              onSelectSlot={onFieldWheelSelectSlot}
              onHoldStartSlot={onFieldWheelHoldStartSlot}
              onHoldEndSlot={onFieldWheelHoldEndSlot}
            />
          </div>,
          document.body
        )
      : null;

  const handlePointerDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (canGrab) {
      pointerStartRef.current = { x: e.clientX, y: e.clientY };
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      setGrab({ rx: 0, ry: 0 });
      hideCursorWhileGrabbing();
    }
    onMouseDown?.(e);
  };

  const handlePointerUp = () => {
    pointerStartRef.current = null;
    lastMouseRef.current = null;
    setGrab(null);
    showCursorAgain();
  };

  // Drag like picking up a physical 3D card: clone the tile, tilt it toward the pull
  // direction, lift it toward the viewer and give it a deep contact shadow as the ghost.
  const handleCardDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (isOnField || !draggable) {
      e.preventDefault();
      return;
    }
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const rx = clampTilt(tilt.rx * 0.4 + (grab?.rx ?? 0), -28, 28);
    const ry = clampTilt(tilt.ry * 0.4 + (grab?.ry ?? 0), -36, 36);
    hideCursorWhileGrabbing();
    try {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.style.cssText = `position:fixed;left:-9999px;top:0;width:${rect.width}px;height:${rect.height}px;margin:0;pointer-events:none;z-index:9999;transform:perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(34px) scale(1.07);filter:drop-shadow(0 28px 30px rgba(0,0,0,0.78)) drop-shadow(0 0 18px rgba(253,224,71,0.35));opacity:0.97;`;
      document.body.appendChild(clone);
      e.dataTransfer.setDragImage(clone, rect.width / 2, rect.height / 2);
      window.setTimeout(() => clone.remove(), 0);
    } catch {
      // Fall back to the browser's default drag snapshot
    }
    setGrab(null);
    pointerStartRef.current = null;
    lastMouseRef.current = null;
    onDragStart?.(e);
  };

  const triggerCardClick = (e?: React.MouseEvent) => {
    if (e && canGrab && pointerStartRef.current) {
      const dx = Math.abs(e.clientX - pointerStartRef.current.x);
      const dy = Math.abs(e.clientY - pointerStartRef.current.y);
      if (Math.hypot(dx, dy) > 14) {
        return; // Drag in progress
      }
    }
    soundEngine.playClick();
    onClick?.();
  };

  const dropHandlers = onDropCard
    ? {
        onDragOver: (e: React.DragEvent<HTMLDivElement>) => {
          if (!canAcceptDrop && !isValidTarget) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (!dragOverSelf) setDragOverSelf(true);
        },
        onDragLeave: () => setDragOverSelf(false),
        onDrop: (e: React.DragEvent<HTMLDivElement>) => {
          if (!canAcceptDrop && !isValidTarget) return;
          e.preventDefault();
          setDragOverSelf(false);
          onDropCard(e);
        },
      }
    : {};

  if (card.cardType === 'spell') {
    const spellCfgW = (card.spellScrollConfig?.scrollWidthPct ?? 100) / 100;
    const spellCfgH = (card.spellScrollConfig?.scrollHeightPct ?? 100) / 100;
    const spellWMult = Math.max(
      0.55,
      Math.min(1.8, (displaySettings.spellHandWidthScale ?? 1.0) * spellCfgW * cardWidthFactor)
    );
    const spellHMult = Math.max(
      0.55,
      Math.min(1.8, (displaySettings.spellHandHeightScale ?? 1.0) * spellCfgH * cardHeightFactor)
    );
    // Preserve true 896:1200 scroll frame aspect ratio across battle hand, field, and Forge Hand preview
    const spellBaseH = isSummonedMonster ? 148 : 164;
    const spellBaseW = Math.round((spellBaseH * 896) / 1200);
    const spellTileWidth = Math.round(spellBaseW * slotScale * spellWMult);
    const spellTileHeight = Math.round(spellBaseH * slotScale * spellHMult);
    const spellHlThickness = Math.max(0, Math.min(6, displaySettings.spellHighlightThickness ?? 1.5));
    const showSpellClosedName =
      showHandCardName && Boolean(card.spellScrollConfig?.showClosedTitle);

    return (
      <div
        ref={(el) => {
          localRef.current = el;
          tileRef?.(el);
        }}
        data-player-slot={dataSlot}
        data-board-target={boardTargetAttr}
        aria-label={ariaLabel || `${card.name} Spell (${displayPower} Power)`}
        onClick={triggerCardClick}
        onDoubleClick={onDoubleClick}
        draggable={isOnField ? false : draggable}
        onDragStart={isOnField ? (e) => e.preventDefault() : handleCardDragStart}
        onDragEnd={() => {
          setDragOverSelf(false);
          setGrab(null);
          pointerStartRef.current = null;
          lastMouseRef.current = null;
          showCursorAgain();
          onDragEnd?.();
        }}
        onContextMenu={(e) => {
          if (!onContextMenu) return;
          e.preventDefault();
          onContextMenu(e);
        }}
        onMouseDown={handlePointerDown}
        onMouseUp={handlePointerUp}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleTileMouseEnter}
        onMouseLeave={handleTileMouseLeave}
        className={`group/field relative isolate flex items-center justify-center overflow-visible select-none transition-transform ease-out cursor-pointer ${animClass} ${
          isDragOrigin ? 'opacity-45 scale-95' : ''
        } ${
          isSelected
            ? 'scale-[1.07] z-40'
            : enlargeActive
              ? 'z-50'
              : 'hover:z-30'
        } ${!isOnField && draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{
          width: `${spellTileWidth}px`,
          height: `${spellTileHeight}px`,
          transitionDuration: animTransitionDuration,
          willChange: tilt.active ? 'transform' : 'auto',
          transform: card3DTransform,
        } as React.CSSProperties}
      >
        <div className="relative w-full h-full shrink-0">
          <SpellScrollCard
            card={card}
            cachedArtMap={cachedArtMap}
            powerOverride={displayPower}
            sizeMode="hand"
            effectOpen={resolvedEffectOpen}
            onToggleEffect={onToggleEffect}
            disableClickToggle={!onToggleEffect}
            showNameFooterWhenClosed={showSpellClosedName}
            isPlayable={isPlayable}
            isSelected={isSelected}
            highlightThickness={spellHlThickness}
          />
        </div>
        {!scrollWheelOpen && showHoverNameplate && (
          <div className="pointer-events-none opacity-0 group-hover/field:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 -top-7 z-50 px-2 py-0.5 rounded bg-[#14100d]/95 border border-amber-400/75 shadow-lg whitespace-nowrap">
            <span
              className="font-display text-[8.5px] font-bold tracking-wide text-[#f8e7c2]"
              style={card.nameColor ? { color: card.nameColor } : undefined}
            >
              {card.name}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Distinct 3D Summoned Monster Crest Shape in Slots 1-4 & 6-9
  if (isSummonedMonster) {
    return (
      <div
        ref={(el) => {
          localRef.current = el;
          tileRef?.(el);
        }}
        data-player-slot={dataSlot}
        data-board-target={boardTargetAttr}
        onClick={triggerCardClick}
        onDoubleClick={onDoubleClick}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        {...dropHandlers}
        onContextMenu={(e) => {
          if (!onContextMenu) return;
          e.preventDefault();
          onContextMenu(e);
        }}
        onMouseDown={handlePointerDown}
        onMouseUp={handlePointerUp}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleTileMouseEnter}
        onMouseLeave={handleTileMouseLeave}
        className={`group/field relative select-none cursor-pointer ${animClass} ${
          isDragOrigin ? 'opacity-45 scale-95' : ''
        } ${
          isSelected
            ? 'scale-[1.06] z-40 ring-4 ring-amber-400 shadow-[0_0_28px_rgba(251,191,36,1)] animate-selected-glow'
            : dragOverSelf || isBoardDropHighlight
            ? 'scale-[1.06] z-30 ring-2 ring-amber-300'
            : isValidTarget
            ? 'z-30 ring-2 ring-amber-400/80 shadow-[0_12px_28px_rgba(0,0,0,0.92),0_0_22px_rgba(251,191,36,0.45)] transition-shadow duration-200'
            : fieldHoverZoom
            ? 'z-40'
            : fieldHoverScaleDisabled
            ? ''
            : 'hover:z-40'
        } ${fieldHoverZoom || scrollWheelOpen || activeSequencePlaying ? 'z-50' : ''} ${isSpent ? 'opacity-80 saturate-[0.78]' : ''} ${
          canBoardDrag ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          ...(scrollWheelOpen ? { zIndex: 80 } : {}),
          '--card-lunge-duration': `${attackPlayback.lungeDurationMs}ms`,
          '--card-lunge-ease': attackPlayback.lungeEasing,
          ...(animDurationMs ? { '--card-slam-duration': `${animDurationMs}ms` } : {}),
        } as React.CSSProperties}
      >
        <div
          className={`relative isolate w-full h-full rounded-t-[24px] sm:rounded-t-[26px] rounded-b-[11px] p-[3px] transition-transform ease-out ${
            hitActive ? 'animate-card-hit' : ''
          } ${
            hideStaticCardForSequence ? 'opacity-0' : ''
          }`}
          style={{
            ...(styleSpec.shapeVariant !== 'classic'
              ? { borderRadius: styleSpec.outerBorderRadius }
              : {}),
            transform: card3DTransform,
            transitionDuration: animTransitionDuration,
            willChange: fieldHoverZoom || tilt.active ? 'transform' : 'auto',
            background: hasCustomFrame
              ? frameSpec.outerBg
              : 'linear-gradient(165deg, #6b563c 0%, #241d17 50%, #443524 100%)',
            border: `2px solid ${
              isSelected || isValidTarget || isPlayable
                ? borderCol
                : hasCustomFrame
                ? frameSpec.borderColor
                : borderCol
            }`,
            boxShadow: fieldHoverZoom
              ? '0 0 0 2px rgba(253,230,138,0.92), 0 0 34px rgba(253,230,138,0.72), 0 18px 40px rgba(0,0,0,0.94)'
              : dragOverSelf || isBoardDropHighlight
              ? '0 0 28px rgba(253,224,71,0.92), 0 6px 0 #1f1711, 0 16px 28px rgba(0,0,0,0.95)'
              : isSelected
              ? '0 0 24px rgba(253,224,71,0.88), 0 6px 0 #1f1711, 0 14px 28px rgba(0,0,0,0.94)'
              : isValidTarget
              ? '0 0 18px rgba(198,151,66,0.28), 0 6px 0 #1b1510, 0 16px 28px rgba(0,0,0,0.92)'
              : hasCustomFrame
              ? frameSpec.glowShadow
              : `0 6px 0 #1c1510, 0 0 ${isPlayable ? 24 : 16}px ${baseGlow}, 0 0 22px ${elemGlow}, 0 14px 24px rgba(0,0,0,0.9)`,
          }}
        >
          {/* Specular Parallax 3D Sheen */}
          {(tilt.active || fieldHoverZoom) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-t-[22px] rounded-b-[9px] z-30"
              style={{
                ...(styleSpec.shapeVariant !== 'classic'
                  ? { borderRadius: styleSpec.innerBorderRadius }
                  : {}),
                background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,244,214,0.24) 0%, transparent 62%)`,
              }}
            />
          )}

          {/* Subtle cinematic targeted vignette */}
          {isValidTarget && !hideStaticCardForSequence && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300 shadow-[inset_0_0_22px_rgba(0,0,0,0.65)]"
            />
          )}

          {hasCustomFrame && (
            <CardFrameOrnament
              frameId={card.cardFrame}
              compact
            />
          )}

      <div
        className="relative w-full h-full rounded-t-[19px] sm:rounded-t-[21px] rounded-b-[8px] overflow-hidden bg-[#100e13] border flex flex-col"
        style={{
          ...(styleSpec.shapeVariant !== 'classic'
            ? { borderRadius: styleSpec.innerBorderRadius }
            : {}),
          borderColor: hasCustomFrame ? frameSpec.innerBorderColor : '#6a5337',
        }}
      >
            {/* Full-Arch Interactive Creature Portrait Button */}
            <button
              type="button"
              aria-label={ariaLabel || `${card.name} (${displayAtk} Attack, ${displayHp} Health)`}
              className="relative flex-1 w-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              style={{
                ...(styleSpec.artBorderRadius ? { borderRadius: styleSpec.artBorderRadius } : {}),
                ...(styleSpec.artClipPath ? { clipPath: styleSpec.artClipPath } : {}),
              }}
            >
              {hideArtworkForBreakout && attackPlayback.showBreakoutLocation && attackPlayback.locationBgUrl && (
                <img
                  src={attackPlayback.locationBgUrl}
                  alt=""
                  aria-hidden="true"
                  data-testid="breakout-location-backdrop"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className={hideArtworkForBreakout ? 'w-full h-full opacity-0 transition-opacity duration-75' : 'w-full h-full'}>
                <FantasyArt
                  artKey={card.artKey}
                  customArtUrl={card.customArtUrl}
                  cachedArtMap={cachedArtMap}
                  alt={card.name}
                  className={
                    !isSpent && !clearPortraitPreview && !fieldHoverZoom && !activeSequencePlaying
                      ? 'animate-card-breathe'
                      : ''
                  }
                  artScale={card.artScale}
                  artPanX={card.artPanX}
                  artPanY={card.artPanY}
                />
              </div>
              <div
                className={`pointer-events-none absolute inset-0 ${
                  clearPortraitPreview
                    ? 'shadow-[inset_0_0_18px_rgba(0,0,0,0.3)]'
                    : 'shadow-[inset_0_0_18px_rgba(0,0,0,0.8)]'
                }`}
                style={{
                  background: clearPortraitPreview
                    ? 'linear-gradient(to bottom, rgba(10,8,12,0.12) 0%, transparent 30%, transparent 70%, rgba(10,8,12,0.35) 100%)'
                    : 'linear-gradient(to bottom, rgba(10,8,12,0.42) 0%, transparent 30%, transparent 64%, rgba(10,8,12,0.88) 100%)',
                }}
              />

              {hasFoil && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 animate-foil-glint z-10"
                  style={{
                    background:
                      'linear-gradient(105deg, transparent 36%, rgba(255,235,175,0.16) 50%, transparent 64%)',
                  }}
                />
              )}

              {hitActive && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-hit-flash bg-gradient-to-b from-white/75 via-rose-500/65 to-red-700/75 z-20"
                />
              )}

              {/* Semi-Transparent CARD EFFECT OVERLAY */}
              {resolvedEffectOpen && (
                <div
                  className="absolute inset-1 rounded-t-[15px] rounded-b-[6px] px-1.5 py-1.5 z-20 border border-amber-400/80 flex flex-col justify-center text-center shadow-[0_6px_16px_rgba(0,0,0,0.92)]"
                  style={{ background: 'rgba(15, 12, 18, 0.92)' }}
                >
                  <div
                    className="font-display font-bold text-[8px] leading-tight mb-0.5 truncate"
                    style={{ color: card.nameColor || rarityTheme.textColor }}
                  >
                    {card.name}
                  </div>
                  <p className="text-[7px] sm:text-[7.5px] text-[#f5efe2] leading-snug line-clamp-5 whitespace-pre-line">
                    {card.effectText?.trim() ? (
                      renderEffectText(card.effectText)
                    ) : (
                      <span className="text-[#a89b84] italic">No card effect.</span>
                    )}
                  </p>
                </div>
              )}
            </button>

            {/* Non-Overlapping 3-Column Bottom Stat Bar: ATTACK | RARITY GEM | HEALTH */}
            <div
              className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-0.5 px-1 sm:px-1.5 py-0.5 sm:py-1 border-t shrink-0 cursor-pointer"
              style={{
                background: styleSpec.footerBg,
                borderColor: hasCustomFrame ? frameSpec.innerBorderColor : styleSpec.footerBorder,
              }}
            >
              {showHeroAttack ? (
                <div
                  className="relative flex items-center gap-0.5 justify-self-start min-w-0"
                  style={
                    statAttackOffsetX !== 0 || statAttackOffsetY !== 0
                      ? {
                          transform: `translate(${statAttackOffsetX}px, ${statAttackOffsetY}px)`,
                          zIndex: 20,
                        }
                      : undefined
                  }
                >
                  {showBoardAttackIcon && (
                    <AttackStatIcon
                      icon={card.attackIcon}
                      color={card.attackIconColor}
                      sizePx={Math.max(7, Math.round(8.5 * scale * attackSizeFactor))}
                    />
                  )}
                  <span
                    className={`font-display font-bold tabular-nums tracking-tight leading-none whitespace-nowrap ${
                      card.attackColor ? '' : 'text-sky-200'
                    }`}
                    style={{
                      fontSize: `${Math.max(5.5, Math.round(9.5 * scale * attackSizeFactor * atkTileFontScale))}px`,
                      ...(card.attackColor ? { color: card.attackColor } : {}),
                    }}
                  >
                    {atkLabel}
                  </span>
                </div>
              ) : (
                <div className="justify-self-start min-w-0" />
              )}

              {card.crestButton && card.crestButton !== 'default' ? (
                <button
                  type="button"
                  disabled={rarityEffectDisabled}
                  tabIndex={fieldRarityEffectDisabled ? -1 : undefined}
                  onClick={(e) => {
                    if (rarityEffectDisabled) return;
                    e.stopPropagation();
                    soundEngine.playCardOverlay();
                    handleToggleEffectGuarded();
                  }}
                  aria-expanded={resolvedEffectOpen}
                  aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                  title={
                    fieldRarityEffectDisabled
                      ? undefined
                      : rarityEffectDisabled
                      ? 'Effect button disabled in Options (search: rarity)'
                      : 'Click to toggle Card Effect Overlay'
                  }
                  className={`group relative z-10 justify-self-center shrink-0 inline-flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    fieldRarityEffectDisabled
                      ? 'pointer-events-none'
                      : rarityEffectDisabled
                      ? 'cursor-default'
                      : 'hover:scale-110 cursor-pointer'
                  }`}
                >
                  <CrestButtonEmblem
                    crestButton={card.crestButton}
                    rarity={card.rarity}
                    sizePx={16}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={rarityEffectDisabled}
                  tabIndex={fieldRarityEffectDisabled ? -1 : undefined}
                  onClick={(e) => {
                    if (rarityEffectDisabled) return;
                    e.stopPropagation();
                    soundEngine.playCardOverlay();
                    handleToggleEffectGuarded();
                  }}
                  aria-expanded={resolvedEffectOpen}
                  aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                  title={
                    fieldRarityEffectDisabled
                      ? undefined
                      : rarityEffectDisabled
                      ? 'Effect button disabled in Options (search: rarity)'
                      : 'Click to toggle Card Effect Overlay'
                  }
                  className={
                    isCrestStyle
                      ? `group relative z-10 overflow-hidden justify-self-center shrink-0 px-1.5 py-0.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow transition-all duration-150 ${
                          fieldRarityEffectDisabled
                            ? 'pointer-events-none'
                            : rarityEffectDisabled
                            ? 'cursor-default'
                            : 'cursor-pointer hover:scale-[1.06]'
                        }`
                      : `group relative z-10 justify-self-center shrink-0 overflow-hidden w-3.5 sm:w-4 xl:w-5 h-3.5 sm:h-4 flex items-center justify-center rounded border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow ${
                          fieldRarityEffectDisabled
                            ? 'pointer-events-none'
                            : rarityEffectDisabled
                            ? 'cursor-default'
                            : 'hover:scale-[1.06] cursor-pointer'
                        }`
                  }
                  style={
                    isCrestStyle
                      ? {
                          background: rarityTheme.tileBg,
                          borderColor: rarityTheme.border,
                          borderRadius: styleSpec.tileButtonRadius,
                          ...(styleSpec.crestClipPath
                            ? { clipPath: styleSpec.crestClipPath }
                            : {}),
                        }
                      : {
                          background: rarityTheme.tileBg,
                          borderColor: rarityTheme.border,
                        }
                  }
                >
                  {isCrestStyle ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 border"
                        style={{
                          background: rarityTheme.tileHoverBg,
                          borderColor: rarityTheme.hoverBorder,
                          borderRadius: styleSpec.tileButtonRadius,
                          boxShadow: rarityTheme.hoverGlow,
                        }}
                      />
                      <span
                        className="relative block font-display font-bold text-[5.5px] sm:text-[6.5px] tracking-wider leading-none transition-all duration-150 group-hover:brightness-125"
                        style={{ color: rarityTheme.textColor }}
                      >
                        {card.rarity.slice(0, 4)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-150 border"
                        style={{
                          background: rarityTheme.tileHoverBg,
                          borderColor: rarityTheme.hoverBorder,
                          boxShadow: rarityTheme.hoverGlow,
                        }}
                      />
                      <div className="relative scale-[0.34] sm:scale-[0.38] xl:scale-[0.46] origin-center transition-transform duration-150 group-hover:scale-[0.38] sm:group-hover:scale-[0.42] xl:group-hover:scale-[0.5]">
                        <RarityGemIcon rarity={card.rarity} />
                      </div>
                    </>
                  )}
                </button>
              )}

              <div
                className="relative flex items-center gap-0.5 justify-self-end min-w-0"
                style={
                  statHealthOffsetX !== 0 || statHealthOffsetY !== 0
                    ? {
                        transform: `translate(${statHealthOffsetX}px, ${statHealthOffsetY}px)`,
                        zIndex: 20,
                      }
                    : undefined
                }
              >
                <span
                  className={`font-display font-bold tabular-nums tracking-tight leading-none whitespace-nowrap ${
                    isCritical
                      ? 'text-red-400'
                      : isDamaged
                      ? 'text-amber-300'
                      : card.healthColor
                      ? ''
                      : 'text-rose-200'
                  }`}
                  style={{
                    fontSize: `${Math.max(5.5, Math.round(9.5 * scale * healthSizeFactor * hpTileFontScale))}px`,
                    ...(!isCritical && !isDamaged && card.healthColor
                      ? { color: card.healthColor }
                      : {}),
                  }}
                >
                  {hpLabel}
                </span>
                {showBoardHealthIcon && (
                  <HealthStatIcon
                    icon={card.healthIcon}
                    color={card.healthIconColor}
                    sizePx={Math.max(7, Math.round(8.5 * scale * healthSizeFactor))}
                    isCritical={isCritical}
                  />
                )}
              </div>
            </div>

            {card.subtitle && showSubtitle && (
              <div
                className="px-1 py-[1px] border-t text-center truncate italic tracking-wide shrink-0"
                style={{
                  fontSize: `${Math.max(5.5, Math.round(6.5 * scale))}px`,
                  background: styleSpec.subtitleBg,
                  borderColor: styleSpec.subtitleBorder,
                  color: styleSpec.subtitleTextColor,
                }}
              >
                {card.subtitle}
              </div>
            )}
          </div>

          {/* Top-Left Element Emblem Medallion (Type on top-left, aligned proportionally with GameCard) */}
          <div
            className="pointer-events-none absolute flex items-center justify-center z-40"
            style={{
              top: `${boardAnchorTopPx + typeOffsetY}px`,
              left: `${boardAnchorLeftPx + typeOffsetX}px`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <ElementEmblem
              element={card.element}
              secondaryElement={card.secondaryElement}
              shape={card.typeShape}
              scaleX={typeWidthFactor}
              scaleY={typeHeightFactor}
              sizePx={boardEmblemPx}
              className="shadow-[0_0_10px_rgba(0,0,0,0.85)]"
            />
          </div>

          {/* Top-Right 3D POWER Orb (Power on top-right, rendered above frame ornaments) */}
          <div
            className="pointer-events-none absolute -top-1.5 -right-1.5 rounded-full flex items-center justify-center border z-40 px-0.5"
            style={{
              width: `${Math.round(boardPowerOrbPx * powerOrbWidthFactor)}px`,
              height: `${boardPowerOrbPx}px`,
              borderColor: powerSpec.borderColor,
              background: powerSpec.gradient,
              boxShadow: powerSpec.shadow,
            }}
          >
            <span
              className="font-display font-extrabold text-white tabular-nums tracking-tight leading-none"
              style={{ fontSize: `${Math.max(6, Math.round(9 * scale * powerOrbFontScale))}px` }}
            >
              {powerLabel}
            </span>
          </div>

          {canBoardDrag && dragsRemaining > 0 && !hideStaticCardForSequence && (
            <div
              title={`Field Drag: ${dragsRemaining} ${dragsRemaining === 1 ? 'drag' : 'drags'} left this turn`}
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-40 px-1.5 py-[1px] rounded-[4px] bg-[#1a130c]/95 border border-amber-400/85 shadow-[0_2px_8px_rgba(0,0,0,0.9)] flex items-center gap-0.5"
            >
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-amber-300 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 5h10M9 2l3 3-3 3M14 11H4M7 8l-3 3 3 3" />
              </svg>
              <span className="font-mono-nums text-[8px] font-extrabold text-amber-200 leading-none">
                {dragsRemaining}
              </span>
            </div>
          )}

          {(() => {
            const badgeEffect =
              activeWheelEffect && activeWheelEffect !== 'strike'
                ? activeWheelEffect
                : selectedWheelBadgeEffect && selectedWheelBadgeEffect !== 'strike'
                ? selectedWheelBadgeEffect
                : null;
            if (!badgeEffect || scrollWheelOpen) return null;
            return (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 z-30 scale-[0.78] drop-shadow-[0_0_10px_rgba(249,115,22,0.75)]"
              >
                <WheelEffectBadge effectId={badgeEffect} size="sm" />
              </div>
            );
          })()}

          {!hideStaticCardForSequence && activeImpacts && activeImpacts.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-30">
              {activeImpacts.map((imp) => (
                <TargetImpactOverlay
                  key={`${imp.effectId}-${imp.artworkId}`}
                  artworkId={imp.artworkId}
                  speed={imp.speed}
                  transparency={imp.transparency}
                  variant={impactVariant ?? 'board'}
                />
              ))}
            </div>
          )}
        </div>

        {attackSequencePlaying && (
          <CardAttackSequenceOverlay
            mode="attack"
            sequenceId={resolvedAttackSequenceId}
            stageNumber={attackSequenceStage}
            paused={attackSequencePaused}
            replayKey={attackSequenceReplayKey}
            showStageBadge={showAttackSequenceStageBadge}
            speed={attackPlayback.speed}
            smoothness={attackPlayback.smoothness}
            customStripUrl={attackPlayback.stripUrl}
            customFrameCount={attackPlayback.frameCount}
            customGifUrl={attackPlayback.gifUrl}
            boxWidthPct={attackPlayback.boxWidthPct}
            boxHeightPct={attackPlayback.boxHeightPct}
            centerLeftPct={attackPlayback.centerLeftPct}
            centerTopPct={attackPlayback.centerTopPct}
            loop={attackSequenceLoop}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {summonSequencePlaying && (
          <CardAttackSequenceOverlay
            mode="summon"
            sequenceId={resolvedSummonSequenceId}
            stageNumber={summonSequenceStage}
            paused={summonSequencePaused}
            replayKey={summonSequenceReplayKey}
            showStageBadge={showSummonSequenceStageBadge}
            speed={summonPlayback.speed}
            smoothness={summonPlayback.smoothness}
            customStripUrl={summonPlayback.stripUrl}
            customFrameCount={summonPlayback.frameCount}
            customGifUrl={summonPlayback.gifUrl}
            boxWidthPct={summonPlayback.boxWidthPct}
            boxHeightPct={summonPlayback.boxHeightPct}
            centerLeftPct={summonPlayback.centerLeftPct}
            centerTopPct={summonPlayback.centerTopPct}
            loop={summonSequenceLoop}
            onPhaseChange={handleSummonPhaseChange}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {abilitySequencePlaying && (
          <CardAttackSequenceOverlay
            mode="ability"
            sequenceId={resolvedAbilitySequenceId}
            stageNumber={abilitySequenceStage}
            paused={abilitySequencePaused}
            replayKey={abilitySequenceReplayKey}
            showStageBadge={showAbilitySequenceStageBadge}
            speed={abilityPlayback.speed}
            smoothness={abilityPlayback.smoothness}
            customStripUrl={abilityPlayback.stripUrl}
            customFrameCount={abilityPlayback.frameCount}
            customGifUrl={abilityPlayback.gifUrl}
            boxWidthPct={abilityPlayback.boxWidthPct}
            boxHeightPct={abilityPlayback.boxHeightPct}
            centerLeftPct={abilityPlayback.centerLeftPct}
            centerTopPct={abilityPlayback.centerTopPct}
            loop={abilitySequenceLoop}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {wheelLayer}
      </div>
    );
  }

  // Circular Sculpted Hero Medallion Mode (Center Slot 5 when enabled in Libraries -> Heroes)
  if (isHero && heroConfig?.circleShapeEnabled) {
    const baseSlotDiameterPx = Math.max(
      96,
      Math.round(152 * slotScale * (heroConfig.circleScale ?? 1))
    );
    const overallScale = (heroConfig.heroScale ?? 1.0) * (heroConfig.circleScale ?? 1.0);
    const widthMul = (heroConfig.heroWidthScale ?? 100) / 100;
    const heightMul = (heroConfig.heroHeightScale ?? 100) / 100;
    const heroOffsetX = heroConfig.heroOffsetX ?? 0;
    const heroOffsetY = heroConfig.heroOffsetY ?? 0;

    const baseSizePx = Math.max(
      60,
      Math.round(152 * slotScale * overallScale)
    );
    const heroWidthPx = Math.max(40, Math.round(baseSizePx * widthMul));
    const heroHeightPx = Math.max(40, Math.round(baseSizePx * heightMul));
    return (
      <div
        className={`relative shrink-0 flex items-center justify-center ${
          scrollWheelOpen
            ? 'z-[80]'
            : isSelected || fieldHoverZoom || activeSequencePlaying
              ? 'z-50'
              : fieldHoverScaleDisabled
                ? 'z-20'
                : 'z-20 hover:z-40'
        }`}
        style={{
          width: `${baseSlotDiameterPx}px`,
          height: `${baseSlotDiameterPx}px`,
        }}
      >
        <div
          className="absolute"
          style={{
            left: `calc(50% + ${heroOffsetX}px)`,
            top: `calc(50% + ${heroOffsetY}px)`,
            width: `${heroWidthPx}px`,
            height: `${heroHeightPx}px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            ref={(el) => {
              localRef.current = el;
              tileRef?.(el);
            }}
            data-player-slot={dataSlot}
            data-board-target={boardTargetAttr}
            onClick={triggerCardClick}
            onDoubleClick={onDoubleClick}
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            {...dropHandlers}
            onContextMenu={(e) => {
              if (!onContextMenu) return;
              e.preventDefault();
              onContextMenu(e);
            }}
            onMouseDown={handlePointerDown}
            onMouseUp={handlePointerUp}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleTileMouseEnter}
            onMouseLeave={handleTileMouseLeave}
            className={`group/field relative isolate w-full h-full rounded-full select-none cursor-pointer flex items-center justify-center ${animClass} ${
              isDragOrigin ? 'opacity-45 scale-95' : ''
            } ${isSelected ? 'scale-[1.06]' : ''}`}
            style={{
              '--card-lunge-duration': `${attackPlayback.lungeDurationMs}ms`,
              '--card-lunge-ease': attackPlayback.lungeEasing,
              ...(animDurationMs ? { '--card-slam-duration': `${animDurationMs}ms` } : {}),
            } as React.CSSProperties}
          >
            <div
              className={`relative w-full h-full flex items-center justify-center transition-transform ease-out ${
                hideStaticCardForSequence ? 'opacity-0' : ''
              }`}
              style={{
                transform: card3DTransform,
                transitionDuration: animTransitionDuration,
                willChange: fieldHoverZoom || tilt.active ? 'transform' : 'auto',
              }}
            >
              <HeroCircleMedallion
                card={card}
                cachedArtMap={cachedArtMap}
                side={ownerSide}
                heroConfig={heroConfig}
                currentHealth={displayHp}
                maxHealth={displayMaxHp}
                attackOverride={displayAtk}
                powerOverride={displayPower}
                diameterPx={baseSizePx}
                widthPx={heroWidthPx}
                heightPx={heroHeightPx}
                isSelected={isSelected || dragOverSelf || isBoardDropHighlight}
                isValidTarget={isValidTarget}
                isSpent={isSpent}
                hitActive={hitActive}
                hidePortraitForBreakout={hideArtworkForBreakout}
                locationBgUrl={attackPlayback.locationBgUrl}
                showBreakoutLocation={attackPlayback.showBreakoutLocation}
                effectOpen={resolvedEffectOpen}
                onToggleEffect={handleToggleEffectGuarded}
                rarityEffectDisabled={rarityEffectDisabled}
              />
            </div>

        {!hideStaticCardForSequence && activeImpacts && activeImpacts.length > 0 && (
          <div className="pointer-events-none absolute inset-0 rounded-full z-30">
            {activeImpacts.map((imp) => (
              <TargetImpactOverlay
                key={`${imp.effectId}-${imp.artworkId}`}
                artworkId={imp.artworkId}
                speed={imp.speed}
                transparency={imp.transparency}
                variant={impactVariant ?? 'hero'}
              />
            ))}
          </div>
        )}

        {attackSequencePlaying && (
          <CardAttackSequenceOverlay
            mode="attack"
            sequenceId={resolvedAttackSequenceId}
            stageNumber={attackSequenceStage}
            paused={attackSequencePaused}
            replayKey={attackSequenceReplayKey}
            showStageBadge={showAttackSequenceStageBadge}
            speed={attackPlayback.speed}
            smoothness={attackPlayback.smoothness}
            customStripUrl={attackPlayback.stripUrl}
            customFrameCount={attackPlayback.frameCount}
            customGifUrl={attackPlayback.gifUrl}
            boxWidthPct={attackPlayback.boxWidthPct}
            boxHeightPct={attackPlayback.boxHeightPct}
            centerLeftPct={attackPlayback.centerLeftPct}
            centerTopPct={attackPlayback.centerTopPct}
            loop={attackSequenceLoop}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {summonSequencePlaying && (
          <CardAttackSequenceOverlay
            mode="summon"
            sequenceId={resolvedSummonSequenceId}
            stageNumber={summonSequenceStage}
            paused={summonSequencePaused}
            replayKey={summonSequenceReplayKey}
            showStageBadge={showSummonSequenceStageBadge}
            speed={summonPlayback.speed}
            smoothness={summonPlayback.smoothness}
            customStripUrl={summonPlayback.stripUrl}
            customFrameCount={summonPlayback.frameCount}
            customGifUrl={summonPlayback.gifUrl}
            boxWidthPct={summonPlayback.boxWidthPct}
            boxHeightPct={summonPlayback.boxHeightPct}
            centerLeftPct={summonPlayback.centerLeftPct}
            centerTopPct={summonPlayback.centerTopPct}
            loop={summonSequenceLoop}
            onPhaseChange={handleSummonPhaseChange}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {abilitySequencePlaying && (
          <CardAttackSequenceOverlay
            mode="ability"
            sequenceId={resolvedAbilitySequenceId}
            stageNumber={abilitySequenceStage}
            paused={abilitySequencePaused}
            replayKey={abilitySequenceReplayKey}
            showStageBadge={showAbilitySequenceStageBadge}
            speed={abilityPlayback.speed}
            smoothness={abilityPlayback.smoothness}
            customStripUrl={abilityPlayback.stripUrl}
            customFrameCount={abilityPlayback.frameCount}
            customGifUrl={abilityPlayback.gifUrl}
            boxWidthPct={abilityPlayback.boxWidthPct}
            boxHeightPct={abilityPlayback.boxHeightPct}
            centerLeftPct={abilityPlayback.centerLeftPct}
            centerTopPct={abilityPlayback.centerTopPct}
            loop={abilitySequenceLoop}
            onReadyChange={setSequenceWebpReady}
            usePortal={false}
          />
        )}

        {(() => {
          const badgeEffect =
            activeWheelEffect && activeWheelEffect !== 'strike'
              ? activeWheelEffect
              : selectedWheelBadgeEffect && selectedWheelBadgeEffect !== 'strike'
              ? selectedWheelBadgeEffect
              : null;
          if (!badgeEffect || scrollWheelOpen) return null;
          return (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 z-30 scale-[0.82] drop-shadow-[0_0_10px_rgba(249,115,22,0.75)]"
            >
              <WheelEffectBadge effectId={badgeEffect} size="sm" />
            </div>
          );
        })()}
        {wheelLayer}

        {!scrollWheelOpen && showHoverNameplate && (
          <div
            className={`pointer-events-none opacity-0 group-hover/field:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 ${
              ownerSide === 'enemy' ? '-bottom-8' : '-top-7'
            } z-50 px-2 py-0.5 rounded bg-[#14100d]/95 border border-amber-400/75 shadow-lg whitespace-nowrap`}
          >
            <span
              className="font-display text-[8.5px] font-bold tracking-wide text-[#f8e7c2]"
              style={card.nameColor ? { color: card.nameColor } : undefined}
            >
              {card.name}
            </span>
          </div>
        )}
          </div>
        </div>
      </div>
    );
  }

  // 3D Hero Centerpiece (Slot 5) & Fanned Hand Cards
  const cardTileNode = (
    <div
      ref={(el) => {
        localRef.current = el;
        tileRef?.(el);
      }}
      data-player-slot={dataSlot}
      data-board-target={boardTargetAttr}
      onClick={triggerCardClick}
      onDoubleClick={onDoubleClick}
      draggable={isOnField ? false : draggable}
      onDragStart={isOnField ? (e) => e.preventDefault() : handleCardDragStart}
      onDragEnd={() => {
        setDragOverSelf(false);
        setGrab(null);
        pointerStartRef.current = null;
        lastMouseRef.current = null;
        showCursorAgain();
        onDragEnd?.();
      }}
      {...dropHandlers}
      onContextMenu={(e) => {
        if (!onContextMenu) return;
        e.preventDefault();
        onContextMenu(e);
      }}
      onMouseDown={handlePointerDown}
      onMouseUp={handlePointerUp}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleTileMouseEnter}
      onMouseLeave={handleTileMouseLeave}
      className={`group/field relative isolate rounded-[10px] p-[3.5px] select-none transition-transform ease-out cursor-pointer ${animClass} ${
        isDragOrigin ? 'opacity-45 scale-95' : ''
      } ${
        isSelected
          ? 'scale-[1.06] z-40 ring-4 ring-amber-400 shadow-[0_0_28px_rgba(251,191,36,1)] animate-selected-glow'
          : dragOverSelf || isBoardDropHighlight
          ? 'scale-[1.06] z-30 ring-2 ring-amber-300'
          : isValidTarget
          ? 'z-30 ring-2 ring-amber-400/80 shadow-[0_12px_28px_rgba(0,0,0,0.92),0_0_22px_rgba(251,191,36,0.45)] transition-shadow duration-200'
          : isOnField
          ? fieldHoverScaleDisabled
            ? ''
            : 'hover:z-40'
          : 'hover:z-30'
      } ${enlargeActive || fieldHoverZoom || scrollWheelOpen || activeSequencePlaying ? 'z-50' : ''} ${isSpent && isHero ? 'opacity-80 saturate-[0.78]' : ''} ${
        !isOnField && draggable ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          borderRadius: styleSpec.outerBorderRadius,
          transitionDuration: animTransitionDuration,
          willChange: fieldHoverZoom || tilt.active ? 'transform' : 'auto',
          '--card-lunge-duration': `${attackPlayback.lungeDurationMs}ms`,
          '--card-lunge-ease': attackPlayback.lungeEasing,
          ...(scrollWheelOpen ? { zIndex: 80 } : {}),
          transform: card3DTransform,
          background: hideStaticCardForSequence
            ? 'transparent'
            : hasCustomFrame
            ? frameSpec.outerBg
            : 'linear-gradient(165deg, #624e35 0%, #241d17 48%, #413322 100%)',
          border: hideStaticCardForSequence
            ? '2px solid transparent'
            : `2px solid ${
                isSelected || isValidTarget || isPlayable || isBoardDropHighlight
                  ? borderCol
                  : hasCustomFrame
                  ? frameSpec.borderColor
                  : borderCol
              }`,
          boxShadow: hideStaticCardForSequence
            ? 'none'
            : fieldHoverZoom
            ? '0 0 0 2px rgba(253,230,138,0.92), 0 0 34px rgba(253,230,138,0.72), 0 18px 40px rgba(0,0,0,0.94)'
            : dragOverSelf || isBoardDropHighlight
            ? '0 0 28px rgba(253,224,71,0.92), 0 6px 0 #1c1510, 0 16px 30px rgba(0,0,0,0.95)'
            : isSelected
            ? '0 0 26px rgba(253,224,71,0.9), 0 6px 0 #1c1510, 0 16px 30px rgba(0,0,0,0.94)'
            : isValidTarget
            ? '0 0 18px rgba(198,151,66,0.28), 0 6px 0 #1b1510, 0 16px 28px rgba(0,0,0,0.92)'
            : hasCustomFrame
            ? frameSpec.glowShadow
            : isCommander || isHero
            ? `0 6px 0 #1d1510, 0 0 26px ${commanderGlow}, 0 0 32px ${elemGlow}, 0 16px 32px rgba(0,0,0,0.95)`
            : `0 5px 0 #1a1410, 0 0 ${isPlayable ? 24 : 15}px ${baseGlow}, 0 12px 24px rgba(0,0,0,0.9)`,
        } as React.CSSProperties}
      >
      {/* 3D Specular Parallax Glare */}
      {(tilt.active || fieldHoverZoom) && !hideStaticCardForSequence && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[9px] z-30"
          style={{
            borderRadius: styleSpec.innerBorderRadius,
            background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,244,214,0.22) 0%, transparent 60%)`,
          }}
        />
      )}

      {/* Subtle cinematic targeted vignette */}
      {isValidTarget && !hideStaticCardForSequence && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300 shadow-[inset_0_0_22px_rgba(0,0,0,0.65)]"
        />
      )}

      {hasCustomFrame && !hideStaticCardForSequence && (
        <CardFrameOrnament
          frameId={card.cardFrame}
          compact
        />
      )}

      <div
        className={`relative w-full h-full rounded-[7px] overflow-hidden bg-[#121014] border flex flex-col ${
          hitActive ? 'animate-card-hit' : ''
        } ${
          hideStaticCardForSequence ? 'opacity-0' : ''
        }`}
        style={{
          borderRadius: styleSpec.innerBorderRadius,
          borderColor: hasCustomFrame ? frameSpec.innerBorderColor : '#5b4831',
        }}
      >
        {/* Interactive Full-Bleed Monster Artwork Button */}
        <button
          type="button"
          aria-label={ariaLabel || `${card.name} (${displayAtk} Attack, ${displayHp} Health)`}
          className="relative flex-1 w-full bg-[#0b0d12] overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          style={{
            ...(styleSpec.artBorderRadius ? { borderRadius: styleSpec.artBorderRadius } : {}),
            ...(styleSpec.artClipPath ? { clipPath: styleSpec.artClipPath } : {}),
          }}
        >
          {hideArtworkForBreakout && attackPlayback.showBreakoutLocation && attackPlayback.locationBgUrl && (
            <img
              src={attackPlayback.locationBgUrl}
              alt=""
              aria-hidden="true"
              data-testid="breakout-location-backdrop"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className={hideArtworkForBreakout ? 'w-full h-full opacity-0 transition-opacity duration-75' : 'w-full h-full'}>
            <FantasyArt
              artKey={card.artKey}
              customArtUrl={card.customArtUrl}
              cachedArtMap={cachedArtMap}
              alt={card.name}
              className={
                isHero && !isSpent && !clearPortraitPreview && !fieldHoverZoom && !activeSequencePlaying
                  ? 'animate-card-breathe'
                  : ''
              }
              artScale={card.artScale}
              artPanX={card.artPanX}
              artPanY={card.artPanY}
            />
          </div>
          <div
            className={`pointer-events-none absolute inset-0 ${
              clearPortraitPreview
                ? 'shadow-[inset_0_0_20px_rgba(0,0,0,0.3)]'
                : 'shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]'
            }`}
            style={{
              background: clearPortraitPreview
                ? 'linear-gradient(to bottom, rgba(10,11,15,0.28) 0%, rgba(10,11,15,0.1) 21%, rgba(14,11,14,0.02) 38%, rgba(14,11,14,0.03) 76%, rgba(12,10,12,0.38) 100%)'
                : 'linear-gradient(to bottom, rgba(10,11,15,0.92) 0%, rgba(10,11,15,0.68) 21%, rgba(14,11,14,0.06) 38%, rgba(14,11,14,0.08) 76%, rgba(12,10,12,0.85) 100%)',
            }}
          />

          {(hasFoil || isHero) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-8 animate-foil-glint z-10"
              style={{
                background:
                  'linear-gradient(105deg, transparent 36%, rgba(255,235,175,0.16) 50%, transparent 64%)',
              }}
            />
          )}

          {/* Top-left Element Emblem & top-right Power Orb rendered outside inner frame so neither shifts the other */}

          {/* Compact always-visible name plate for hand cards */}
          {!isOnField && showHandCardName && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-1 pb-0.5 bg-gradient-to-t from-[#0b0d12]/85 to-transparent">
              <div
                className={`${
                  namePlateWrap ? 'line-clamp-2 break-words leading-[1.05]' : 'truncate'
                } text-center font-display text-[7px] sm:text-[8px] font-bold tracking-wide text-[#f3dfb6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}
                style={card.nameColor ? { color: card.nameColor } : undefined}
              >
                {card.name}
              </div>
            </div>
          )}

          {hitActive && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-hit-flash bg-gradient-to-b from-white/75 via-rose-500/65 to-red-700/75 z-20"
            />
          )}

          {/* Semi-Transparent CARD EFFECT OVERLAY toggled by clicking the Rarity Gem */}
          {resolvedEffectOpen && (
            <div
              className="absolute inset-x-1.5 bottom-1.5 top-7 rounded px-1.5 py-1.5 z-20 border border-amber-400/75 flex flex-col justify-center text-center shadow-[0_6px_16px_rgba(0,0,0,0.92)]"
              style={{ background: 'rgba(16, 13, 18, 0.90)' }}
            >
              <div
                className={`font-display font-bold tracking-wider leading-tight mb-0.5 ${
                  isHero ? 'text-[8.5px] sm:text-[9px]' : 'text-[7px] sm:text-[7.5px]'
                }`}
                style={{ color: rarityTheme.textColor }}
              >
                {card.rarity}
              </div>
              <p
                className={`text-[#f5efe2] leading-snug line-clamp-5 whitespace-pre-line ${
                  isHero ? 'text-[8px] sm:text-[9px]' : 'text-[7px] sm:text-[7.5px]'
                }`}
              >
                {card.effectText?.trim() ? (
                  renderEffectText(card.effectText)
                ) : (
                  <span className="text-[#a89b84] italic">No card effect.</span>
                )}
              </p>
            </div>
          )}
        </button>

        {/* Non-Overlapping 3-Column Bottom Stat Bar: ATTACK | RARITY CREST | HEALTH */}
        <div
          className={`relative grid grid-cols-[1fr_auto_1fr] items-center gap-0.5 ${
            isHero ? 'px-1.5 sm:px-2 py-0.5 sm:py-1' : 'px-1 sm:px-1.5 py-0.5 sm:py-1'
          } border-t shrink-0 cursor-pointer`}
          style={{
            background: styleSpec.footerBg,
            borderColor: hasCustomFrame ? frameSpec.innerBorderColor : styleSpec.footerBorder,
          }}
        >
          {showHeroAttack ? (
            <div
              className="relative flex items-center gap-0.5 justify-self-start min-w-0"
              style={
                statAttackOffsetX !== 0 || statAttackOffsetY !== 0
                  ? {
                      transform: `translate(${statAttackOffsetX}px, ${statAttackOffsetY}px)`,
                      zIndex: 20,
                    }
                  : undefined
              }
            >
              {showTopRowAttackIcon && (
                <AttackStatIcon
                  icon={card.attackIcon}
                  color={card.attackIconColor}
                  sizePx={Math.max(8, Math.round((isHero ? 10 : 8.5) * scale * attackSizeFactor))}
                  className={
                    card.attackIcon || card.attackIconColor
                      ? ''
                      : 'hidden xl:block'
                  }
                />
              )}
              <span
                className="font-display font-bold tabular-nums tracking-tight whitespace-nowrap leading-none"
                style={{
                  fontSize: `${Math.max(5.5, Math.round((isHero ? 10 : 9.5) * scale * attackSizeFactor * atkTileFontScale))}px`,
                  color: card.attackColor || '#ffffff',
                }}
              >
                {atkLabel}
              </span>
            </div>
          ) : (
            <div className="justify-self-start min-w-0" />
          )}

          {card.crestButton && card.crestButton !== 'default' ? (
            <button
              type="button"
              disabled={rarityEffectDisabled}
              tabIndex={fieldRarityEffectDisabled ? -1 : undefined}
              onClick={(e) => {
                if (rarityEffectDisabled) return;
                e.stopPropagation();
                soundEngine.playCardOverlay();
                handleToggleEffectGuarded();
              }}
              aria-expanded={resolvedEffectOpen}
              aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
              title={
                fieldRarityEffectDisabled
                  ? undefined
                  : rarityEffectDisabled
                  ? 'Effect button disabled in Options (search: rarity)'
                  : 'Click to toggle Card Effect Overlay'
              }
              className={`group relative z-10 justify-self-center shrink-0 inline-flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                fieldRarityEffectDisabled
                  ? 'pointer-events-none'
                  : rarityEffectDisabled
                  ? 'cursor-default'
                  : 'hover:scale-110 cursor-pointer'
              }`}
            >
              <CrestButtonEmblem
                crestButton={card.crestButton}
                rarity={card.rarity}
                sizePx={isHero ? 20 : 17}
              />
            </button>
          ) : (
            <button
              type="button"
              disabled={rarityEffectDisabled}
              tabIndex={fieldRarityEffectDisabled ? -1 : undefined}
              onClick={(e) => {
                if (rarityEffectDisabled) return;
                e.stopPropagation();
                soundEngine.playCardOverlay();
                handleToggleEffectGuarded();
              }}
              aria-expanded={resolvedEffectOpen}
              aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
              title={
                fieldRarityEffectDisabled
                  ? undefined
                  : rarityEffectDisabled
                  ? 'Effect button disabled in Options (search: rarity)'
                  : 'Click to toggle Card Effect Overlay'
              }
              className={
                isCrestStyle
                  ? `group relative z-10 overflow-hidden justify-self-center shrink-0 px-1.5 py-0.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow-[0_2px_6px_rgba(0,0,0,0.85)] transition-all duration-150 ${
                      fieldRarityEffectDisabled
                        ? 'pointer-events-none'
                        : rarityEffectDisabled
                        ? 'cursor-default'
                        : 'cursor-pointer hover:scale-[1.06]'
                    }`
                  : `group relative z-10 justify-self-center shrink-0 overflow-hidden flex items-center justify-center rounded border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
                      fieldRarityEffectDisabled
                        ? 'pointer-events-none'
                        : rarityEffectDisabled
                        ? 'cursor-default'
                        : 'hover:scale-[1.06] cursor-pointer'
                    } ${
                      isHero ? 'w-4 h-3.5 sm:w-5 sm:h-4 xl:w-6 xl:h-5' : 'w-3.5 h-3.5 sm:w-4 sm:h-3.5 xl:w-5 xl:h-4.5'
                    }`
              }
              style={
                isCrestStyle
                  ? {
                      background: rarityTheme.tileBg,
                      borderColor: rarityTheme.border,
                      borderRadius: styleSpec.tileButtonRadius,
                      ...(styleSpec.crestClipPath ? { clipPath: styleSpec.crestClipPath } : {}),
                    }
                  : {
                      background: rarityTheme.tileBg,
                      borderColor: rarityTheme.border,
                    }
              }
            >
              {isCrestStyle ? (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 border"
                    style={{
                      background: rarityTheme.tileHoverBg,
                      borderColor: rarityTheme.hoverBorder,
                      borderRadius: styleSpec.tileButtonRadius,
                      boxShadow: rarityTheme.hoverGlow,
                    }}
                  />
                  <span
                    className="relative block font-display font-bold text-[6px] sm:text-[7px] tracking-wider leading-none transition-all duration-150 group-hover:brightness-125"
                    style={{ color: rarityTheme.textColor }}
                  >
                    {card.rarity.slice(0, 4)}
                  </span>
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-150 border"
                    style={{
                      background: rarityTheme.tileHoverBg,
                      borderColor: rarityTheme.hoverBorder,
                      boxShadow: rarityTheme.hoverGlow,
                    }}
                  />
                  <div
                    className={`relative ${
                      isHero
                        ? 'scale-[0.38] sm:scale-[0.46] xl:scale-[0.58] origin-center transition-transform duration-150 group-hover:scale-[0.42] sm:group-hover:scale-[0.5] xl:group-hover:scale-[0.62]'
                        : 'scale-[0.34] sm:scale-[0.38] xl:scale-[0.48] origin-center transition-transform duration-150 group-hover:scale-[0.38] sm:group-hover:scale-[0.42] xl:group-hover:scale-[0.52]'
                    }`}
                  >
                    <RarityGemIcon rarity={card.rarity} />
                  </div>
                </>
              )}
            </button>
          )}

          <div
            className="relative flex items-center gap-0.5 justify-self-end min-w-0"
            style={
              statHealthOffsetX !== 0 || statHealthOffsetY !== 0
                ? {
                    transform: `translate(${statHealthOffsetX}px, ${statHealthOffsetY}px)`,
                    zIndex: 20,
                  }
                : undefined
            }
          >
            <span
              className={`font-display font-bold tabular-nums tracking-tight whitespace-nowrap leading-none ${
                isCritical
                  ? 'text-red-400'
                  : isDamaged
                  ? 'text-amber-300'
                  : ''
              }`}
              style={{
                fontSize: `${Math.max(5.5, Math.round((isHero ? 10 : 9.5) * scale * healthSizeFactor * hpTileFontScale))}px`,
                ...(isCritical || isDamaged
                  ? {}
                  : { color: card.healthColor || '#ffffff' }),
              }}
            >
              {hpLabel}
            </span>
            {showTopRowHealthIcon && (
              <HealthStatIcon
                icon={card.healthIcon}
                color={card.healthIconColor}
                sizePx={Math.max(8, Math.round((isHero ? 10 : 8.5) * scale * healthSizeFactor))}
                isCritical={isCritical}
                className={
                  card.healthIcon || card.healthIconColor
                    ? ''
                    : 'hidden xl:block'
                }
              />
            )}
          </div>
        </div>

        {card.subtitle && showSubtitle && (
          <div
            className="px-1 py-[1px] border-t text-center truncate italic tracking-wide shrink-0"
            style={{
              fontSize: `${Math.max(5.5, Math.round((isHero ? 7 : 6.5) * scale))}px`,
              background: styleSpec.subtitleBg,
              borderColor: styleSpec.subtitleBorder,
              color: styleSpec.subtitleTextColor,
            }}
          >
            {card.subtitle}
          </div>
        )}
      </div>

      {/* Top-Left Element Emblem Medallion (Type) — isolated from inner frame and POWER orb */}
      <div
        className={`pointer-events-none absolute flex items-center justify-center z-40 ${
          hideStaticCardForSequence ? 'opacity-0' : ''
        }`}
        style={{
          top: `${Math.round((isHero ? 18 : 15) * slotScale) + typeOffsetY}px`,
          left: `${Math.round((isHero ? 23 : 17) * slotScale) + typeOffsetX}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <ElementEmblem
          element={card.element}
          secondaryElement={card.secondaryElement}
          shape={card.typeShape}
          scaleX={typeWidthFactor}
          scaleY={typeHeightFactor}
          sizePx={topRowEmblemPx}
          className="shadow-[0_0_10px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* Top-Right 3D POWER Orb (Power) — isolated from Element Emblem */}
      <div
        className={`pointer-events-none absolute rounded-full flex items-center justify-center border z-40 px-0.5 ${
          hideStaticCardForSequence ? 'opacity-0' : ''
        }`}
        style={{
          top: '8px',
          right: '10px',
          width: `${Math.round(topRowOrbPx * powerOrbWidthFactor)}px`,
          height: `${topRowOrbPx}px`,
          borderColor: powerSpec.borderColor,
          background: powerSpec.gradient,
          boxShadow: powerSpec.shadow,
        }}
      >
        <span
          className="font-display font-extrabold text-white tabular-nums tracking-tight leading-none"
          style={{
            fontSize: `${Math.max(6, Math.round((isHero ? 10 : 8.5) * scale * powerOrbFontScale))}px`,
          }}
        >
          {powerLabel}
        </span>
      </div>



      {!hideStaticCardForSequence && activeImpacts && activeImpacts.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30">
          {activeImpacts.map((imp) => (
            <TargetImpactOverlay
              key={`${imp.effectId}-${imp.artworkId}`}
              artworkId={imp.artworkId}
              speed={imp.speed}
              transparency={imp.transparency}
              variant={impactVariant ?? (isHero ? 'hero' : 'board')}
            />
          ))}
        </div>
      )}

      {attackSequencePlaying && (
        <CardAttackSequenceOverlay
          mode="attack"
          sequenceId={resolvedAttackSequenceId}
          stageNumber={attackSequenceStage}
          paused={attackSequencePaused}
          replayKey={attackSequenceReplayKey}
          showStageBadge={showAttackSequenceStageBadge}
          speed={attackPlayback.speed}
          smoothness={attackPlayback.smoothness}
          customStripUrl={attackPlayback.stripUrl}
          customFrameCount={attackPlayback.frameCount}
          customGifUrl={attackPlayback.gifUrl}
          boxWidthPct={attackPlayback.boxWidthPct}
          boxHeightPct={attackPlayback.boxHeightPct}
          centerLeftPct={attackPlayback.centerLeftPct}
          centerTopPct={attackPlayback.centerTopPct}
          loop={attackSequenceLoop}
          onReadyChange={setSequenceWebpReady}
          usePortal={false}
        />
      )}

      {summonSequencePlaying && (
        <CardAttackSequenceOverlay
          mode="summon"
          sequenceId={resolvedSummonSequenceId}
          stageNumber={summonSequenceStage}
          paused={summonSequencePaused}
          replayKey={summonSequenceReplayKey}
          showStageBadge={showSummonSequenceStageBadge}
          speed={summonPlayback.speed}
          smoothness={summonPlayback.smoothness}
          customStripUrl={summonPlayback.stripUrl}
          customFrameCount={summonPlayback.frameCount}
          customGifUrl={summonPlayback.gifUrl}
          boxWidthPct={summonPlayback.boxWidthPct}
          boxHeightPct={summonPlayback.boxHeightPct}
          centerLeftPct={summonPlayback.centerLeftPct}
          centerTopPct={summonPlayback.centerTopPct}
          loop={summonSequenceLoop}
          onPhaseChange={handleSummonPhaseChange}
          onReadyChange={setSequenceWebpReady}
          usePortal={false}
        />
      )}

      {abilitySequencePlaying && (
        <CardAttackSequenceOverlay
          mode="ability"
          sequenceId={resolvedAbilitySequenceId}
          stageNumber={abilitySequenceStage}
          paused={abilitySequencePaused}
          replayKey={abilitySequenceReplayKey}
          showStageBadge={showAbilitySequenceStageBadge}
          speed={abilityPlayback.speed}
          smoothness={abilityPlayback.smoothness}
          customStripUrl={abilityPlayback.stripUrl}
          customFrameCount={abilityPlayback.frameCount}
          customGifUrl={abilityPlayback.gifUrl}
          boxWidthPct={abilityPlayback.boxWidthPct}
          boxHeightPct={abilityPlayback.boxHeightPct}
          centerLeftPct={abilityPlayback.centerLeftPct}
          centerTopPct={abilityPlayback.centerTopPct}
          loop={abilitySequenceLoop}
          onReadyChange={setSequenceWebpReady}
          usePortal={false}
        />
      )}

      {(() => {
        const badgeEffect =
          activeWheelEffect && activeWheelEffect !== 'strike'
            ? activeWheelEffect
            : selectedWheelBadgeEffect && selectedWheelBadgeEffect !== 'strike'
            ? selectedWheelBadgeEffect
            : null;
        if (!isOnField || !badgeEffect || scrollWheelOpen) return null;
        return (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 z-30 scale-[0.82] drop-shadow-[0_0_10px_rgba(249,115,22,0.75)]"
          >
            <WheelEffectBadge effectId={badgeEffect} size="sm" />
          </div>
        );
      })()}
      {wheelLayer}

      {/* Compact Hover Nameplate for Field & Hand */}
      {!scrollWheelOpen && showHoverNameplate && (
        <div
          className={`pointer-events-none opacity-0 group-hover/field:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 ${
            isHero && ownerSide === 'enemy' ? '-bottom-7' : '-top-7'
          } z-50 px-2 py-0.5 rounded bg-[#14100d]/95 border border-amber-400/75 shadow-lg whitespace-nowrap`}
        >
          <span
            className="font-display text-[8.5px] font-bold tracking-wide text-[#f8e7c2]"
            style={card.nameColor ? { color: card.nameColor } : undefined}
          >
            {card.name}
          </span>
        </div>
      )}
    </div>
  );

  if (isHero) {
    const baseHeroSlotW = Math.round(BASE_HERO_WIDTH * slotScale * cardWidthFactor);
    const baseHeroSlotH = Math.round(BASE_HERO_HEIGHT * slotScale * cardHeightFactor);
    return (
      <div
        className={`relative shrink-0 flex items-center justify-center ${
          scrollWheelOpen
            ? 'z-[80]'
            : isSelected || fieldHoverZoom || activeSequencePlaying
              ? 'z-50'
              : 'z-20 hover:z-40'
        }`}
        style={{
          width: `${baseHeroSlotW}px`,
          height: `${baseHeroSlotH}px`,
        }}
      >
        <div
          className="absolute"
          style={{
            left: `calc(50% + ${heroTileOffsetX}px)`,
            top: `calc(50% + ${heroTileOffsetY}px)`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {cardTileNode}
        </div>
      </div>
    );
  }

  return cardTileNode;
});

/* Ornate Painted Dragon-Crest Card Back for Enemy Hand */
export const OrnateCardBack: React.FC<{
  className?: string;
  cachedArtMap?: Record<string, string>;
  scale?: number;
  side?: 'player' | 'enemy';
}> = memo(function OrnateCardBack({ className = '', cachedArtMap, scale = 1.0, side = 'player' }) {
  const cardBackSrc = side === 'enemy'
    ? (cachedArtMap?.['card-back-enemy'] || cachedArtMap?.['card-back'] || BUNDLED_ART_URLS.cardBack)
    : (cachedArtMap?.['card-back'] || BUNDLED_ART_URLS.cardBack);
  const safeScale = Number.isFinite(scale) ? Math.max(0.6, Math.min(1.5, scale)) : 1.0;
  return (
    <div
      className={`relative w-[38px] h-[54px] sm:w-[clamp(52px,5.2vw,80px)] sm:h-[clamp(74px,11.2vh,108px)] rounded-[7px] sm:rounded-[8px] p-[2px] sm:p-[2.5px] select-none shadow-[0_8px_18px_rgba(0,0,0,0.9)] transition-transform duration-150 hover:-translate-y-1 ${className}`}
      style={{
        transform: `perspective(800px) rotateX(4deg) scale(${safeScale})`,
        transformOrigin: 'center center',
        background: 'linear-gradient(165deg, #6e5537 0%, #241c15 55%, #4a3926 100%)',
        border: '1.5px solid #c69754',
      }}
    >
      <div className="relative w-full h-full rounded-[4px] sm:rounded-[5px] overflow-hidden bg-[#141114] border border-[#6a5233]">
        <img
          src={cardBackSrc}
          alt="Ornate Dark Fantasy Card Back"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,224,158,0.18) 0%, transparent 45%, rgba(0,0,0,0.35) 100%)',
          }}
        />
      </div>
    </div>
  );
});

/* Carved Dark-Stone & Beveled Bronze Rune Pedestal Slot (Isolated 3D Object supporting Summon & Reposition Drop) */
export const EmptyBoardSlot: React.FC<{
  slotNumber: number;
  side: 'player' | 'enemy';
  isCenterHeroSlot?: boolean;
  canSummonHere?: boolean;
  dropMode?: 'none' | 'summon' | 'move';
  isDraggingActive?: boolean;
  isHoveredDropTarget?: boolean;
  onClick?: () => void;
  onDropCard?: (e: React.DragEvent<HTMLButtonElement>) => void;
  monsterSlotScale?: number;
  heroSlotScale?: number;
  stonePedestalSlots?: boolean;
  circleHeroShape?: boolean;
}> = memo(function EmptyBoardSlot({
  slotNumber,
  side,
  isCenterHeroSlot = false,
  canSummonHere = false,
  dropMode = canSummonHere ? 'summon' : 'none',
  isDraggingActive = false,
  isHoveredDropTarget = false,
  onClick,
  onDropCard,
  monsterSlotScale = 1.0,
  heroSlotScale = 1.0,
  stonePedestalSlots = false,
  circleHeroShape = false,
}) {
  const [dragOver, setDragOver] = useState(false);
  const canInteract = canSummonHere || dropMode !== 'none';
  const isHot = dragOver || isHoveredDropTarget;
  const useCircleHeroSlot = isCenterHeroSlot && circleHeroShape;

  // Scale empty slot to match filled card dimensions so the layout stays
  // consistent as monsters are summoned into empty slots.
  const circleDiameter = Math.round(152 * heroSlotScale);
  const slotWidth = useCircleHeroSlot
    ? circleDiameter
    : isCenterHeroSlot
    ? Math.round(BASE_HERO_WIDTH * heroSlotScale)
    : Math.round(BASE_MONSTER_WIDTH * monsterSlotScale);
  const slotHeight = useCircleHeroSlot
    ? circleDiameter
    : isCenterHeroSlot
    ? Math.round(BASE_HERO_HEIGHT * heroSlotScale)
    : Math.round(BASE_MONSTER_HEIGHT * monsterSlotScale);

  const innerRune = (
    <div
      className={`relative ${useCircleHeroSlot ? 'rounded-full' : 'rounded-[10px]'} p-1 sm:p-1.5 transition-all duration-100 flex items-center justify-center shrink-0 ${
        isHot
          ? 'bg-gradient-to-b from-[#543c22] to-[#261b10] border-2 border-amber-200 shadow-[0_6px_0_#1c140e,0_0_28px_rgba(253,224,71,0.9),inset_0_2px_12px_rgba(251,191,36,0.35)] -translate-y-1.5 scale-[1.06]'
          : canInteract
          ? 'bg-gradient-to-b from-[#342619] to-[#1b140e] border-2 border-amber-300/95 shadow-[0_5px_0_#1a140f,0_0_18px_rgba(251,191,36,0.48),inset_0_4px_14px_rgba(0,0,0,0.85)] hover:-translate-y-1 hover:scale-[1.03]'
          : stonePedestalSlots
          ? 'bg-gradient-to-b from-[#2f2b27] to-[#171513] border-2 border-[#5b5349]/90 shadow-[0_5px_0_#100e0d,inset_0_4px_14px_rgba(0,0,0,0.92),0_10px_18px_rgba(0,0,0,0.8)]'
          : 'bg-gradient-to-b from-[#292019] to-[#130f0c] border-2 border-[#6e5437]/90 shadow-[0_5px_0_#120e0b,inset_0_5px_14px_rgba(0,0,0,0.92),0_10px_18px_rgba(0,0,0,0.78)]'
      }`}
      style={{
        width: `${slotWidth}px`,
        height: `${slotHeight}px`,
      } as React.CSSProperties}
    >
      {/* Corner Bronze Studs */}
      {!useCircleHeroSlot && (
        <>
          <span className="pointer-events-none absolute top-1 left-1 w-1 h-1 rounded-full bg-amber-300/70" />
          <span className="pointer-events-none absolute top-1 right-1 w-1 h-1 rounded-full bg-amber-300/70" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-1 h-1 rounded-full bg-amber-300/70" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-1 h-1 rounded-full bg-amber-300/70" />
        </>
      )}

      <div
        className={`relative overflow-hidden w-full h-full ${
          useCircleHeroSlot ? 'rounded-full' : 'rounded-[6px]'
        } border ${
          stonePedestalSlots ? 'border-[#4a4239]/90' : 'border-[#56412b]/90'
        } flex flex-col items-center justify-center gap-1 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]`}
        style={{
          background: stonePedestalSlots
            ? 'radial-gradient(circle at 50% 45%, rgba(56,50,44,0.68) 0%, rgba(19,17,15,0.96) 85%)'
            : 'radial-gradient(circle at 50% 45%, rgba(46,36,26,0.72) 0%, rgba(16,13,11,0.92) 85%)',
        }}
      >
        {stonePedestalSlots && !useCircleHeroSlot && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-[4px] border border-[#6e6150]/45"
          />
        )}
        <svg
          viewBox="0 0 60 60"
          className={`w-7 h-7 sm:w-9 sm:h-9 transition-opacity ${
            canInteract || isHot ? 'opacity-95' : stonePedestalSlots ? 'opacity-50' : 'opacity-65'
          }`}
        >
          <circle
            cx="30"
            cy="30"
            r="22"
            fill="none"
            stroke={canInteract || isHot ? '#fbbf24' : stonePedestalSlots ? '#8d7f6c' : '#967547'}
            strokeWidth="1.4"
          />
          <polygon
            points="30,8 36,24 52,30 36,36 30,52 24,36 8,30 24,24"
            fill="none"
            stroke={canInteract || isHot ? '#fde68a' : stonePedestalSlots ? '#a6967f' : '#b88f55'}
            strokeWidth="1.5"
          />
          <rect
            x="17"
            y="17"
            width="26"
            height="26"
            fill="none"
            stroke={canInteract || isHot ? '#fbbf24' : stonePedestalSlots ? '#766959' : '#85663b'}
            strokeWidth="1.1"
          />
        </svg>
        {(canInteract || isHot) && (
          <span className="font-display text-[7px] sm:text-[8.5px] font-bold tracking-widest text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {isHot ? (dropMode === 'move' ? 'DROP MOVE' : 'DROP HERE') : dropMode === 'move' ? 'MOVE HERE' : 'SUMMON'}
          </span>
        )}
      </div>
      <span className="sr-only">
        {side === 'player' ? `Player Slot ${slotNumber}` : `Enemy Slot ${slotNumber}`}
      </span>
    </div>
  );

  if (side === 'player' && (onClick || onDropCard)) {
    return (
      <button
        type="button"
        onClick={onClick}
        onDragOver={(e) => {
          if (!onDropCard || !canInteract) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (!dragOver) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          onDropCard?.(e);
        }}
        disabled={!canInteract}
        aria-label={
          dropMode === 'move'
            ? `Move unit into Player Slot ${slotNumber}`
            : canSummonHere
            ? `Summon selected card into Player Slot ${slotNumber}`
            : `Player Slot ${slotNumber} (Empty)`
        }
        className={
          canInteract
            ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-[10px]'
            : 'cursor-default'
        }
      >
        {innerRune}
      </button>
    );
  }

  return innerRune;
});

/* Ornate 3D Stacked Deck Pile Widget with Painted Assets & Depth Layers */
export const DeckPileWidget: React.FC<{
  side: 'enemy' | 'player';
  count: number;
  cachedArtMap?: Record<string, string>;
  pulse?: boolean;
  scale?: number;
}> = memo(function DeckPileWidget({ side, count, cachedArtMap, pulse = false, scale = 1.0 }) {
  const isEnemy = side === 'enemy';
  const deckArtSrc = isEnemy
    ? cachedArtMap?.['deck-enemy'] || BUNDLED_ART_URLS.deckEnemy
    : cachedArtMap?.['deck-player'] || BUNDLED_ART_URLS.deckPlayer;
  const visibleLayers = count >= 12 ? 3 : count >= 4 ? 2 : count > 0 ? 1 : 0;

  const baseWidth = 96;
  const baseHeight = 134;
  // Keep a fixed layout footprint regardless of scale so changing the size
  // option only scales visually and never shifts neighbouring elements.
  const layoutWidth = baseWidth;
  const layoutHeight = baseHeight;
  const safeScale = Number.isFinite(scale) ? Math.max(0.6, Math.min(1.5, scale)) : 1.0;

  return (
    <div
      className="group/deck flex flex-col items-center gap-1 select-none shrink-0"
      data-testid={`${side}-deck`}
      style={{ width: `${layoutWidth}px`, contain: 'layout' }}
    >
      <div
        className={`relative transition-transform duration-200 group-hover/deck:-translate-y-1 ${
          pulse ? 'animate-deck-draw' : ''
        }`}
        style={{
          width: `${layoutWidth}px`,
          height: `${layoutHeight}px`,
          transform: `perspective(900px) rotateX(8deg) scale(${safeScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Multi-layered 3D Stacked Card Edges Underneath */}
        {visibleLayers >= 3 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[5px] translate-y-[6px] rounded-[9px] bg-[#2a221b] border border-[#5e4a31] shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
          />
        )}
        {visibleLayers >= 2 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[3px] translate-y-[4px] rounded-[9px] bg-[#362b21] border border-[#775e3e]"
          />
        )}
        {visibleLayers >= 1 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[1.5px] translate-y-[2px] rounded-[9px] bg-[#45372a] border border-[#8e6f48]"
          />
        )}

        {/* Top Painted Ornate Deck Plate */}
        <div
          className={`relative w-full h-full rounded-[9px] p-[3px] transition-all duration-200 ${
            count === 0 ? 'opacity-45 grayscale' : ''
          } ${
            isEnemy
              ? 'border-2 border-[#d18a3f] shadow-[0_0_20px_rgba(217,119,6,0.45),0_10px_22px_rgba(0,0,0,0.92)] group-hover/deck:shadow-[0_0_28px_rgba(249,115,22,0.75)]'
              : 'border-2 border-[#60a5fa] shadow-[0_0_20px_rgba(59,130,246,0.52),0_10px_22px_rgba(0,0,0,0.92)] group-hover/deck:shadow-[0_0_28px_rgba(56,189,248,0.82)]'
          }`}
          style={{
            background: 'linear-gradient(165deg, #5c4932 0%, #1d1714 100%)',
          }}
        >
          <div className="relative w-full h-full rounded-[6px] overflow-hidden bg-[#121015] border border-[#745b3c]">
            <img
              src={deckArtSrc}
              alt={isEnemy ? 'Enemy Deck Pile' : 'Player Deck Pile'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,235,185,0.16) 0%, transparent 45%, rgba(0,0,0,0.45) 100%)',
              }}
            />
            {/* Crisp Remaining-Card Count Medallion */}
            <div
              className={`absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0f0c0b]/92 border font-mono-nums text-[10px] font-extrabold leading-none shadow-lg ${
                isEnemy
                  ? 'border-amber-400/80 text-amber-200'
                  : 'border-sky-400/80 text-sky-200'
              }`}
            >
              {count}
            </div>
          </div>
        </div>
      </div>
      <div
        className="font-display text-[10px] sm:text-[11px] font-bold tracking-wider text-[#f3ead8] font-mono-nums drop-shadow truncate text-center"
        style={{ maxWidth: `${layoutWidth}px`, width: `${layoutWidth}px` }}
      >
        DECK: {count}
      </div>
    </div>
  );
});

/* Ornate 3D Gothic Graveyard Receptacle with Soul Aura & Click-to-Inspect */
export const GraveyardPileWidget: React.FC<{
  count: number;
  side: 'enemy' | 'player';
  cachedArtMap?: Record<string, string>;
  pulse?: boolean;
  onClick?: () => void;
  scale?: number;
}> = memo(function GraveyardPileWidget({ count, side, cachedArtMap, pulse = false, onClick, scale = 1.0 }) {
  const graveyardSrc = cachedArtMap?.['graveyard-pile'] || BUNDLED_ART_URLS.graveyardPile;
  const visibleLayers = count >= 4 ? 3 : count >= 2 ? 2 : count > 0 ? 1 : 0;

  const baseWidth = 96;
  const baseHeight = 134;
  const layoutWidth = baseWidth;
  const layoutHeight = baseHeight;
  const safeScale = Number.isFinite(scale) ? Math.max(0.6, Math.min(1.5, scale)) : 1.0;

  return (
    <div className="flex flex-col items-center gap-1 select-none shrink-0" data-testid={`${side}-graveyard`} style={{ width: `${layoutWidth}px`, contain: 'layout' }}>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onClick?.();
        }}
        aria-label={`Inspect ${side === 'enemy' ? 'Enemy' : 'Player'} Graveyard (${count} cards)`}
        title={`Inspect ${side === 'enemy' ? 'Enemy' : 'Player'} Graveyard (${count} cards)`}
        className={`group/gy relative transition-transform duration-200 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 rounded-[9px]`}
        style={{
          width: `${layoutWidth}px`,
          height: `${layoutHeight}px`,
          transform: `perspective(900px) rotateX(8deg) scale(${safeScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Layered Fallen-Card Edges */}
        {visibleLayers >= 3 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[5px] translate-y-[6px] rounded-[9px] bg-[#191620] border border-[#564d68]"
          />
        )}
        {visibleLayers >= 2 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[3px] translate-y-[4px] rounded-[9px] bg-[#211d29] border border-[#685d7d]"
          />
        )}
        {visibleLayers >= 1 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[1.5px] translate-y-[2px] rounded-[9px] bg-[#2a2534] border border-[#7c7094]"
          />
        )}

        <div
          className={`relative w-full h-full rounded-[9px] p-[3px] border-2 transition-all duration-200 ${
            pulse ? 'animate-graveyard-soul' : ''
          } ${
            count > 0
              ? 'border-[#9e89b8] shadow-[0_0_20px_rgba(139,92,246,0.42),0_10px_22px_rgba(0,0,0,0.92)] group-hover/gy:border-purple-300 group-hover/gy:shadow-[0_0_26px_rgba(168,85,247,0.65)]'
              : 'border-[#746e80] shadow-[0_8px_18px_rgba(0,0,0,0.88)] group-hover/gy:border-[#a299b3]'
          }`}
          style={{ background: 'linear-gradient(165deg, #433f4d 0%, #17151c 100%)' }}
        >
          <div className="relative w-full h-full rounded-[6px] overflow-hidden bg-[#121116] border border-[#5a5562]">
            <img
              src={graveyardSrc}
              alt={`${side === 'enemy' ? 'Enemy' : 'Player'} Graveyard Receptacle`}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-opacity ${
                count === 0 ? 'opacity-72' : 'opacity-100'
              }`}
            />
            {count > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 60%, rgba(168,85,247,0.22) 0%, transparent 65%)',
                }}
              />
            )}
            <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#100d14]/92 border border-purple-400/75 font-mono-nums text-[10px] font-extrabold text-purple-200 leading-none shadow-lg">
              {count}
            </div>
          </div>
        </div>
      </button>
            <div className="font-display text-[10px] sm:text-[11px] font-bold tracking-wider text-[#cfc6d8] font-mono-nums drop-shadow truncate text-center"
        style={{ maxWidth: `${layoutWidth}px`, width: `${layoutWidth}px` }}
      >
        GRAVEYARD: {count}
      </div>
    </div>
  );
});
