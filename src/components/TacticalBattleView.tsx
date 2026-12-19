import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  clearSlotAnimIfMatch,
  hasSideActiveSlotAnim,
  setSlotAnimValue,
  slotAnimKey,
} from '../game/concurrentAnimations';
import { createPortal } from 'react-dom';
import { Crown, Flame, Heart, Home, LogOut, Maximize2, Minimize2, Play, RotateCcw, Settings, Skull, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import type {
  BattleBoardUnit,
  BattleGridSnapshot,
  CampaignDialogueLine,
  CampaignStageDialogueKit,
  CardData,
  CardWheelSlot,
  EffectModeId,
  GameSettings,
  SkillVfxType,
  TargetImpactsMap,
  WheelEffectId,
} from '../types/game';
import {
  MAX_SUPER_POWER_CAP_MS,
  beginNextPlayerTurn,
  canSpellTargetUnit,
  castSpellCard,
  checkBattleGridVictory,
  createInitialBattleGridState,
  dealOpeningHandsFromDecks,
  drawCardForSide,
  findMagneticOpenSlot,
  findOpenCenterOutSlot,
  getCardSummonPowerCost,
  getElementBeamColors,
  getSuperPowerTierFromHoldMs,
  getUnitRemainingDrags,
  getUnitSuperPowerCapMs,
  isTargetBlockedByMonsters,
  moveOrSwapBoardUnit,
  pickBestEnemyHandPlay,
  pickEnemyAttackPair,
  pickEnemyWheelAbilityAction,
  processBoardTargetImpactTicks,
  resolveBoardUnitAttack,
  resolveBoardUnitSupportAction,
  resolveBoardWheelEffectTrigger,
  summonCardToSlot,
  summonSpecificCardToBoardSlot,
  type BattleGridState,
  type CombatRuleOptions,
  type GridCombatHitEvent,
  type TargetImpactTickEvent,
} from '../game/battleGridLogic';
import {
  loadPersistedTargetImpacts,
  targetImpactEffectMeta,
} from '../game/targetImpactVisuals';
import {
  formatCombatAttackBanner,
  formatStatDisplay,
  formatWheelAbilityBanner,
  getExplainBannerText,
} from '../game/cardLogic';
import {
  DEFAULT_HERO_CONFIG,
  getHeroStartingSlotIndex,
  isCardHero,
  resolveCommanderWheelSlots,
  resolveHeroSummonMode,
} from '../game/heroLogic';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import {
  WHEEL_EFFECT_META,
  cardWheelDurationMs,
  clampSlotDurationMs,
  effectDurationForMode,
  findFirstActiveWheelSlot,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotActive,
  isWheelSlotUnlocked,
  resolveSlotValue,
  stepNonEmptyWheelSlot,
  wheelEffectToModeId,
} from '../game/effectVisuals';
import { cardWheelAttackSpec, resolveBattleModeActionVisual } from '../game/attackVisuals';
import {
  type ExtractAutoLvl3Z3HeroOverride,
  resolveCardAbilityPlayback,
  resolveCardAttackPlayback,
  resolveCardSummonPlayback,
  resolveExtractAutoLvl3Z3HeroForCard,
} from '../game/attackSequences';
import {
  BASE_MONSTER_HEIGHT,
  BASE_MONSTER_WIDTH,
  BASE_HERO_HEIGHT,
  BASE_HERO_WIDTH,
  BattleCardTile,
  DeckPileWidget,
  EmptyBoardSlot,
  GraveyardPileWidget,
  OrnateCardBack,
} from './BattleCardTile';
import { getScrollWheelModeTitle } from './CardScrollWheel';
import { ElementEmblem, RarityGemIcon } from './PowerSocketIcon';
import { FantasyArt } from './FantasyArt';
import { GameCard } from './GameCard';
import { SpellScrollCard } from './SpellScrollCard';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import { SOUL_REAPING_HANDS_ID } from '../game/attackSequences';
import { BattleVfxCanvas, type BattleVfxHandle } from './BattleVfxCanvas';
import { SuperPowerHoldOverlay } from './SuperPowerHoldOverlay';
import { preloadExtractZ3SuperFrames } from '../game/extractZ3SuperSheet';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { POWER_SOCKETS } from '../data/powerSockets';
import { soundEngine } from '../audio/soundEngine';
import { CampaignDialogueBanner } from './CampaignDialogueBanner';

interface TacticalBattleViewProps {
  allCards: CardData[];
  chosenHeroIds: string[];
  /** Equipped Battle Deck Builder deck (overrides the default reserve pool when present). */
  battleDeckCardIds?: string[];
  battleLeadHeroId?: string | null;
  battleHeroIds?: string[];
  battleDeckTestMode?: boolean;
  exactDeckOnly?: boolean;
  /** Equipped Enemy Battle Deck (customizes opponent commander & draw deck). */
  enemyBattleDeckCardIds?: string[];
  enemyBattleLeadHeroId?: string | null;
  enemyBattleHeroIds?: string[];
  enemyBattleDeckTestMode?: boolean;
  enemyExactDeckOnly?: boolean;
  campaignStageLabel?: string;
  campaignDialogueKit?: CampaignStageDialogueKit;
  campaignRewardSummary?: string | null;
  onCampaignBattleComplete?: (snapshot: BattleGridSnapshot) => void;
  onOpenCampaignPacks?: () => void;
  exitButtonLabel?: string;
  cachedArtMap: Record<string, string>;
  settings: GameSettings;
  targetImpacts?: TargetImpactsMap;
  onExitToMenu: () => void;
  onOpenSettings: () => void;
  onGameStateChange: (state: 'playing' | 'paused' | 'gameover') => void;
}

interface HoverPreviewTarget {
  key: string;
  card: CardData;
  currentHealth: number;
  maxHealth: number;
  attack: number;
  source: 'hand' | 'player-board' | 'enemy-board';
  index: number;
  rect: { left: number; top: number; width: number; height: number };
}

const QUICK_SUMMON_PRIORITY = [3, 5, 2, 6, 1, 7, 0, 8, 4];

/** Fan angle (deg) and vertical lift (px) of a hand card for a given hand size. */
function handFanPose(index: number, count: number) {
  const mid = (count - 1) / 2;
  // Wider fan angle when few cards, tighter when the hand is full.
  const spread = count <= 4 ? 4.2 : count <= 7 ? 3.4 : 2.7;
  const rise = count <= 4 ? 4 : count <= 7 ? 3.5 : 2.8;
  return {
    deg: (index - mid) * spread,
    lift: Math.abs(index - mid) * rise,
  };
}

function mapElementToVfx(element: CardData['element']): SkillVfxType {
  switch (element) {
    case 'FIRE':
      return 'flame';
    case 'LIGHTNING':
      return 'lightning';
    case 'POISON / DARK':
      return 'poison';
    case 'LIGHT':
    case 'EARTH':
      return 'shield';
    case 'DARK':
    case 'FROST':
    default:
      return 'dark';
  }
}

function computeZoomPreviewPosition(
  target: HoverPreviewTarget,
  hoverPreviewScale: number,
  positionMode: GameSettings['previewPositionMode']
) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

  // GameCard compact base dimensions scaled by the card's custom forged width & height.
  const cardWidthFactor = Math.max(
    0.5,
    Math.min(2.0, (target.card.cardWidth ?? target.card.cardScale ?? 100) / 100)
  );
  const cardHeightFactor = Math.max(
    0.5,
    Math.min(2.0, (target.card.cardHeight ?? target.card.cardScale ?? 100) / 100)
  );
  const isSpell = target.card.cardType === 'spell';
  const spellWScale = isSpell ? (target.card.spellScrollConfig?.scrollWidthPct ?? 100) / 100 : 1;
  const spellHScale = isSpell ? (target.card.spellScrollConfig?.scrollHeightPct ?? 100) / 100 : 1;
  const baseCardW = Math.round((isSpell ? 224 : 228) * cardWidthFactor * spellWScale);
  const baseCardH = Math.round((isSpell ? Math.round((224 * 1200) / 896) : 316) * cardHeightFactor * spellHScale);
  const pad = 12;

  // Clamp the visual scale to the viewport while preserving the center point.
  const maxScale = Math.min((vw - pad * 2) / baseCardW, (vh - pad * 2) / baseCardH);
  const finalScale = Math.min(Math.max(0.45, hoverPreviewScale), maxScale);
  const sourceCenterX = target.rect.left + target.rect.width / 2;
  const sourceCenterY = target.rect.top + target.rect.height / 2;
  const desiredCenterX = positionMode === 'follow-card' ? sourceCenterX : vw / 2;
  const desiredCenterY = positionMode === 'follow-card' ? sourceCenterY : vh / 2;
  const renderedWidth = baseCardW * finalScale;
  const renderedHeight = baseCardH * finalScale;
  const centerX = Math.max(
    renderedWidth / 2 + pad,
    Math.min(vw - renderedWidth / 2 - pad, desiredCenterX)
  );
  const centerY = Math.max(
    renderedHeight / 2 + pad,
    Math.min(vh - renderedHeight / 2 - pad, desiredCenterY)
  );

  return { cardW: baseCardW, cardH: baseCardH, scale: finalScale, centerX, centerY };
}

interface PlayerDrawFlightEntry {
  card: CardData;
  key: string;
  delayMs: number;
  speedMultiplier: number;
}

interface EnemyDrawFlightEntry {
  card: CardData;
  key: string;
  speedMultiplier: number;
}

interface EnemySummonFlightEntry {
  card: CardData;
  key: string;
  slot: number;
}

const PlayerDrawFlightCard: React.FC<{
  entry: PlayerDrawFlightEntry;
  displayCard: CardData;
  cachedArtMap: Record<string, string>;
  cardDrawSpeedMs: number;
  allCardsCostOnePower: boolean;
  handCardScale: number;
  handRef: React.RefObject<HTMLDivElement | null>;
  playerDeckRef: React.RefObject<HTMLDivElement | null>;
  gridRef: React.RefObject<BattleGridState>;
  vfxRef: React.RefObject<BattleVfxHandle | null>;
  onLanded: (card: CardData, key: string) => void;
}> = memo(function PlayerDrawFlightCard({
  entry,
  displayCard,
  cachedArtMap,
  cardDrawSpeedMs,
  allCardsCostOnePower,
  handCardScale,
  handRef,
  playerDeckRef,
  gridRef,
  vfxRef,
  onLanded,
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const onLandedRef = useRef(onLanded);
  onLandedRef.current = onLanded;

  useEffect(() => {
    let cancelled = false;
    let retryCount = 0;
    let rafId = 0;
    let delayTimer: number | null = null;
    let activeAnim: Animation | null = null;
    const MAX_RETRIES = 10;

    const runAnimation = () => {
      if (cancelled) return;
      const el = elRef.current;
      const handEl = handRef.current;
      const deckEl = playerDeckRef.current;

      if (!el || !handEl) {
        retryCount++;
        if (retryCount <= MAX_RETRIES) {
          rafId = requestAnimationFrame(runAnimation);
        } else {
          onLandedRef.current(entry.card, entry.key);
        }
        return;
      }

      const handIdx = Math.max(0, gridRef.current.playerHand.indexOf(entry.card));
      const targetEl =
        (handEl.children[handIdx] as HTMLElement | null) ??
        (handEl.firstElementChild as HTMLElement | null) ??
        handEl;
      const targetRect = targetEl.getBoundingClientRect();
      const ownRect = el.getBoundingClientRect();
      const handRect = handEl.getBoundingClientRect();

      const deckRect = deckEl?.getBoundingClientRect();
      const hasDeck = !!deckRect && deckRect.width > 0;
      const deckCx = hasDeck
        ? deckRect.left + deckRect.width / 2
        : Math.max(40, handRect.left - 24);
      const deckCy = hasDeck
        ? deckRect.top + deckRect.height * 0.35
        : handRect.top + handRect.height / 2;
      const startX = deckCx - ownRect.width / 2;
      const startY = deckCy - ownRect.height / 2;
      const endX = targetRect.left + targetRect.width / 2 - ownRect.width / 2;
      const endY = targetRect.top + targetRect.height / 2 - ownRect.height / 2;
      const ctrlX = (startX + endX) / 2;
      const ctrlY = Math.min(startY, endY) - Math.max(90, Math.abs(endX - startX) * 0.22);

      const readRotation = (node: HTMLElement): number => {
        const m = getComputedStyle(node).transform;
        if (!m || m === 'none') return 0;
        const flat = m.match(/matrix\(([^)]+)\)/)?.[1] ?? m.match(/matrix3d\(([^)]+)\)/)?.[1];
        if (!flat) return 0;
        const v = flat.split(',').map((n) => Number(n.trim()));
        return v.length >= 2 ? (Math.atan2(v[1], v[0]) * 180) / Math.PI : 0;
      };
      const endRot = readRotation(targetEl);

      const steps = 64;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const te = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const mt = 1 - te;
        const x = mt * mt * startX + 2 * mt * te * ctrlX + te * te * endX;
        const pop =
          t < 0.22 ? -Math.sin((t / 0.22) * (Math.PI / 2)) * 36 * (1 - t) * (1 - t) : 0;
        const y = mt * mt * startY + 2 * mt * te * ctrlY + te * te * endY + pop;
        const lift = Math.sin(t * Math.PI);
        const z = lift * 140;
        const rx = -lift * 18;
        const ry = lift * 24;
        const rotZ = -24 * (1 - te) + endRot * te;
        let scale = 0.85 + 0.15 * t;
        if (t > 0.85) scale += Math.sin(((t - 0.85) / 0.15) * Math.PI) * 0.08;
        if (t >= 1) scale = 1;
        const opacity =
          Math.min(1, t * 10) * (t > 0.95 ? 1 - ((t - 0.95) / 0.05) * 0.12 : 1);
        frames.push({
          transform: `perspective(1050px) translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rotZ}deg) scale(${scale})`,
          opacity,
          offset: t,
        });
      }

      const drawBeam = getElementBeamColors(entry.card.element);
      vfxRef.current?.spawnDrawTrail(
        startX + ownRect.width / 2,
        startY + ownRect.height / 2,
        endX + ownRect.width / 2,
        endY + ownRect.height / 2,
        drawBeam.color,
        drawBeam.secondary
      );

      soundEngine.playCardDraw();
      const drawDuration = Math.max(200, Math.round(cardDrawSpeedMs / Math.max(1, entry.speedMultiplier)));
      activeAnim = el.animate(frames, {
        duration: drawDuration,
        easing: 'linear',
        fill: 'forwards',
      });
      activeAnim.onfinish = () => {
        if (cancelled) return;
        soundEngine.playCardDrawSettle();
        onLandedRef.current(entry.card, entry.key);
      };
    };

    if (entry.delayMs > 0) {
      delayTimer = window.setTimeout(() => {
        if (!cancelled) rafId = requestAnimationFrame(runAnimation);
      }, entry.delayMs);
    } else {
      rafId = requestAnimationFrame(runAnimation);
    }

    return () => {
      cancelled = true;
      if (delayTimer !== null) clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
      activeAnim?.cancel();
    };
  }, [entry, cardDrawSpeedMs, handRef, playerDeckRef, gridRef, vfxRef]);

  return (
    <div
      ref={elRef}
      className="pointer-events-none fixed left-0 top-0 z-[60] animate-draw-flash [perspective:1050px]"
      style={
        {
          opacity: 0,
          willChange: 'transform, opacity',
          '--draw-speed': `${cardDrawSpeedMs}ms`,
        } as React.CSSProperties
      }
    >
      <div className="relative animate-draw-flip [transform-style:preserve-3d]">
        <div style={{ backfaceVisibility: 'hidden' }}>
          <BattleCardTile
            card={displayCard}
            cachedArtMap={cachedArtMap}
            variant="hand"
            powerOverride={allCardsCostOnePower ? 1 : undefined}
            cardScale={handCardScale}
          />
        </div>
        <div
          className="absolute inset-0"
          style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}
          aria-hidden="true"
        >
          <div
            className="relative w-full h-full rounded-[10px] p-[3.5px] border-2 border-[#8b8f96] shadow-[inset_0_0_18px_rgba(0,0,0,0.65)]"
            style={{ background: 'linear-gradient(165deg, #4a4d52 0%, #23272c 50%, #3d4045 100%)' }}
          >
            <div className="relative w-full h-full rounded-[7px] overflow-hidden bg-[#121014] border border-[#5b4831]">
              <img
                src={cachedArtMap['card-back'] || BUNDLED_ART_URLS.cardBack}
                alt=""
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,224,158,0.16) 0%, transparent 45%, rgba(0,0,0,0.4) 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

const EnemyDrawFlightCard: React.FC<{
  entry: EnemyDrawFlightEntry;
  cachedArtMap: Record<string, string>;
  cardDrawSpeedMs: number;
  enemyHandCardScale: number;
  enemyHandRef: React.RefObject<HTMLDivElement | null>;
  enemyDeckRef: React.RefObject<HTMLDivElement | null>;
  gridRef: React.RefObject<BattleGridState>;
  onFinished: (key: string) => void;
}> = memo(function EnemyDrawFlightCard({
  entry,
  cachedArtMap,
  cardDrawSpeedMs,
  enemyHandCardScale,
  enemyHandRef,
  enemyDeckRef,
  gridRef,
  onFinished,
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let retryCount = 0;
    let activeAnim: Animation | null = null;
    const MAX_RETRIES = 10;

    const runAnimation = () => {
      if (cancelled) return;
      const el = elRef.current;
      const handEl = enemyHandRef.current;
      const deckEl = enemyDeckRef.current;
      if (!el || !handEl) {
        retryCount++;
        if (retryCount <= MAX_RETRIES) {
          rafId = requestAnimationFrame(runAnimation);
        } else {
          onFinishedRef.current(entry.key);
        }
        return;
      }

      const handRect = handEl.getBoundingClientRect();
      const deckRect = deckEl?.getBoundingClientRect();
      const hasDeck = !!deckRect && deckRect.width > 0;
      const handIdx = Math.max(0, gridRef.current.enemyHand.indexOf(entry.card));
      const targetEl =
        (handEl.children[handIdx] as HTMLElement | null) ??
        (handEl.firstElementChild as HTMLElement | null) ??
        handEl;
      const targetRect = targetEl.getBoundingClientRect();
      const startX = hasDeck ? deckRect.left + deckRect.width / 2 - el.offsetWidth / 2 : handRect.right + 20;
      const startY = hasDeck ? deckRect.top + deckRect.height * 0.35 - el.offsetHeight / 2 : handRect.top;
      const endX = targetRect.left + targetRect.width / 2 - el.offsetWidth / 2;
      const endY = targetRect.top + targetRect.height / 2 - el.offsetHeight / 2;
      const ctrlX = (startX + endX) / 2;
      const ctrlY = Math.min(startY, endY) - Math.max(60, Math.abs(endX - startX) * 0.2);

      const steps = 48;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const te = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const mt = 1 - te;
        const x = mt * mt * startX + 2 * mt * te * ctrlX + te * te * endX;
        const y = mt * mt * startY + 2 * mt * te * ctrlY + te * te * endY;
        const opacity = Math.min(1, t * 8) * (t > 0.92 ? 1 - ((t - 0.92) / 0.08) * 0.2 : 1);
        frames.push({ transform: `translate3d(${x}px, ${y}px, 0px) scale(${0.9 + 0.1 * t})`, opacity, offset: t });
      }
      soundEngine.playCardDraw();
      const drawDuration = Math.max(200, Math.round(cardDrawSpeedMs / Math.max(1, entry.speedMultiplier)));
      activeAnim = el.animate(frames, { duration: drawDuration, easing: 'linear', fill: 'forwards' });
      activeAnim.onfinish = () => {
        if (cancelled) return;
        soundEngine.playCardDrawSettle();
        onFinishedRef.current(entry.key);
      };
    };

    rafId = requestAnimationFrame(runAnimation);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      activeAnim?.cancel();
    };
  }, [entry, cardDrawSpeedMs, enemyHandRef, enemyDeckRef, gridRef]);

  return (
    <div
      ref={elRef}
      className="pointer-events-none fixed left-0 top-0 z-[60]"
      style={{ opacity: 0, willChange: 'transform, opacity' }}
      aria-hidden="true"
    >
      <OrnateCardBack cachedArtMap={cachedArtMap} scale={enemyHandCardScale} side="enemy" />
    </div>
  );
});

const EnemySummonFlightCard: React.FC<{
  entry: EnemySummonFlightEntry;
  cachedArtMap: Record<string, string>;
  cardDragSpeedMs: number;
  enemyHandCardScale: number;
  enemyHandRef: React.RefObject<HTMLDivElement | null>;
  enemySlotRefs: React.RefObject<(HTMLElement | null)[]>;
  onFinishedRef: React.RefObject<(entry: EnemySummonFlightEntry) => void>;
}> = memo(function EnemySummonFlightCard({
  entry,
  cachedArtMap,
  cardDragSpeedMs,
  enemyHandCardScale,
  enemyHandRef,
  enemySlotRefs,
  onFinishedRef,
}) {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let retryCount = 0;
    let activeAnim: Animation | null = null;
    const MAX_RETRIES = 10;

    const runAnimation = () => {
      if (cancelled) return;
      const el = elRef.current;
      const slotEl = enemySlotRefs.current[entry.slot];
      const handEl = enemyHandRef.current;
      if (!el) {
        retryCount++;
        if (retryCount <= MAX_RETRIES) {
          rafId = requestAnimationFrame(runAnimation);
        } else {
          onFinishedRef.current(entry);
        }
        return;
      }

      const handRect = handEl?.getBoundingClientRect();
      const slotRect = slotEl?.getBoundingClientRect();
      const startX = handRect ? handRect.left + handRect.width * 0.5 - el.offsetWidth / 2 : window.innerWidth * 0.5;
      const startY = handRect ? handRect.top + handRect.height * 0.5 - el.offsetHeight / 2 : window.innerHeight * 0.2;
      const endX = slotRect ? slotRect.left + slotRect.width / 2 - el.offsetWidth / 2 : startX;
      const endY = slotRect ? slotRect.top + slotRect.height / 2 - el.offsetHeight / 2 : startY;
      const ctrlX = (startX + endX) / 2;
      const ctrlY = Math.min(startY, endY) - Math.max(40, Math.abs(endX - startX) * 0.15);

      const steps = 40;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const te = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const mt = 1 - te;
        const x = mt * mt * startX + 2 * mt * te * ctrlX + te * te * endX;
        const y = mt * mt * startY + 2 * mt * te * ctrlY + te * te * endY;
        const rot = (1 - te) * -6;
        const scale = 1 + Math.sin(t * Math.PI) * 0.06;
        const opacity = Math.min(1, t * 6 + 0.2);
        frames.push({ transform: `translate3d(${x}px, ${y}px, 0px) rotate(${rot}deg) scale(${scale})`, opacity, offset: t });
      }
      soundEngine.playClick();
      activeAnim = el.animate(frames, { duration: cardDragSpeedMs, easing: 'linear', fill: 'forwards' });
      activeAnim.onfinish = () => {
        if (cancelled) return;
        soundEngine.playCardSlam();
        onFinishedRef.current(entry);
      };
    };

    rafId = requestAnimationFrame(runAnimation);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      activeAnim?.cancel();
    };
  }, [entry, cardDragSpeedMs, enemyHandRef, enemySlotRefs, onFinishedRef]);

  return (
    <div
      ref={elRef}
      className="pointer-events-none fixed left-0 top-0 z-[60]"
      style={{ opacity: 0, willChange: 'transform, opacity' }}
      aria-hidden="true"
    >
      <div className="relative">
        <OrnateCardBack cachedArtMap={cachedArtMap} scale={enemyHandCardScale} side="enemy" />
        <div className="pointer-events-none absolute -top-2 -left-2 w-6 h-6">
          <svg viewBox="0 0 24 24" className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]" fill="none">
            <path d="M3 2 L3 18 L8 14 L11 20 L14 19 L11 13 L17 13 Z" fill="#f5cf87" stroke="#1c1612" strokeWidth="1.2" />
          </svg>
        </div>
      </div>
    </div>
  );
});

export const TacticalBattleView: React.FC<TacticalBattleViewProps> = ({
  allCards,
  chosenHeroIds,
  battleDeckCardIds,
  battleLeadHeroId,
  battleHeroIds,
  battleDeckTestMode,
  exactDeckOnly,
  enemyBattleDeckCardIds,
  enemyBattleLeadHeroId,
  enemyBattleHeroIds,
  enemyBattleDeckTestMode,
  enemyExactDeckOnly,
  campaignStageLabel,
  campaignDialogueKit,
  campaignRewardSummary,
  onCampaignBattleComplete,
  onOpenCampaignPacks,
  exitButtonLabel = 'Main Menu',
  cachedArtMap,
  settings,
  targetImpacts: targetImpactsProp,
  onExitToMenu,
  onOpenSettings,
  onGameStateChange,
}) => {
  const activeTargetImpacts = targetImpactsProp ?? loadPersistedTargetImpacts();
  const usesEmptyFieldIntro = Boolean(
    campaignDialogueKit?.enabled &&
      campaignDialogueKit.trigger === 'battle-start' &&
      campaignDialogueKit.lines.length > 0 &&
      campaignDialogueKit.emptyFieldIntro
  );
  const configuredPlayerHeroId = useMemo(
    () =>
      battleLeadHeroId ||
      chosenHeroIds[0] ||
      allCards.find((c) => isCardHero(c, settings.heroConfig))?.id ||
      allCards[0]?.id,
    [battleLeadHeroId, chosenHeroIds, allCards, settings.heroConfig]
  );
  const configuredEnemyHeroId = useMemo(
    () => enemyBattleLeadHeroId || 'card-malakor-lvl1',
    [enemyBattleLeadHeroId]
  );

  const [grid, setGrid] = useState<BattleGridState>(() =>
    createInitialBattleGridState(
      allCards,
      chosenHeroIds,
      {
        leadHeroId: battleLeadHeroId,
        heroIds: battleHeroIds,
        cardIds: battleDeckCardIds,
        testMode: battleDeckTestMode,
        exactDeckOnly,
      },
      {
        leadHeroId: enemyBattleLeadHeroId,
        heroIds: enemyBattleHeroIds,
        cardIds: enemyBattleDeckCardIds,
        testMode: enemyBattleDeckTestMode,
        exactDeckOnly: enemyExactDeckOnly,
      },
      {
        heroNoAttack: Boolean(settings.heroConfig?.heroNoAttack),
        heroConfig: settings.heroConfig,
        emptyFieldIntro: usesEmptyFieldIntro,
        powerPerTurnGrowth: settings.powerPerTurnGrowth,
      }
    )
  );
  const [phase, setPhase] = useState<'player' | 'enemy'>('player');
  const [isPaused, setIsPaused] = useState(false);
  const [introActive, setIntroActive] = useState(true);
  const [introPhase, setIntroPhase] = useState<'fadein' | 'portraits' | 'transform' | 'summon'>('fadein');
  const [heroRevealActive, setHeroRevealActive] = useState(false);
  const [resultSnapshot, setResultSnapshot] = useState<BattleGridSnapshot | null>(null);
  const [exitingToCampaign, setExitingToCampaign] = useState(false);
  const [victoryHighlights, setVictoryHighlights] = useState<{
    winnerHeroCard: CardData | null;
    killingCard: CardData | null;
    killingDamage: number;
    topDamageDealtCard: CardData | null;
    topDamageDealt: number;
    mostDamagedCard: CardData | null;
    mostDamageTaken: number;
  } | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{
    trigger: 'battle-start' | 'battle-end' | 'turn-event';
    lines: CampaignDialogueLine[];
    lineIndex: number;
    pendingVictorySnap?: BattleGridSnapshot;
  } | null>(null);
  const campaignReportedRef = useRef(false);
  const firedTurnEventIdsRef = useRef<Set<string>>(new Set());
  const battleTelemetryRef = useRef<{
    dealtByCardId: Record<string, { card: CardData; damage: number }>;
    takenByUnitUid: Record<string, { card: CardData; damageTaken: number }>;
    lastPlayerDamagingCard: CardData | null;
    killingCard: CardData | null;
    killingDamage: number;
  }>({
    dealtByCardId: {},
    takenByUnitUid: {},
    lastPlayerDamagingCard: null,
    killingCard: null,
    killingDamage: 0,
  });
  const lastPlayerBoardUnitsRef = useRef<Record<string, { hp: number; card: CardData }>>({});

  const summonGrowLifetimeMs = Math.max(0, settings.summonEnlargeDelayMs ?? 150) + 700;

  const cardFromLibrary = useCallback(
    (card: CardData) => allCards.find((candidate) => candidate.id === card.id) ?? card,
    [allCards]
  );

  const playerHeroSlotIdx = useMemo(() => {
    const onBoard = grid.playerBoard.findIndex((u) => u?.isCommander);
    if (onBoard >= 0) return onBoard;
    return getHeroStartingSlotIndex(configuredPlayerHeroId, settings.heroConfig, 4);
  }, [grid.playerBoard, configuredPlayerHeroId, settings.heroConfig]);

  const enemyHeroSlotIdx = useMemo(() => {
    const onBoard = grid.enemyBoard.findIndex((u) => u?.isCommander);
    if (onBoard >= 0) return onBoard;
    return getHeroStartingSlotIndex(configuredEnemyHeroId, settings.heroConfig, 4);
  }, [grid.enemyBoard, configuredEnemyHeroId, settings.heroConfig]);

  const [selectedHandIdx, setSelectedHandIdx] = useState<number | null>(null);
  const selectedHandIdxRef = useRef<number | null>(selectedHandIdx);
  selectedHandIdxRef.current = selectedHandIdx;
  const [spellCastShowcase, setSpellCastShowcase] = useState<{ card: CardData; token: number } | null>(null);
  const spellCastShowcaseTokenRef = useRef(0);
  const [spellReapTargets, setSpellReapTargets] = useState<
    Record<
      string,
      {
        unit: BattleBoardUnit;
        token: number;
        speed: number;
        smoothness: number;
        stripUrl: string | null;
        gifUrl: string | null;
      }
    >
  >({});
  const [dragSource, setDragSource] = useState<
    { type: 'hand'; index: number } | { type: 'board'; slot: number } | null
  >(null);
  // Custom pointer drag for hand cards: the card floats centered under the cursor
  // with live 3D tilt so the physical pickup feels direct and weighty.
  const [handDrag, setHandDrag] = useState<{
    index: number;
    card: CardData;
    x: number;
    y: number;
    tiltX: number;
    tiltY: number;
    hoverSlot: number | null;
  } | null>(null);
  const handDragCleanupRef = useRef<(() => void) | null>(null);
  const suppressHandClickRef = useRef(false);
  const [boardDrag, setBoardDrag] = useState<{
    slot: number;
    unit: BattleBoardUnit;
    x: number;
    y: number;
    tiltX: number;
    tiltY: number;
    hoverSlot: number | null;
  } | null>(null);
  const boardDragCleanupRef = useRef<(() => void) | null>(null);
  const suppressBoardClickRef = useRef(false);
  const [selectedAttackerSlot, setSelectedAttackerSlot] = useState<number | null>(null);
  const selectedAttackerSlotRef = useRef<number | null>(selectedAttackerSlot);
  selectedAttackerSlotRef.current = selectedAttackerSlot;
  const [effectOpenKeys, setEffectOpenKeys] = useState<Record<string, boolean>>({});
  const [fieldWheel, setFieldWheel] = useState<{
    key: string;
    cardId: string;
    index: number;
  } | null>(null);
  const [activeFieldEffectModes, setActiveFieldEffectModes] = useState<
    Record<string, EffectModeId>
  >({});
  const [activeFieldWheelEffects, setActiveFieldWheelEffects] = useState<
    Record<string, WheelEffectId>
  >({});
  const [unitWheelModes, setUnitWheelModes] = useState<Record<string, EffectModeId>>({});
  const [unitWheelEffects, setUnitWheelEffects] = useState<Record<string, WheelEffectId>>({});
  const fieldEffectTimersRef = useRef<Record<string, number>>({});
  // Remember the last effect selected for each field card. Reopening a wheel for
  // the same card continues from that effect instead of jumping back to Strike.
  const fieldWheelIndexByKeyRef = useRef<Record<string, number>>({});
  const [summoningKeys, setSummoningKeys] = useState<Record<string, boolean>>({});
  const wheelHideTimerRef = useRef<number | null>(null);
  const wheelTriggerTimerRef = useRef<number | null>(null);
  const pendingWheelTriggerRef = useRef<{
    cardKey: string;
    card: CardData;
    side: 'player' | 'enemy';
    boardSlot: number;
    chosenEffect: WheelEffectId;
    slotDurationMs: number;
    chosenSlot?: CardWheelSlot;
  } | null>(null);
  const isAbilityTriggeringRef = useRef(false);
  const gridRef = useRef(grid);
  gridRef.current = grid;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const resultSnapshotRef = useRef(resultSnapshot);
  resultSnapshotRef.current = resultSnapshot;
  const [hoverCardExplain, setHoverCardExplain] = useState<string | null>(null);
  const [hoverPreview, setHoverPreview] = useState<HoverPreviewTarget | null>(null);
  const [hoverPreviewVisible, setHoverPreviewVisible] = useState(false);
  const [hoveredHandIdx, setHoveredHandIdx] = useState<number | null>(null);
  const handSmallHoverTimerRef = useRef<number | null>(null);
  // Concurrent draw & summon flights: any number of cards can fly in parallel without canceling each other.
  const [drawFlights, setDrawFlights] = useState<PlayerDrawFlightEntry[]>([]);
  const [enemyDrawFlights, setEnemyDrawFlights] = useState<EnemyDrawFlightEntry[]>([]);
  const [enemySummonFlights, setEnemySummonFlights] = useState<EnemySummonFlightEntry[]>([]);
  const [landedHandCards, setLandedHandCards] = useState<Set<CardData>>(() => new Set());
  const handRef = useRef<HTMLDivElement | null>(null);
  const enemyHandRef = useRef<HTMLDivElement | null>(null);
  const playerDeckRef = useRef<HTMLDivElement | null>(null);
  const enemyDeckRef = useRef<HTMLDivElement | null>(null);
  const flyingDrawCardSet = useMemo(() => new Set(drawFlights.map((f) => f.card)), [drawFlights]);
  const enemyFlyingDrawCardSet = useMemo(
    () => new Set(enemyDrawFlights.map((f) => f.card)),
    [enemyDrawFlights]
  );
  const enemySummonFlyingCardSet = useMemo(
    () => new Set(enemySummonFlights.map((f) => f.card)),
    [enemySummonFlights]
  );
  const allCardsCostOnePowerRef = useRef(Boolean(settings.allCardsCostOnePower));
  allCardsCostOnePowerRef.current = Boolean(settings.allCardsCostOnePower);
  const combatOptions: CombatRuleOptions = React.useMemo(() => ({
    allCardsCostOnePower: Boolean(settings.allCardsCostOnePower),
    heroesNeverDie: Boolean(settings.heroesNeverDie),
    heroesNeverDieScope: settings.heroesNeverDieScope ?? 'player',
  }), [settings.allCardsCostOnePower, settings.heroesNeverDie, settings.heroesNeverDieScope]);
  const combatOptionsRef = useRef<CombatRuleOptions>(combatOptions);
  combatOptionsRef.current = combatOptions;
  /** Previous player hand, used to find cards that are genuinely new. */
  const prevHandRef = useRef<CardData[] | null>(null);
  /** Speed multiplier override while a multi-card draw sequence is running. */
  const drawMultiSpeedRef = useRef<number>(1);
  const animTokenRef = useRef(0);
  const arenaShakeTokenRef = useRef(0);
  const [inspectedCardPreview, setInspectedCardPreview] = useState<{
    key: string;
    card: CardData;
    currentHealth: number;
    maxHealth: number;
    attack: number;
    label: string;
    rect: { left: number; top: number; width: number; height: number };
  } | null>(null);
  const [hitSlots, setHitSlots] = useState<Record<string, number>>({});
  const [attackingSlots, setAttackingSlots] = useState<Record<string, number>>({});
  const [attackSequenceSlots, setAttackSequenceSlots] = useState<Record<string, number>>({});
  const [abilitySequenceSlots, setAbilitySequenceSlots] = useState<Record<string, number>>({});
  const [abilityVfxSlots, setAbilityVfxSlots] = useState<
    Record<string, { title: string; color: string; secondary: string; key: number }>
  >({});
  const [transformingSlots, setTransformingSlots] = useState<Record<string, number>>({});
  const [arenaShake, setArenaShake] = useState(false);
  const [inspectGraveyard, setInspectGraveyard] = useState<'player' | 'enemy' | null>(null);
  const [deckPulse, setDeckPulse] = useState<{ player: boolean; enemy: boolean }>({
    player: false,
    enemy: false,
  });
  const [graveyardPulse, setGraveyardPulse] = useState<{ player: boolean; enemy: boolean }>({
    player: false,
    enemy: false,
  });
  const [combatLog, setCombatLog] = useState<string>(
    'Click a ready unit, then click an Enemy card to attack. Right-click to preview.'
  );
  const [bannerNotice, setBannerNotice] = useState<{
    text: string;
    tone: 'damage' | 'heal' | 'shield' | 'draw' | 'buff';
    token: number;
  } | null>(null);
  const bannerNoticeTimerRef = useRef<number | null>(null);
  const bannerNoticeTokenRef = useRef(0);
  const [superPowerHold, setSuperPowerHold] = useState<{
    slotIndex: number;
    unitUid: string;
    casterName: string;
    casterAttack: number;
    baseDamage: number;
    unitCapMs: number;
    effectiveMaxHoldMs: number;
    holdMs: number;
    launching: boolean;
    launchProgress: number;
    z3HeroOverride?: ExtractAutoLvl3Z3HeroOverride | null;
  } | null>(null);
  const superPowerRafRef = useRef<number | null>(null);
  const superPowerLaunchRafRef = useRef<number | null>(null);
  const superPowerCleanupRef = useRef<(() => void) | null>(null);

  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const arenaViewportRef = useRef<HTMLElement | null>(null);
  const arenaScrollRef = useRef<HTMLDivElement | null>(null);
  const [arenaViewportSize, setArenaViewportSize] = useState<{ width: number; height: number }>(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: Math.max(320, window.innerHeight - 280) }
      : { width: 1440, height: 520 }
  );
  const playerSlotRefs = useRef<(HTMLElement | null)[]>([]);
  const enemySlotRefs = useRef<(HTMLElement | null)[]>([]);
  const timeoutsRef = useRef<number[]>([]);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const activeHoverKeyRef = useRef<string | null>(null);
  const uidCounterRef = useRef(1);
  const prevPileCountsRef = useRef({
    pDeck: grid.playerDeck.length,
    eDeck: grid.enemyDeck.length,
    pGy: grid.playerGraveyard.length,
    eGy: grid.enemyGraveyard.length,
  });

  const prevBoardsRef = useRef<{
    player: (typeof grid.playerBoard[number])[];
    enemy: (typeof grid.enemyBoard[number])[];
  }>({
    player: grid.playerBoard,
    enemy: grid.enemyBoard,
  });

  useEffect(() => {
    const prevUnits = lastPlayerBoardUnitsRef.current;
    const curUnits: Record<string, { hp: number; card: CardData }> = {};
    for (const unit of grid.playerBoard) {
      if (!unit) continue;
      curUnits[unit.uid] = { hp: unit.currentHealth, card: unit.card };
    }
    if (Object.keys(prevUnits).length > 0) {
      const tel = battleTelemetryRef.current;
      for (const [uid, prevInfo] of Object.entries(prevUnits)) {
        const nextHp = curUnits[uid]?.hp ?? 0;
        if (nextHp < prevInfo.hp) {
          const dmgTaken = prevInfo.hp - nextHp;
          const prevTaken = tel.takenByUnitUid[uid];
          tel.takenByUnitUid[uid] = {
            card: curUnits[uid]?.card ?? prevInfo.card,
            damageTaken: (prevTaken?.damageTaken ?? 0) + dmgTaken,
          };
        }
      }
    }
    lastPlayerBoardUnitsRef.current = curUnits;
  }, [grid.playerBoard]);

  useEffect(() => {
    const prev = prevPileCountsRef.current;
    const pDeckChanged = grid.playerDeck.length < prev.pDeck;
    const eDeckChanged = grid.enemyDeck.length < prev.eDeck;
    const pGyChanged = grid.playerGraveyard.length > prev.pGy;
    const eGyChanged = grid.enemyGraveyard.length > prev.eGy;

    prevPileCountsRef.current = {
      pDeck: grid.playerDeck.length,
      eDeck: grid.enemyDeck.length,
      pGy: grid.playerGraveyard.length,
      eGy: grid.enemyGraveyard.length,
    };
    prevBoardsRef.current = {
      player: grid.playerBoard,
      enemy: grid.enemyBoard,
    };

    const timers: number[] = [];
    if (pDeckChanged || eDeckChanged) {
      setDeckPulse({ player: pDeckChanged, enemy: eDeckChanged });
      timers.push(window.setTimeout(() => setDeckPulse({ player: false, enemy: false }), 580));
    }
    if (pGyChanged || eGyChanged) {
      setGraveyardPulse({ player: pGyChanged, enemy: eGyChanged });
      timers.push(
        window.setTimeout(() => setGraveyardPulse({ player: false, enemy: false }), 1150)
      );
    }
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [
    grid.playerDeck.length,
    grid.enemyDeck.length,
    grid.playerGraveyard.length,
    grid.enemyGraveyard.length,
  ]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  };

  // Token for the current ability-trigger lock. Every trigger bumps it and
  // schedules its own release; stale releases (from a superseded trigger)
  // must not clear the lock early, and EVERY path must schedule a release —
  // otherwise isAbilityTriggeringRef stays stuck true and hover previews
  // stay blocked (and each hover retry re-renders the whole board).
  const abilityTriggerTokenRef = useRef(0);
  const releaseAbilityTriggerLock = (token: number) => {
    if (abilityTriggerTokenRef.current === token) {
      isAbilityTriggeringRef.current = false;
    }
  };

  // Make-room slide for the fanned hand. The hand is centered and its card
  // overlap tightens as it fills up, so a drawn card shifts every remaining
  // card by a different amount. Each card is flipped from the layout position it
  // used to occupy to its new one (x, fan height and fan tilt), which keeps the
  // fan from jumping sideways and parts it slowly for the incoming card.
  const handLayoutRef = useRef<{ cards: CardData[]; lefts: number[] } | null>(null);
  const suppressHandSlideRef = useRef(false);

  useLayoutEffect(() => {
    const hand = handRef.current;
    if (!hand) return;
    const wrappers = Array.from(hand.children) as HTMLElement[];
    const cards = grid.playerHand;
    // offsetLeft is the layout position: unaffected by hover transforms and by
    // the slide animation itself, unlike getBoundingClientRect.
    const lefts = wrappers.map((el) => el.offsetLeft);
    const prev = handLayoutRef.current;
    handLayoutRef.current = { cards, lefts };

    if (!prev || prev.cards === cards) {
      // No hand change: a suppression left over from a re-deal is now stale.
      suppressHandSlideRef.current = false;
      return;
    }
    if (suppressHandSlideRef.current) {
      suppressHandSlideRef.current = false;
      return;
    }

    // Match each surviving card to the slot it occupied before the change.
    const used = new Array(prev.cards.length).fill(false);
    const previousLefts = cards.map((card) => {
      const oldIdx = prev.cards.findIndex((oldCard, k) => !used[k] && oldCard === card);
      if (oldIdx === -1) return null;
      used[oldIdx] = true;
      return { left: prev.lefts[oldIdx] ?? null, index: oldIdx };
    });

    const added = cards.length > prev.cards.length;
    // Draw spreads are paced by the HAND SPREAD SPEED option, so the fan parts
    // slowly while the card travels instead of snapping sideways. Cards leaving
    // the hand (summon) close the gap quickly.
    const slideMs = added ? settings.handSpreadSpeedMs : 340;
    const easing = added ? 'cubic-bezier(0.4, 0, 0.2, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)';

    wrappers.forEach((el, idx) => {
      const previous = previousLefts[idx];
      // Brand-new card: it flies in from the deck on its own, so leave it alone.
      if (!previous || previous.left === null) return;
      const dx = previous.left - lefts[idx];
      const oldPose = handFanPose(previous.index, prev.cards.length);
      const newPose = handFanPose(idx, cards.length);
      const dy = oldPose.lift - newPose.lift;
      const dRot = oldPose.deg - newPose.deg;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(dRot) < 0.2) return;
      // The individual translate/rotate properties compose with the card's own
      // transform, so hover lift and selection styling keep working mid-slide.
      el.animate(
        [
          { translate: `${dx}px ${dy}px`, rotate: `${dRot}deg` },
          { translate: '0px 0px', rotate: '0deg' },
        ],
        { duration: slideMs, easing, fill: 'backwards' }
      );
    });
  }, [grid.playerHand, settings.handSpreadSpeedMs]);

  // Detect any newly drawn cards and launch independent arc flights from deck to hand
  // without canceling any flights already in progress.
  useLayoutEffect(() => {
    const hand = grid.playerHand;
    const prevHand = prevHandRef.current;
    prevHandRef.current = hand;
    if (!prevHand) return;
    const prevSet = new Set(prevHand);
    const batch: CardData[] = [];
    for (const card of hand) {
      if (prevSet.has(card)) break;
      batch.push(card);
    }
    if (batch.length === 0) return;

    const batchTotal = batch.length;
    const speedMultiplier =
      batchTotal > 1
        ? Math.max(1, settings.drawMultipleSpeed * batchTotal)
        : Math.max(1, drawMultiSpeedRef.current);
    const staggerMs = batchTotal > 1 ? Math.max(45, Math.round(140 / speedMultiplier)) : 0;

    setHoveredHandIdx(null);
    const newEntries: PlayerDrawFlightEntry[] = batch.map((card, idx) => ({
      card,
      key: `draw-${++animTokenRef.current}`,
      delayMs: idx * staggerMs,
      speedMultiplier,
    }));
    setDrawFlights((prev) => [...prev, ...newEntries]);
  }, [grid.playerHand, settings.drawMultipleSpeed]);

  const handlePlayerDrawLanded = useCallback((landedCard: CardData, flightKey: string) => {
    setDrawFlights((prev) => prev.filter((f) => f.key !== flightKey));
    setLandedHandCards((prev) => {
      const next = new Set(prev);
      next.add(landedCard);
      return next;
    });
    scheduleTimeout(() => {
      setLandedHandCards((prev) => {
        if (!prev.has(landedCard)) return prev;
        const next = new Set(prev);
        next.delete(landedCard);
        return next;
      });
    }, 480);
  }, []);

  const handleEnemyDrawFinished = useCallback((flightKey: string) => {
    setEnemyDrawFlights((prev) => prev.filter((f) => f.key !== flightKey));
  }, []);

  const handleEnemySummonFinishedRef = useRef<(entry: EnemySummonFlightEntry) => void>(() => {});

  const applyDialogueLineSummon = useCallback(
    (
      line: CampaignDialogueLine | undefined,
      baseGridOverride?: BattleGridState
    ): BattleGridState => {
      const current = baseGridOverride ?? gridRef.current;
      if (!line || !line.summonOnShow) return current;
      const targetCardId = line.summonCardId || line.speakerCardId;
      if (!targetCardId) return current;
      const rawCard = allCards.find((c) => c.id === targetCardId);
      if (!rawCard) return current;
      const card = cardFromLibrary(rawCard);
      const rawSide = line.summonSide ?? line.side;
      const side: 'player' | 'enemy' = rawSide === 'enemy' ? 'enemy' : 'player';
      const board = side === 'player' ? current.playerBoard : current.enemyBoard;
      const hasBoardCommander = board.some((u) => Boolean(u?.isCommander));
      const configuredHeroForSide =
        side === 'player' ? configuredPlayerHeroId : configuredEnemyHeroId;
      const isHeroRole = isCardHero(card, settings.heroConfig);
      const isCommanderHero =
        !hasBoardCommander &&
        (isHeroRole || card.id === configuredHeroForSide || !line.summonSlot);

      // Skip if this card or side commander is already placed
      if (board.some((u) => u && (u.card.id === card.id || (isCommanderHero && u.isCommander)))) {
        return current;
      }

      const defaultHeroSlot = getHeroStartingSlotIndex(card.id, settings.heroConfig, 4);
      let targetSlot: number =
        typeof line.summonSlot === 'number' && line.summonSlot >= 1 && line.summonSlot <= 9
          ? line.summonSlot - 1
          : isCommanderHero
            ? defaultHeroSlot
            : findOpenCenterOutSlot(board);
      if (targetSlot < 0 || board[targetSlot] !== null) {
        targetSlot = findOpenCenterOutSlot(board, defaultHeroSlot);
      }
      if (targetSlot < 0 || board[targetSlot] !== null) return current;

      const uid = `${side === 'player' ? 'p' : 'e'}-dlg-${uidCounterRef.current++}`;
      const res = summonSpecificCardToBoardSlot(
        current,
        side,
        card,
        targetSlot,
        uid,
        isCommanderHero,
        settings.heroConfig,
        side === 'player' && Boolean(settings.heroConfig?.heroNoAttack)
      );
      if (!res.summoned) return current;

      gridRef.current = res.nextState;
      setGrid(res.nextState);
      setSummoningKeys((prev) => ({ ...prev, [uid]: true }));
      const playback = resolveCardSummonPlayback(card);
      const useFadeOnly =
        isCommanderHero && resolveHeroSummonMode(card.id, settings.heroConfig) === 'fade';
      const durMs = useFadeOnly
        ? 520
        : Math.max(
            summonGrowLifetimeMs,
            playback.sequenceId !== 'none' ? playback.durationMs + 80 : 520
          );
      scheduleTimeout(() => {
        setSummoningKeys((prev) => {
          if (!prev[uid]) return prev;
          const copy = { ...prev };
          delete copy[uid];
          return copy;
        });
      }, durMs);
      return res.nextState;
    },
    [allCards, cardFromLibrary, configuredPlayerHeroId, configuredEnemyHeroId, settings.heroConfig, summonGrowLifetimeMs]
  );

  const finalizeEmptyIntroAfterDialogue = useCallback(
    (trigger: 'battle-start' | 'battle-end' | 'turn-event') => {
      if (trigger !== 'battle-start') return;
      let next = gridRef.current;
      let changed = false;

      const heroSlotFallbacks = [4, 1, 7, 3, 5, 0, 2, 6, 8];
      const ensureSideHeroes = (
        side: 'player' | 'enemy',
        configuredIds: string[] | undefined,
        fallbackHeroId?: string
      ) => {
        const candidateIds = Array.from(
          new Set(
            [...(configuredIds ?? []), ...(fallbackHeroId ? [fallbackHeroId] : [])].filter(
              (id): id is string => typeof id === 'string' && id.length > 0
            )
          )
        ).slice(0, 5);
        candidateIds.forEach((heroCardId, idx) => {
          const board = side === 'player' ? next.playerBoard : next.enemyBoard;
          if (board.some((u) => u && u.card.id === heroCardId)) return;
          const rawHero = allCards.find((c) => c.id === heroCardId);
          if (!rawHero) return;
          const heroCard = cardFromLibrary(rawHero);
          const fallbackSlot = heroSlotFallbacks[idx] ?? 4;
          const preferredSlot = getHeroStartingSlotIndex(
            heroCard.id,
            settings.heroConfig,
            fallbackSlot
          );
          const openSlot =
            board[preferredSlot] === null
              ? preferredSlot
              : findOpenCenterOutSlot(board, preferredSlot);
          if (openSlot < 0) return;
          const uid = `${side === 'player' ? 'p' : 'e'}-cmd-ensure-${uidCounterRef.current++}`;
          const res = summonSpecificCardToBoardSlot(
            next,
            side,
            heroCard,
            openSlot,
            uid,
            true,
            settings.heroConfig,
            side === 'player' && Boolean(settings.heroConfig?.heroNoAttack)
          );
          if (res.summoned) {
            next = res.nextState;
            changed = true;
            setSummoningKeys((prev) => ({ ...prev, [uid]: true }));
            const useFadeOnly = resolveHeroSummonMode(heroCard.id, settings.heroConfig) === 'fade';
            const durMs = useFadeOnly ? 520 : summonGrowLifetimeMs;
            scheduleTimeout(() => {
              setSummoningKeys((prev) => {
                if (!prev[uid]) return prev;
                const copy = { ...prev };
                delete copy[uid];
                return copy;
              });
            }, durMs);
          }
        });
      };

      ensureSideHeroes('player', battleHeroIds, configuredPlayerHeroId);
      ensureSideHeroes('enemy', enemyBattleHeroIds, configuredEnemyHeroId);

      if (next.playerHand.length === 0 && next.enemyHand.length === 0) {
        prevHandRef.current = [];
        next = dealOpeningHandsFromDecks(next, 5);
        changed = true;
      }

      if (changed) {
        gridRef.current = next;
        setGrid(next);
      }
    },
    [allCards, battleHeroIds, cardFromLibrary, configuredPlayerHeroId, configuredEnemyHeroId, enemyBattleHeroIds, settings.heroConfig, summonGrowLifetimeMs]
  );

  // Auto-center the 9-slot arena on the Player Hero's configured slot on narrow viewports
  useEffect(() => {
    const centerArena = () => {
      const el = arenaScrollRef.current;
      const heroEl = playerSlotRefs.current[playerHeroSlotIdx] ?? playerSlotRefs.current[4];
      if (!el || el.scrollWidth <= el.clientWidth) return;
      if (heroEl) {
        heroEl.scrollIntoView({ inline: 'center', block: 'nearest' });
      } else {
        el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) * 0.5);
      }
    };
    const el = arenaViewportRef.current;
    let resizeObserver: ResizeObserver | null = null;
    const syncViewportSize = () => {
      if (el) {
        setArenaViewportSize({
          width: el.clientWidth || window.innerWidth,
          height: el.clientHeight || Math.max(320, window.innerHeight - 260),
        });
      }
    };
    syncViewportSize();
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncViewportSize);
      resizeObserver.observe(el);
    }

    preloadExtractZ3SuperFrames();
    const raf = window.requestAnimationFrame(centerArena);
    window.addEventListener('resize', centerArena);
    window.addEventListener('resize', syncViewportSize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', centerArena);
      window.removeEventListener('resize', syncViewportSize);
      resizeObserver?.disconnect();
      timeoutsRef.current.forEach((id) => clearTimeout(id));
      timeoutsRef.current = [];
      if (hoverOpenTimerRef.current !== null) clearTimeout(hoverOpenTimerRef.current);
      if (hoverCloseTimerRef.current !== null) clearTimeout(hoverCloseTimerRef.current);
      if (handSmallHoverTimerRef.current !== null) clearTimeout(handSmallHoverTimerRef.current);
      if (wheelHideTimerRef.current !== null) clearTimeout(wheelHideTimerRef.current);
      if (wheelTriggerTimerRef.current !== null) clearTimeout(wheelTriggerTimerRef.current);
      if (superPowerRafRef.current !== null) cancelAnimationFrame(superPowerRafRef.current);
      if (superPowerLaunchRafRef.current !== null) cancelAnimationFrame(superPowerLaunchRafRef.current);
      superPowerCleanupRef.current?.();
      Object.values(fieldEffectTimersRef.current).forEach((id) => clearTimeout(id));
      fieldEffectTimersRef.current = {};
    };
  }, []);

  // Cinematic battle start:
  // - Empty-field campaign stages (e.g. Stage 1): 1s smooth fade-in onto empty battlefield, then open typewriter dialogue & summon characters as introduced.
  // - Standard stages: fade in, show hero portraits, summon into configured hero slots, then deal hand.
  useEffect(() => {
    const fadeInMs = Math.max(300, settings.introFadeInMs ?? 1000);
    const hasStartDialogue = Boolean(
      campaignDialogueKit?.enabled &&
        campaignDialogueKit.trigger === 'battle-start' &&
        campaignDialogueKit.lines.length > 0
    );

    if (usesEmptyFieldIntro && campaignDialogueKit) {
      const startEmptyDialogue = () => {
        setIntroActive(false);
        setActiveDialogue({
          trigger: 'battle-start',
          lines: campaignDialogueKit.lines,
          lineIndex: 0,
        });
        setIsPaused(true);
        applyDialogueLineSummon(campaignDialogueKit.lines[0]);
      };

      if (settings.playBattleIntro === false) {
        startEmptyDialogue();
        return;
      }

      setIntroActive(true);
      setIntroPhase('fadein');
      setIsPaused(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIntroPhase('portraits');
        });
      });
      const tFade = window.setTimeout(startEmptyDialogue, fadeInMs);
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
        clearTimeout(tFade);
      };
    }

    const portraitMs = Math.max(1000, settings.heroPortraitShowMs ?? 3000);
    const transformMs = Math.max(300, settings.heroCardTransformMs ?? 700);
    const summonMs = Math.max(300, settings.heroSummonTransitionMs ?? 1200);
    const pHeroUnit = grid.playerBoard.find((u) => u?.isCommander) ?? grid.playerBoard[4];
    const eHeroUnit = grid.enemyBoard.find((u) => u?.isCommander) ?? grid.enemyBoard[4];
    const pHeroPlayback = pHeroUnit ? resolveCardSummonPlayback(cardFromLibrary(pHeroUnit.card)) : null;
    const eHeroPlayback = eHeroUnit ? resolveCardSummonPlayback(cardFromLibrary(eHeroUnit.card)) : null;
    const heroRevealDurationMs = Math.max(
      summonGrowLifetimeMs,
      pHeroPlayback && pHeroPlayback.sequenceId !== 'none' ? pHeroPlayback.durationMs + 80 : 0,
      eHeroPlayback && eHeroPlayback.sequenceId !== 'none' ? eHeroPlayback.durationMs + 80 : 0
    );
    const beginAfterIntro = () => {
      setIntroActive(false);
      setHeroRevealActive(true);
      scheduleTimeout(() => setHeroRevealActive(false), heroRevealDurationMs);
      prevHandRef.current = [];
      setGrid((prev) => ({ ...prev, playerHand: [...prev.playerHand] }));
      if (hasStartDialogue && campaignDialogueKit) {
        setActiveDialogue({
          trigger: 'battle-start',
          lines: campaignDialogueKit.lines,
          lineIndex: 0,
        });
        setIsPaused(true);
      } else {
        setIsPaused(false);
      }
    };
    // Intro turned off: skip the portrait cinematic, still run hero summon & deal hand.
    if (settings.playBattleIntro === false) {
      beginAfterIntro();
      return;
    }
    setIntroActive(true);
    setIntroPhase('fadein');
    setIsPaused(true);
    const t1 = window.setTimeout(() => {
      setIntroPhase('portraits');
    }, fadeInMs);
    const t2 = window.setTimeout(() => {
      setIntroPhase('transform');
    }, fadeInMs + portraitMs);
    const t3 = window.setTimeout(() => {
      setIntroPhase('summon');
      arenaShakeTokenRef.current++;
      setArenaShake(true);
    }, fadeInMs + portraitMs + transformMs);
    const t4 = window.setTimeout(() => {
      arenaShakeTokenRef.current++;
      setArenaShake(false);
      beginAfterIntro();
    }, fadeInMs + portraitMs + transformMs + summonMs);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resultSnapshot) {
      onGameStateChange('gameover');
    } else if (isPaused && !introActive) {
      onGameStateChange('paused');
    } else {
      onGameStateChange('playing');
    }
  }, [isPaused, resultSnapshot, introActive, onGameStateChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (resultSnapshot) return;
      if (activeDialogue && e.key === 'Escape') {
        e.preventDefault();
        if (activeDialogue.pendingVictorySnap) {
          setResultSnapshot(activeDialogue.pendingVictorySnap);
        }
        const closingTrigger = activeDialogue.trigger;
        setActiveDialogue(null);
        finalizeEmptyIntroAfterDialogue(closingTrigger);
        setIsPaused(false);
        return;
      }
      if (e.key === 'Escape' && inspectedCardPreview) {
        e.preventDefault();
        setInspectedCardPreview(null);
        return;
      }
      if (e.key === 'Escape' && inspectGraveyard) {
        e.preventDefault();
        setInspectGraveyard(null);
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setHoverPreview(null);
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDialogue, resultSnapshot, inspectedCardPreview, inspectGraveyard]);

  const cancelHoverTimers = () => {
    if (hoverOpenTimerRef.current !== null) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const openHoverPreview = (
    target: Omit<HoverPreviewTarget, 'rect'>,
    anchorEl: HTMLElement
  ) => {
    if (phase !== 'player' || isPaused || resultSnapshot || inspectedCardPreview) return;
    if (
      dragSource !== null ||
      boardDrag !== null ||
      handDrag !== null ||
      fieldWheel !== null ||
      isAbilityTriggeringRef.current ||
      wheelHideTimerRef.current !== null
    ) {
      return;
    }
    if (selectedAttackerSlotRef.current !== null && target.source === 'enemy-board') return;
    // Enlarge mode turns hand hover into an in-place zoom instead of the big preview.
    if (settings.handPreviewMode === 'enlarge' && target.source === 'hand') return;
    // FIELD CARD SCALE ON HOVER off: no long-hover preview for field cards.
    // Spent (already acted) field cards never open one either.
    if (settings.disableFieldCardHoverScale && target.source !== 'hand') return;
    if (
      (target.source === 'player-board' && grid.playerBoard[target.index]?.hasAttacked) ||
      (target.source === 'enemy-board' && grid.enemyBoard[target.index]?.hasAttacked)
    ) {
      return;
    }

    cancelHoverTimers();
    activeHoverKeyRef.current = target.key ?? null;
    const r = anchorEl.getBoundingClientRect();
    const nextTarget: HoverPreviewTarget = {
      ...target,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    };

    // If a preview is already open for the same card, just refresh its rect.
    if (hoverPreview && hoverPreview.key === (target.key ?? null)) {
      setHoverPreview(nextTarget);
      setHoverPreviewVisible(true);
      return;
    }

    // If a preview is already open for a DIFFERENT card, close it right away and
    // do NOT show the new card until the configured appear (hover dwell) delay
    // has passed. This prevents switching cards from bypassing the wait time.
    if (hoverPreview) {
      cancelHoverTimers();
      activeHoverKeyRef.current = target.key ?? null;
      setHoverPreviewVisible(false);
      setHoverPreview(null);
      const delay =
        target.source === 'hand' ? settings.handPreviewAppearMs : settings.fieldPreviewAppearMs;
      hoverOpenTimerRef.current = window.setTimeout(() => {
        if (activeHoverKeyRef.current !== (target.key ?? null)) return;
        setHoverPreview(nextTarget);
        setHoverPreviewVisible(false);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setHoverPreviewVisible(true));
        });
        hoverOpenTimerRef.current = null;
      }, delay);
      return;
    }

    // Appear delay comes from Options, detected by card source (hand vs field).
    const delay =
      target.source === 'hand' ? settings.handPreviewAppearMs : settings.fieldPreviewAppearMs;
    hoverOpenTimerRef.current = window.setTimeout(() => {
      setHoverPreview(nextTarget);
      setHoverPreviewVisible(false);
      // Double rAF lets the fade-in transition run from opacity 0.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setHoverPreviewVisible(true));
      });
      hoverOpenTimerRef.current = null;
    }, delay);
  };

  const scheduleHoverClose = (leavingKey?: string) => {
    // If the pointer has already moved onto another card, do not schedule a close
    // for the card we are leaving; the new card keeps the preview alive.
    const keyToCheck = leavingKey ?? hoverPreview?.key ?? null;
    if (keyToCheck && activeHoverKeyRef.current && activeHoverKeyRef.current !== keyToCheck) {
      return;
    }
    if (hoverOpenTimerRef.current !== null) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      clearTimeout(hoverCloseTimerRef.current);
    }
    // Disappear delay (Options, by source) keeps the preview up briefly after the
    // pointer leaves, then it fades out over the fade-out duration and unmounts.
    const isHandPreview = hoverPreview?.source === 'hand';
    const fadeOutMs = !hoverPreview
      ? 0
      : isHandPreview
      ? settings.handPreviewFadeOutMs
      : settings.fieldPreviewFadeOutMs;
    const disappearMs = !hoverPreview
      ? 0
      : isHandPreview
      ? settings.handPreviewDisappearMs
      : settings.fieldPreviewDisappearMs;
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoverPreviewVisible(false);
      hoverCloseTimerRef.current = window.setTimeout(() => {
        activeHoverKeyRef.current = null;
        setHoverPreview(null);
        hoverCloseTimerRef.current = null;
      }, fadeOutMs);
    }, disappearMs);
  };

  const closeHoverImmediately = () => {
    cancelHoverTimers();
    activeHoverKeyRef.current = null;
    setHoverPreviewVisible(false);
    setHoverPreview(null);
  };

  // Switching "FIELD CARD SCALE ON HOVER" off mid-battle closes any open
  // field long-hover preview right away (hand previews are unaffected) and
  // clears the pending appear timer so it cannot pop back in behind Options.
  useEffect(() => {
    if (!settings.disableFieldCardHoverScale) return;
    if (hoverOpenTimerRef.current !== null) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    activeHoverKeyRef.current = null;
    setHoverPreviewVisible(false);
    setHoverPreview((cur) => (cur && cur.source !== 'hand' ? null : cur));
  }, [settings.disableFieldCardHoverScale]);

  const clearBannerNotice = useCallback(() => {
    if (bannerNoticeTimerRef.current !== null) {
      clearTimeout(bannerNoticeTimerRef.current);
      bannerNoticeTimerRef.current = null;
    }
    setBannerNotice(null);
  }, []);

  const showBannerNotice = useCallback(
    (
      text: string,
      tone: 'damage' | 'heal' | 'shield' | 'draw' | 'buff' = 'buff',
      durationMs = 2400
    ) => {
      if (bannerNoticeTimerRef.current !== null) {
        clearTimeout(bannerNoticeTimerRef.current);
      }
      const token = ++bannerNoticeTokenRef.current;
      setBannerNotice({ text, tone, token });
      bannerNoticeTimerRef.current = window.setTimeout(() => {
        bannerNoticeTimerRef.current = null;
        setBannerNotice((cur) => (cur && cur.token === token ? null : cur));
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (bannerNoticeTimerRef.current !== null) {
        clearTimeout(bannerNoticeTimerRef.current);
      }
    };
  }, []);

  const getSlotCenter = (side: 'player' | 'enemy', slot: number) => {
    const el = side === 'player' ? playerSlotRefs.current[slot] : enemySlotRefs.current[slot];
    if (!el) {
      return {
        x: window.innerWidth * 0.5,
        y: side === 'player' ? window.innerHeight * 0.54 : window.innerHeight * 0.34,
      };
    }
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  };

  const playHitVfx = useCallback(
    (
      ev: GridCombatHitEvent,
      cardOrElement: CardData | CardData['element'],
      modeOverride?: EffectModeId,
      wheelEffectOverride?: WheelEffectId
    ) => {
      const isSupportEvent = Boolean(ev.heal && ev.damage === 0);
      const targetSide = isSupportEvent ? ev.side : ev.side === 'player' ? 'enemy' : 'player';
      const fromPos = getSlotCenter(ev.side, ev.fromSlot);
      const toPos = getSlotCenter(targetSide, ev.toSlot);

      const cardObj = typeof cardOrElement === 'string' ? null : cardFromLibrary(cardOrElement);
      const cardElement = typeof cardOrElement === 'string' ? cardOrElement : cardObj!.element;
      const effectiveMode = modeOverride ?? ev.mode;
      const attackSpec = cardObj
        ? wheelEffectOverride
          ? cardWheelAttackSpec(cardObj, wheelEffectOverride)
          : resolveBattleModeActionVisual(cardObj, effectiveMode)
        : null;
      const vfxType = attackSpec ? attackSpec.vfxType : mapElementToVfx(cardElement);
      const beamColor = attackSpec ? attackSpec.beamColor : ev.color;
      const beamSecondary = attackSpec ? attackSpec.beamSecondary : ev.secondary;
      const spawnSkulls =
        (attackSpec
          ? attackSpec.spawnSkulls
          : cardElement === 'DARK' || cardElement === 'POISON / DARK') || ev.ko;

      soundEngine.playAbility(vfxType, ev.ko || Boolean(attackSpec?.isCrit));

      const isStrikeHit = !wheelEffectOverride || wheelEffectOverride === 'strike';
      const playback = isStrikeHit && cardObj ? resolveCardAttackPlayback(cardObj) : null;
      const lungeMs = playback ? playback.lungeDurationMs : 360;

      if (isStrikeHit) {
        const atkToken = ++animTokenRef.current;
        setAttackingSlots((prev) => setSlotAnimValue(prev, ev.side, ev.fromSlot, atkToken));
        scheduleTimeout(() => {
          setAttackingSlots((prev) => clearSlotAnimIfMatch(prev, ev.side, ev.fromSlot, atkToken));
        }, lungeMs);
      }

      if (isStrikeHit && playback && playback.sequenceId !== 'none') {
        const seqKey = ++animTokenRef.current;
        setAttackSequenceSlots((prev) => setSlotAnimValue(prev, ev.side, ev.fromSlot, seqKey));
        scheduleTimeout(() => {
          setAttackSequenceSlots((prev) =>
            clearSlotAnimIfMatch(prev, ev.side, ev.fromSlot, seqKey)
          );
        }, playback.durationMs);
      }

      if (ev.damage > 0 || wheelEffectOverride === 'acidic-corrosion') {
        const hitToken = ++animTokenRef.current;
        setHitSlots((prev) => setSlotAnimValue(prev, targetSide, ev.toSlot, hitToken));
        scheduleTimeout(() => {
          setHitSlots((prev) => clearSlotAnimIfMatch(prev, targetSide, ev.toSlot, hitToken));
        }, 320);

        const shakeToken = ++arenaShakeTokenRef.current;
        setArenaShake(true);
        scheduleTimeout(() => {
          if (arenaShakeTokenRef.current === shakeToken) {
            setArenaShake(false);
          }
        }, 300);
      }
    },
    [allCards]
  );

  const toggleEffectKey = (key: string) => {
    if (settings.disableRarityEffectButton) return;
    setEffectOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const findBoardUnitByUid = (cardKey: string): BattleBoardUnit | undefined =>
    gridRef.current.playerBoard.find((u) => u?.uid === cardKey) ??
    gridRef.current.enemyBoard.find((u) => u?.uid === cardKey) ??
    undefined;

  const getUnitWheelSlots = (
    unitOrCard: Pick<BattleBoardUnit, 'card' | 'isCommander' | 'allowTransform' | 'heroEffectSlots'> | CardData,
    isCommanderOverride?: boolean
  ): CardWheelSlot[] => {
    const isBoardUnit = 'card' in unitOrCard;
    const rawCard = isBoardUnit ? unitOrCard.card : unitOrCard;
    const libCard = cardFromLibrary(rawCard);
    const isCmd = isBoardUnit ? Boolean(unitOrCard.isCommander) : Boolean(isCommanderOverride);
    if (isCmd) {
      return resolveCommanderWheelSlots(
        libCard,
        settings.heroConfig,
        isBoardUnit ? unitOrCard.heroEffectSlots : undefined,
        isBoardUnit ? unitOrCard.allowTransform : undefined
      );
    }
    return getCardWheelSlots(libCard);
  };

  const getUnitActiveMode = (
    cardKey: string,
    card: CardData,
    unitOverride?: Pick<BattleBoardUnit, 'card' | 'isCommander' | 'allowTransform' | 'heroEffectSlots'>
  ): EffectModeId => {
    const libCard = cardFromLibrary(card);
    if (unitWheelModes[cardKey]) return unitWheelModes[cardKey];
    const resolvedUnit = unitOverride ?? findBoardUnitByUid(cardKey);
    const slots = resolvedUnit ? getUnitWheelSlots(resolvedUnit) : getCardWheelSlots(libCard);
    const firstActiveIdx = findFirstActiveWheelSlot(slots);
    if (firstActiveIdx >= 0 && slots[firstActiveIdx]?.effectId) {
      return wheelEffectToModeId(slots[firstActiveIdx].effectId);
    }
    return libCard.attackMode ?? 'strike';
  };

  const getUnitActiveWheelEffect = (
    cardKey: string,
    card: CardData,
    unitOverride?: Pick<BattleBoardUnit, 'card' | 'isCommander' | 'allowTransform' | 'heroEffectSlots'>
  ): WheelEffectId | null => {
    if (unitWheelEffects[cardKey]) return unitWheelEffects[cardKey];
    const libCard = cardFromLibrary(card);
    const resolvedUnit = unitOverride ?? findBoardUnitByUid(cardKey);
    const slots = resolvedUnit ? getUnitWheelSlots(resolvedUnit) : getCardWheelSlots(libCard);
    const firstActiveIdx = findFirstActiveWheelSlot(slots);
    if (firstActiveIdx < 0) return null;
    return slots[firstActiveIdx]?.effectId ?? null;
  };

  const activateFieldEffect = (cardKey: string, card: CardData, mode: EffectModeId) => {
    const previousTimer = fieldEffectTimersRef.current[cardKey];
    if (previousTimer !== undefined) {
      clearTimeout(previousTimer);
      delete fieldEffectTimersRef.current[cardKey];
    }
    setActiveFieldEffectModes((current) => ({ ...current, [cardKey]: mode }));
    const durationMs = effectDurationForMode(card, mode);
    if (durationMs === null) return;

    const timerId = window.setTimeout(() => {
      if (fieldEffectTimersRef.current[cardKey] !== timerId) return;
      delete fieldEffectTimersRef.current[cardKey];
      setActiveFieldEffectModes((current) => {
        if (current[cardKey] !== mode) return current;
        const next = { ...current };
        delete next[cardKey];
        return next;
      });
    }, durationMs);
    fieldEffectTimersRef.current[cardKey] = timerId;
  };

  const activateFieldWheelEffect = (
    cardKey: string,
    card: CardData,
    effectId: WheelEffectId,
    slotDurationMs: number
  ) => {
    const previousTimer = fieldEffectTimersRef.current[cardKey];
    if (previousTimer !== undefined) {
      clearTimeout(previousTimer);
      delete fieldEffectTimersRef.current[cardKey];
    }

    const mappedMode = wheelEffectToModeId(effectId);
    setActiveFieldWheelEffects((current) => ({ ...current, [cardKey]: effectId }));
    setActiveFieldEffectModes((current) => ({ ...current, [cardKey]: mappedMode }));

    const resolvedDuration = cardWheelDurationMs(card, effectId, slotDurationMs);
    if (resolvedDuration === null) return;

    const timerId = window.setTimeout(() => {
      if (fieldEffectTimersRef.current[cardKey] !== timerId) return;
      delete fieldEffectTimersRef.current[cardKey];
      setActiveFieldWheelEffects((current) => {
        if (current[cardKey] !== effectId) return current;
        const next = { ...current };
        delete next[cardKey];
        return next;
      });
      setActiveFieldEffectModes((current) => {
        if (current[cardKey] !== mappedMode) return current;
        const next = { ...current };
        delete next[cardKey];
        return next;
      });
    }, Math.max(500, resolvedDuration));
    fieldEffectTimersRef.current[cardKey] = timerId;
  };

  const executeWheelSlotTrigger = (
    slotIndex: number,
    effectId: WheelEffectId,
    durationMs: number,
    slotValue?: number,
    holdDurationMs?: number
  ) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    const currentGrid = gridRef.current;
    const unit = currentGrid.playerBoard[slotIndex];
    if (!unit || unit.hasAttacked || unit.currentHealth <= 0) return;

    const libCard = cardFromLibrary(unit.card);
    const unitSlots = getUnitWheelSlots(unit);
    const matchedSlot = unitSlots.find((s) => s.enabled && s.effectId === effectId);
    if (effectId === 'transform' && unit.isCommander && unit.allowTransform === false) {
      showBannerNotice('HERO TRANSFORMATION DISABLED', 'buff');
      setCombatLog(`${unit.card.name} does not transform while assigned as Hero.`);
      return;
    }
    if (matchedSlot && !isWheelSlotUnlocked(matchedSlot, unit.turnsSurvived ?? 0)) {
      const req = getSlotRequiredTurns(matchedSlot);
      showBannerNotice(
        `LOCKED · SURVIVE ${req} ${req === 1 ? 'TURN' : 'TURNS'} (${unit.turnsSurvived ?? 0}/${req})`,
        'buff'
      );
      setCombatLog(
        `${unit.card.name} Transformation unlocks at Turn ${req + 1} (${unit.turnsSurvived ?? 0}/${req} turns survived).`
      );
      return;
    }

    const resolvedAmount = slotValue ?? resolveSlotValue(matchedSlot, effectId);
    const meta = WHEEL_EFFECT_META[effectId];
    const customBeam = cardWheelAttackSpec(libCard, effectId);
    const customAura = null;
    const pos = getSlotCenter('player', slotIndex);

    if (effectId === 'strike') {
      if (!unitSlots[0]?.enabled) {
        setCombatLog(`${unit.card.name} has Strike Mode disabled (Pacifist).`);
        return;
      }
      if (unit.isCommander && (unit.canAttack === false || unit.attack <= 0)) {
        setCombatLog(
          `${unit.card.name} has Hero Attack disabled — scroll to a utility ability or enable Attack in Libraries → Heroes.`
        );
        return;
      }
      setSelectedAttackerSlot(slotIndex);
      setCombatLog(
        `⚔ STRIKE MODE: ${unit.card.name} ready — click an Enemy card to strike!`
      );
      return;
    }

    if (effectId === 'drag') {
      const remaining = getUnitRemainingDrags({ ...unit, card: libCard }, slotIndex);
      setCombatLog(
        remaining > 0
          ? `⇄ FIELD DRAG: ${unit.card.name} has ${remaining} drag${remaining === 1 ? '' : 's'} left this turn — drag directly to any Player Slot to move/swap!`
          : `⇄ FIELD DRAG: ${unit.card.name} has no drags remaining this turn.`
      );
      return;
    }

    closeHoverImmediately();
    isAbilityTriggeringRef.current = true;
    const abilityToken = ++abilityTriggerTokenRef.current;
    // Safety net: this trigger ALWAYS releases the hover lock when its
    // sequence ends, no matter which branch below runs (draw / transform /
    // plain event / early returns). Branch timers may release earlier.
    const abilityPlaybackForLock = resolveCardAbilityPlayback(libCard);
    const lockReleaseMs =
      abilityPlaybackForLock.sequenceId !== 'none'
        ? abilityPlaybackForLock.durationMs + 120
        : 750;
    scheduleTimeout(() => releaseAbilityTriggerLock(abilityToken), lockReleaseMs);
    activateFieldWheelEffect(unit.uid, libCard, effectId, durationMs);
    const syncedGrid =
      libCard === unit.card
        ? currentGrid
        : {
            ...currentGrid,
            playerBoard: currentGrid.playerBoard.map((u, idx) =>
              idx === slotIndex && u ? { ...u, card: libCard } : u
            ),
          };
    const res = resolveBoardWheelEffectTrigger(
      syncedGrid,
      'player',
      slotIndex,
      effectId,
      true,
      resolvedAmount,
      activeTargetImpacts,
      combatOptionsRef.current,
      allCards,
      holdDurationMs
    );
    if (!res.triggered) {
      releaseAbilityTriggerLock(abilityToken);
      if (effectId === 'upgrade-super-power' && (res.superPowerCapMs ?? 0) >= MAX_SUPER_POWER_CAP_MS) {
        showBannerNotice('SUPER POWER MAXED · 6.0S (TIER 3 UNLOCKED)', 'buff');
        setCombatLog(`⚡ ${unit.card.name} Super Power is ALREADY MAXED at 6.0s (Tier 3)!`);
      }
      return;
    }

    setGrid(res.nextState);
    setSelectedAttackerSlot(null);
    setDragSource(null);

    if (res.event?.transformedFromCard && res.event?.transformedToCard) {
      const fromCard = res.event.transformedFromCard;
      const toCard = res.event.transformedToCard;
      soundEngine.playVictory();
      soundEngine.playAbility('lightning', true);
      const transformToken = ++animTokenRef.current;
      setTransformingSlots((prev) => setSlotAnimValue(prev, 'player', slotIndex, transformToken));
      scheduleTimeout(() => {
        setTransformingSlots((prev) =>
          clearSlotAnimIfMatch(prev, 'player', slotIndex, transformToken)
        );
        releaseAbilityTriggerLock(abilityToken);
      }, 950);

      const evolvedSlots = getUnitWheelSlots({ ...unit, card: toCard });
      const resetIdx = Math.max(0, findFirstActiveWheelSlot(evolvedSlots, 0));
      fieldWheelIndexByKeyRef.current[unit.uid] = resetIdx;
      setUnitWheelEffects((prev) => ({
        ...prev,
        [unit.uid]: evolvedSlots[resetIdx]?.effectId ?? 'strike',
      }));
      setUnitWheelModes((prev) => ({
        ...prev,
        [unit.uid]: wheelEffectToModeId(evolvedSlots[resetIdx]?.effectId ?? 'strike'),
      }));

      vfxRef.current?.spawnShockwave(pos.x, pos.y, '#d97706');
      showBannerNotice(`TRANSFORM: ${fromCard.name} → ${toCard.name}`, 'buff', 3200);
      setCombatLog(
        `${fromCard.name} evolved into ${toCard.name} (ATK ${toCard.attack} · HP ${toCard.health}).`
      );
      return;
    }

    const abilityPlayback = resolveCardAbilityPlayback(libCard);
    if (abilityPlayback.sequenceId !== 'none') {
      const seqKey = ++animTokenRef.current;
      setAbilitySequenceSlots((prev) => setSlotAnimValue(prev, 'player', slotIndex, seqKey));
      scheduleTimeout(() => {
        setAbilitySequenceSlots((prev) =>
          clearSlotAnimIfMatch(prev, 'player', slotIndex, seqKey)
        );
      }, abilityPlayback.durationMs);
    }

    // Return wheel readiness to slot 1 (Strike) on subsequent turns unless re-scrolled
    const slotsAfterCast = getUnitWheelSlots(unit);
    const defaultStrikeIdx = Math.max(0, findFirstActiveWheelSlot(slotsAfterCast));
    fieldWheelIndexByKeyRef.current[unit.uid] = defaultStrikeIdx;
    setUnitWheelEffects((prev) => ({
      ...prev,
      [unit.uid]: slotsAfterCast[defaultStrikeIdx]?.effectId ?? 'strike',
    }));
    setUnitWheelModes((prev) => ({
      ...prev,
      [unit.uid]: wheelEffectToModeId(slotsAfterCast[defaultStrikeIdx]?.effectId ?? 'strike'),
    }));

    const effectPrimaryColor =
      customAura
        ? customBeam.beamColor
        : libCard.attackArtByWheel?.[effectId] && libCard.attackArtByWheel[effectId] !== 'element'
        ? customBeam.beamColor
        : meta.color;
    const effectSecondaryColor =
      customAura
        ? customBeam.beamSecondary
        : libCard.attackArtByWheel?.[effectId] && libCard.attackArtByWheel[effectId] !== 'element'
        ? customBeam.beamSecondary
        : meta.secondary;

    if (abilityPlayback.sequenceId === 'none') {
      const vfxKey = ++animTokenRef.current;
      const vfxDur = Math.max(950, Math.min(1800, durationMs || 1200));
      const vfxEntry = {
        title: meta.formatBannerText(resolvedAmount),
        color: effectPrimaryColor,
        secondary: effectSecondaryColor,
        key: vfxKey,
      };
      setAbilityVfxSlots((prev) => setSlotAnimValue(prev, 'player', slotIndex, vfxEntry));
      scheduleTimeout(() => {
        setAbilityVfxSlots((prev) =>
          clearSlotAnimIfMatch(prev, 'player', slotIndex, vfxEntry, (v) => v.key)
        );
      }, vfxDur);
    }

    if (effectId === 'draw') {
      const intendedDraw = res.intendedDraw ?? 0;
      soundEngine.playAbility(
        customAura || libCard.attackArtByWheel?.draw ? customBeam.vfxType : 'lightning',
        false
      );
      const drawBanner = formatWheelAbilityBanner({
        effectId: 'draw',
        amount: resolvedAmount,
        intendedDraw,
      });
      showBannerNotice(drawBanner.text, drawBanner.tone);
      const startDrawDelay =
        abilityPlayback.sequenceId !== 'none'
          ? Math.max(220, Math.round(abilityPlayback.durationMs * 0.42))
          : 140;
      if (intendedDraw > 0) {
        const multi = intendedDraw > 1 ? Math.max(1, settings.drawMultipleSpeed * intendedDraw) : 1;
        drawMultiSpeedRef.current = multi;
        let rem = intendedDraw;
        const gap = Math.max(80, Math.round((settings.cardDrawSpeedMs + 150) / multi));
        const drawOne = () => {
          setGrid((current) => drawCardForSide(current, 'player'));
          rem--;
          if (rem > 0) {
            scheduleTimeout(drawOne, gap);
          } else {
            scheduleTimeout(() => {
              drawMultiSpeedRef.current = 1;
              releaseAbilityTriggerLock(abilityToken);
            }, gap);
          }
        };
        scheduleTimeout(drawOne, startDrawDelay);
      } else {
        const clearDelay = abilityPlayback.sequenceId !== 'none' ? abilityPlayback.durationMs : 200;
        scheduleTimeout(() => {
          releaseAbilityTriggerLock(abilityToken);
        }, clearDelay);
      }
      setCombatLog(
        intendedDraw > 0
          ? `✦ ${unit.card.name} activated DRAW CARDS — drawing ${intendedDraw} card${intendedDraw === 1 ? '' : 's'}!`
          : `✦ ${unit.card.name} activated DRAW CARDS (hand/deck limit reached).`
      );
      return;
    }

    if (res.event) {
      playHitVfx(res.event, libCard, wheelEffectToModeId(effectId), effectId);
    }
    if (res.splashEvents && res.splashEvents.length > 0) {
      for (const splashEv of res.splashEvents) {
        playHitVfx(splashEv, libCard, wheelEffectToModeId(effectId), effectId);
      }
    }
    const wheelTotalDamage =
      (res.event?.damage ?? 0) +
      (res.splashEvents?.reduce((sum, ev) => sum + ev.damage, 0) ?? 0);
    if (wheelTotalDamage > 0) {
      recordPlayerDamageTelemetry(libCard, wheelTotalDamage, res.nextState);
    }

    const resetAbilityActiveTimer = window.setTimeout(() => {
      releaseAbilityTriggerLock(abilityToken);
    }, Math.max(750, abilityPlayback.sequenceId !== 'none' ? abilityPlayback.durationMs : 0));
    timeoutsRef.current.push(resetAbilityActiveTimer);

    if (effectId === 'upgrade-super-power') {
      const nextCap = res.superPowerCapMs ?? 4000;
      const nextSec = (nextCap / 1000).toFixed(0);
      soundEngine.playAbility('lightning', nextCap >= MAX_SUPER_POWER_CAP_MS);
      vfxRef.current?.spawnShockwave(pos.x, pos.y, '#fbbf24');
      showBannerNotice(`SUPER POWER UPGRADED · ${nextSec}.0S MAX HOLD`, 'buff', 2800);
      setCombatLog(
        `⚡ ${unit.card.name} upgraded Super Power hold cap to ${nextSec}.0s (${
          nextCap >= MAX_SUPER_POWER_CAP_MS ? 'Full Tier 3 unlocked' : 'Tier 2 unlocked'
        })!`
      );
      return;
    }

    if (effectId === 'super-power') {
      const primaryEv = res.event;
      const splashTotal = res.splashEvents?.reduce((sum, ev) => sum + ev.damage, 0) ?? 0;
      const totalDmg = (primaryEv?.damage ?? 0) + splashTotal;
      const anyKo = Boolean(primaryEv?.ko || res.splashEvents?.some((ev) => ev.ko));
      const tierNum = res.superPowerTier ?? 1;
      const tierLabel =
        tierNum === 3
          ? 'TIER 3 FULL SUPER POWER'
          : tierNum === 2
            ? 'TIER 2 UPGRADED SUPER POWER'
            : 'TIER 1 SUPER POWER';
      soundEngine.playAbility('flame', tierNum >= 2 || anyKo);
      showBannerNotice(
        `🔥 ${tierLabel} · DAMAGE: ${totalDmg}${anyKo ? ' (KO!)' : ''}`,
        'damage',
        2900
      );
      setCombatLog(
        `🔥 ${unit.card.name} unleashed ${tierLabel} for ${totalDmg} total damage${
          res.splashEvents?.length ? ` across ${1 + res.splashEvents.length} enemies` : ''
        }${anyKo ? ' (KO!)' : ''}!`
      );
      scheduleTimeout(() => {
        finishIfEnded(gridRef.current);
      }, 460);
      return;
    }

    const shortDetail = meta.formatShortDetail(resolvedAmount);
    const primaryEvent = res.event;
    const wheelBanner = formatWheelAbilityBanner({
      effectId,
      amount: resolvedAmount,
      damage: primaryEvent?.damage ?? 0,
      heal: primaryEvent?.heal ?? 0,
      selfHeal: primaryEvent?.selfHeal ?? 0,
      shieldAmount: primaryEvent?.shieldAmount ?? 0,
      ko: primaryEvent?.ko ?? false,
    });
    showBannerNotice(wheelBanner.text, wheelBanner.tone);
    if (effectId === 'heal' || effectId === 'summon-bless') {
      setCombatLog(`✦ ${unit.card.name} triggered ${meta.label} (+${primaryEvent?.heal ?? resolvedAmount} HP)!`);
    } else if (effectId === 'shield' || effectId === 'thorns') {
      setCombatLog(
        `✦ ${unit.card.name} triggered ${meta.label} (+${primaryEvent?.shieldAmount ?? resolvedAmount} Shield)!`
      );
    } else if (effectId === 'acidic-corrosion') {
      setCombatLog(
        `☣ ${unit.card.name} touched the target with ACIDIC CORROSION (-${resolvedAmount} HP at end of each turn)!`
      );
    } else {
      setCombatLog(
        `✦ ${unit.card.name} triggered ${meta.label} (${shortDetail}, ${primaryEvent?.damage ?? 0} DMG)!`
      );
    }

    scheduleTimeout(() => {
      finishIfEnded(gridRef.current);
    }, 420);
  };

  const cancelSuperPowerHold = () => {
    if (superPowerRafRef.current !== null) {
      cancelAnimationFrame(superPowerRafRef.current);
      superPowerRafRef.current = null;
    }
    if (superPowerLaunchRafRef.current !== null) {
      cancelAnimationFrame(superPowerLaunchRafRef.current);
      superPowerLaunchRafRef.current = null;
    }
    superPowerCleanupRef.current?.();
    superPowerCleanupRef.current = null;
    setSuperPowerHold(null);
  };

  const startSuperPowerHold = (slotIndex: number, chosenSlotOverride?: CardWheelSlot) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current || introActive) return;
    if (superPowerRafRef.current !== null || superPowerLaunchRafRef.current !== null) return;

    const unit = gridRef.current.playerBoard[slotIndex];
    if (!unit || unit.hasAttacked || unit.currentHealth <= 0) return;

    const libCard = cardFromLibrary(unit.card);
    const superSlot =
      chosenSlotOverride ??
      getUnitWheelSlots(unit).find((s) => s.enabled && s.effectId === 'super-power');
    if (!superSlot || !superSlot.enabled || superSlot.effectId !== 'super-power') return;

    closeHoverImmediately();
    if (wheelHideTimerRef.current !== null) {
      clearTimeout(wheelHideTimerRef.current);
      wheelHideTimerRef.current = null;
    }
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }
    pendingWheelTriggerRef.current = null;
    setFieldWheel(null);

    const unitCapMs = getUnitSuperPowerCapMs(unit);
    const stopLimitMs = clampSlotDurationMs(superSlot.durationMs ?? 6000, 'super-power');
    const effectiveMaxHoldMs = Math.max(500, Math.min(unitCapMs, stopLimitMs));
    const baseDamage = resolveSlotValue(superSlot, 'super-power');

    soundEngine.playCardOverlay();
    setSelectedAttackerSlot(null);
    setCombatLog(
      `🔥 CHARGING ${unit.card.name} SUPER POWER (Cap ${(effectiveMaxHoldMs / 1000).toFixed(1)}s) — keep holding Left-Click!`
    );

    const startedAt = performance.now();
    let lastTier = 1;
    let released = false;
    let pointerReleased = false;

    setSuperPowerHold({
      slotIndex,
      unitUid: unit.uid,
      casterName: unit.card.name,
      casterAttack: unit.attack,
      baseDamage,
      unitCapMs,
      effectiveMaxHoldMs,
      holdMs: 0,
      launching: false,
      launchProgress: 0,
      z3HeroOverride: resolveExtractAutoLvl3Z3HeroForCard(unit.card),
    });

    const finalizeHold = (finalHoldMs: number, releasedByPointer = false) => {
      if (released) return;
      released = true;
      if (releasedByPointer) pointerReleased = true;
      if (superPowerRafRef.current !== null) {
        cancelAnimationFrame(superPowerRafRef.current);
        superPowerRafRef.current = null;
      }
      superPowerCleanupRef.current?.();
      superPowerCleanupRef.current = null;

      pendingWheelTriggerRef.current = null;
      setSelectedAttackerSlot(null);
      suppressBoardClickRef.current = true;

      let cleanupDone = false;
      const blockClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
      };
      const finishClickSuppression = () => {
        if (cleanupDone) return;
        cleanupDone = true;
        window.removeEventListener('click', blockClick, true);
        window.removeEventListener('mouseup', onTrailingPointerUp, true);
        window.removeEventListener('pointerup', onTrailingPointerUp, true);
        window.removeEventListener('blur', finishClickSuppression);
        suppressBoardClickRef.current = false;
      };
      const onTrailingPointerUp = () => {
        pointerReleased = true;
        window.setTimeout(finishClickSuppression, 220);
      };

      window.addEventListener('click', blockClick, true);
      if (pointerReleased) {
        window.setTimeout(finishClickSuppression, 240);
      } else {
        // Auto-fired at full charge while Left-Click is still held: keep clicks blocked until mouse release!
        window.addEventListener('mouseup', onTrailingPointerUp, true);
        window.addEventListener('pointerup', onTrailingPointerUp, true);
        window.addEventListener('blur', finishClickSuppression);
        window.setTimeout(finishClickSuppression, 8000);
      }

      const clampedFinal = Math.max(350, Math.min(effectiveMaxHoldMs, Math.round(finalHoldMs)));
      const launchStart = performance.now();
      const launchDuration = 540;

      setSuperPowerHold((cur) =>
        cur ? { ...cur, holdMs: clampedFinal, launching: true, launchProgress: 0 } : null
      );

      executeWheelSlotTrigger(slotIndex, 'super-power', clampedFinal, baseDamage, clampedFinal);

      const stepLaunch = () => {
        const p = Math.min(1, (performance.now() - launchStart) / launchDuration);
        if (p < 1) {
          setSuperPowerHold((cur) => (cur ? { ...cur, launchProgress: p } : null));
          superPowerLaunchRafRef.current = requestAnimationFrame(stepLaunch);
        } else {
          superPowerLaunchRafRef.current = null;
          setSuperPowerHold(null);
        }
      };
      superPowerLaunchRafRef.current = requestAnimationFrame(stepLaunch);
    };

    const onRelease = () => {
      finalizeHold(performance.now() - startedAt, true);
    };
    superPowerCleanupRef.current = () => {
      window.removeEventListener('mouseup', onRelease);
      window.removeEventListener('blur', onRelease);
    };
    window.addEventListener('mouseup', onRelease);
    window.addEventListener('blur', onRelease);

    const stepHold = () => {
      if (released) return;
      const elapsed = performance.now() - startedAt;
      const clamped = Math.min(effectiveMaxHoldMs, elapsed);
      const curTier = getSuperPowerTierFromHoldMs(clamped);
      if (curTier > lastTier) {
        lastTier = curTier;
        soundEngine.playAbility('flame', curTier === 3);
      }
      setSuperPowerHold((cur) => (cur ? { ...cur, holdMs: clamped } : null));
      if (elapsed >= effectiveMaxHoldMs) {
        finalizeHold(effectiveMaxHoldMs);
        return;
      }
      superPowerRafRef.current = requestAnimationFrame(stepHold);
    };
    superPowerRafRef.current = requestAnimationFrame(stepHold);
  };

  const handleFieldWheelSlotSelect = (
    cardKey: string,
    card: CardData,
    side: 'player' | 'enemy',
    boardSlot: number,
    slotIndex: number
  ) => {
    if (isPaused || resultSnapshot || inspectedCardPreview || introActive) return;
    if (side !== 'player' || phase !== 'player') return;
    closeHoverImmediately();

    const libCard = cardFromLibrary(card);
    const boardUnit = grid.playerBoard[boardSlot];
    const unitTurns = boardUnit?.turnsSurvived ?? 0;
    const slots = boardUnit ? getUnitWheelSlots(boardUnit) : getCardWheelSlots(libCard);
    const chosenSlot = slots[slotIndex];
    if (!chosenSlot || !chosenSlot.enabled || !chosenSlot.effectId) return;

    if (!isWheelSlotUnlocked(chosenSlot, unitTurns)) {
      const req = getSlotRequiredTurns(chosenSlot);
      showBannerNotice(
        `LOCKED · SURVIVE ${req} ${req === 1 ? 'TURN' : 'TURNS'} (${unitTurns}/${req})`,
        'buff'
      );
      setCombatLog(
        `${libCard.name} Transformation unlocks at Turn ${req + 1} (${unitTurns}/${req} turns survived).`
      );
      return;
    }

    const chosenEffect: WheelEffectId = chosenSlot.effectId;
    const chosenMode = wheelEffectToModeId(chosenEffect);
    const slotDurationMs = chosenSlot.durationMs ?? 1500;

    fieldWheelIndexByKeyRef.current[cardKey] = slotIndex;
    setUnitWheelEffects((prev) => ({ ...prev, [cardKey]: chosenEffect }));
    setUnitWheelModes((prev) => ({ ...prev, [cardKey]: chosenMode }));

    if (wheelHideTimerRef.current !== null) {
      clearTimeout(wheelHideTimerRef.current);
      wheelHideTimerRef.current = null;
    }
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }
    pendingWheelTriggerRef.current = null;
    setFieldWheel(null);

    soundEngine.playClick();
    executeWheelSlotTrigger(
      boardSlot,
      chosenEffect,
      slotDurationMs,
      resolveSlotValue(chosenSlot, chosenEffect)
    );
  };

  const handleFieldCardWheelStep = (
    cardKey: string,
    card: CardData,
    dir: 1 | -1,
    side: 'player' | 'enemy',
    boardSlot: number
  ) => {
    if (isPaused || resultSnapshot || inspectedCardPreview || introActive) return;
    closeHoverImmediately();

    const libCard = cardFromLibrary(card);
    const boardUnit =
      side === 'player' ? grid.playerBoard[boardSlot] : grid.enemyBoard[boardSlot];
    const unitTurns = boardUnit?.turnsSurvived ?? 0;
    const slots = boardUnit ? getUnitWheelSlots(boardUnit) : getCardWheelSlots(libCard);
    const firstActive = findFirstActiveWheelSlot(slots, unitTurns);
    if (firstActive < 0) {
      setCombatLog(`${libCard.name} has no active wheel slots configured.`);
      return;
    }

    const fallbackIdx = firstActive;
    const savedIdx = fieldWheelIndexByKeyRef.current[cardKey];
    const currentIndex =
      savedIdx !== undefined && isWheelSlotUnlocked(slots[savedIdx], unitTurns)
        ? savedIdx
        : fallbackIdx;
    // Skip empty/disabled/locked slots completely and jump straight to the next unlocked effect icon.
    const nextIndex = stepNonEmptyWheelSlot(slots, currentIndex, dir, unitTurns);
    fieldWheelIndexByKeyRef.current[cardKey] = nextIndex;

    const chosenSlot = slots[nextIndex];
    const chosenEffect: WheelEffectId = chosenSlot?.effectId ?? 'strike';
    const chosenMode = wheelEffectToModeId(chosenEffect);
    const slotDurationMs = chosenSlot?.durationMs ?? 1500;

    soundEngine.playClick();
    setFieldWheel({ key: cardKey, cardId: libCard.id, index: nextIndex });
    setUnitWheelEffects((prev) => ({ ...prev, [cardKey]: chosenEffect }));
    setUnitWheelModes((prev) => ({ ...prev, [cardKey]: chosenMode }));

    if (wheelHideTimerRef.current !== null) {
      clearTimeout(wheelHideTimerRef.current);
      wheelHideTimerRef.current = null;
    }
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }

    pendingWheelTriggerRef.current = {
      cardKey,
      card: libCard,
      side,
      boardSlot,
      chosenEffect,
      slotDurationMs,
      chosenSlot,
    };

    if (side === 'player' && phase === 'player') {
      if (boardUnit && !boardUnit.hasAttacked && boardUnit.currentHealth > 0) {
        if (chosenEffect === 'strike') {
          if (chosenSlot?.enabled) {
            setSelectedAttackerSlot(boardSlot);
            setCombatLog(
              `⚔ STRIKE MODE: ${boardUnit.card.name} ready — click an Enemy card to strike!`
            );
          } else {
            setCombatLog(`${boardUnit.card.name} has Strike Mode disabled (Pacifist).`);
          }
        } else if (chosenEffect === 'drag') {
          const remaining = getUnitRemainingDrags(
            { ...boardUnit, card: libCard },
            boardSlot
          );
          setSelectedAttackerSlot(null);
          setCombatLog(
            remaining > 0
              ? `⇄ FIELD DRAG: ${boardUnit.card.name} (${remaining} drag${remaining === 1 ? '' : 's'} left) — drag to any Player Slot to move/swap!`
              : `⇄ FIELD DRAG: ${boardUnit.card.name} has no drags left this turn.`
          );
        } else if (chosenEffect === 'super-power') {
          const capSec = ((getUnitSuperPowerCapMs(boardUnit) ?? 2000) / 1000).toFixed(0);
          setSelectedAttackerSlot(null);
          setCombatLog(
            `🔥 SUPER POWER (${capSec}s Cap) selected on ${boardUnit.card.name} — HOLD Left-Click on card or wheel slot to unleash fiery rocks!`
          );
        } else {
          setSelectedAttackerSlot(null);
          setCombatLog(
            `✦ ${WHEEL_EFFECT_META[chosenEffect].modeTitle} selected on ${boardUnit.card.name} — CLICK the wheel slot or card to activate!`
          );
        }
      } else if (boardUnit?.hasAttacked) {
        setCombatLog(
          `${boardUnit.card.name} already acted this turn (selected ${WHEEL_EFFECT_META[chosenEffect].modeTitle}).`
        );
      }
    }

    // Keep visual wheel open long enough to aim/click effortlessly, then hide cleanly.
    const durationMs = Math.max(3200, settings.scrollWheelDurationMs ?? 2000);
    wheelHideTimerRef.current = window.setTimeout(() => {
      setFieldWheel(null);
      wheelHideTimerRef.current = null;
    }, durationMs);
  };

  const resetMatch = () => {
    cancelSuperPowerHold();
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current = [];
    if (wheelHideTimerRef.current !== null) {
      clearTimeout(wheelHideTimerRef.current);
      wheelHideTimerRef.current = null;
    }
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }
    pendingWheelTriggerRef.current = null;
    abilityTriggerTokenRef.current++;
    isAbilityTriggeringRef.current = false;
    animTokenRef.current++;
    arenaShakeTokenRef.current++;
    setArenaShake(false);
    setTransformingSlots({});
    setAttackingSlots({});
    setAttackSequenceSlots({});
    setAbilitySequenceSlots({});
    setAbilityVfxSlots({});
    setHitSlots({});
    setFieldWheel(null);
    fieldWheelIndexByKeyRef.current = {};
    Object.values(fieldEffectTimersRef.current).forEach((id) => clearTimeout(id));
    fieldEffectTimersRef.current = {};
    setActiveFieldEffectModes({});
    setActiveFieldWheelEffects({});
    setUnitWheelModes({});
    setUnitWheelEffects({});
    setSummoningKeys({});
    setHoverCardExplain(null);
    clearBannerNotice();
    closeHoverImmediately();
    const nextGrid = createInitialBattleGridState(
      allCards,
      chosenHeroIds,
      {
        leadHeroId: battleLeadHeroId,
        heroIds: battleHeroIds,
        cardIds: battleDeckCardIds,
        testMode: battleDeckTestMode,
        exactDeckOnly,
      },
      {
        leadHeroId: enemyBattleLeadHeroId,
        heroIds: enemyBattleHeroIds,
        cardIds: enemyBattleDeckCardIds,
        testMode: enemyBattleDeckTestMode,
        exactDeckOnly: enemyExactDeckOnly,
      },
      {
        heroNoAttack: Boolean(settings.heroConfig?.heroNoAttack),
        heroConfig: settings.heroConfig,
        emptyFieldIntro: usesEmptyFieldIntro,
        powerPerTurnGrowth: settings.powerPerTurnGrowth,
      }
    );
    gridRef.current = nextGrid;
    prevHandRef.current = nextGrid.playerHand;
    setGrid(nextGrid);
    setPhase('player');
    setResultSnapshot(null);
    setVictoryHighlights(null);
    setExitingToCampaign(false);
    campaignReportedRef.current = false;
    firedTurnEventIdsRef.current.clear();
    battleTelemetryRef.current = {
      dealtByCardId: {},
      takenByUnitUid: {},
      lastPlayerDamagingCard: null,
      killingCard: null,
      killingDamage: 0,
    };
    lastPlayerBoardUnitsRef.current = {};
    setInspectedCardPreview(null);
    setInspectGraveyard(null);
    setDrawFlights([]);
    setEnemyDrawFlights([]);
    setEnemySummonFlights([]);
    setLandedHandCards(new Set());
    setIntroActive(false);
    const hasStartDialogue = Boolean(
      campaignDialogueKit?.enabled &&
        campaignDialogueKit.trigger === 'battle-start' &&
        campaignDialogueKit.lines.length > 0
    );
    if (hasStartDialogue && campaignDialogueKit) {
      setActiveDialogue({
        trigger: 'battle-start',
        lines: campaignDialogueKit.lines,
        lineIndex: 0,
      });
      setIsPaused(true);
      if (usesEmptyFieldIntro) {
        applyDialogueLineSummon(campaignDialogueKit.lines[0], nextGrid);
      }
    } else {
      setActiveDialogue(null);
      setIsPaused(false);
    }
    if (!usesEmptyFieldIntro) {
      const pCmd = nextGrid.playerBoard.find((u) => u?.isCommander) ?? nextGrid.playerBoard[4];
      const eCmd = nextGrid.enemyBoard.find((u) => u?.isCommander) ?? nextGrid.enemyBoard[4];
      const pResetPlayback = pCmd ? resolveCardSummonPlayback(cardFromLibrary(pCmd.card)) : null;
      const eResetPlayback = eCmd ? resolveCardSummonPlayback(cardFromLibrary(eCmd.card)) : null;
      const resetHeroRevealMs = Math.max(
        summonGrowLifetimeMs,
        pResetPlayback && pResetPlayback.sequenceId !== 'none' ? pResetPlayback.durationMs + 80 : 0,
        eResetPlayback && eResetPlayback.sequenceId !== 'none' ? eResetPlayback.durationMs + 80 : 0
      );
      setHeroRevealActive(true);
      scheduleTimeout(() => setHeroRevealActive(false), resetHeroRevealMs);
    } else {
      setHeroRevealActive(false);
    }
    boardDragCleanupRef.current?.();
    boardDragCleanupRef.current = null;
    setBoardDrag(null);
    document.body.classList.remove('abyssal-card-grabbing');
    setSelectedHandIdx(null);
    setSpellCastShowcase(null);
    setDragSource(null);
    setSelectedAttackerSlot(null);
    // A fresh match re-deals the whole hand: do not slide it like a draw.
    suppressHandSlideRef.current = true;
    setCombatLog('Click a ready unit, then click an Enemy card to attack. Right-click to preview.');
  };

  const recordPlayerDamageTelemetry = (
    sourceCard: CardData,
    totalDamage: number,
    nextState?: BattleGridState
  ) => {
    if (totalDamage <= 0) return;
    const libCard = cardFromLibrary(sourceCard);
    const tel = battleTelemetryRef.current;
    const prevEntry = tel.dealtByCardId[libCard.id];
    tel.dealtByCardId[libCard.id] = {
      card: libCard,
      damage: (prevEntry?.damage ?? 0) + totalDamage,
    };
    tel.lastPlayerDamagingCard = libCard;
    if (nextState) {
      const endCheck = checkBattleGridVictory(nextState, combatOptionsRef.current);
      if (endCheck.finished && endCheck.victory && !tel.killingCard) {
        tel.killingCard = libCard;
        tel.killingDamage = totalDamage;
      }
    }
  };

  const handleSmoothExitToCampaign = () => {
    soundEngine.playClick();
    if (campaignStageLabel) {
      setExitingToCampaign(true);
      scheduleTimeout(() => {
        onExitToMenu();
      }, 480);
    } else {
      onExitToMenu();
    }
  };

  const finishIfEnded = (stateToCheck: BattleGridState): boolean => {
    const check = checkBattleGridVictory(stateToCheck, combatOptionsRef.current);
    if (!check.finished) return false;
    closeHoverImmediately();
    if (!campaignStageLabel) {
      if (check.victory) soundEngine.playVictory();
      else soundEngine.playDefeat();
    } else if (check.victory) {
      soundEngine.playVictory();
    } else {
      soundEngine.playDefeat();
    }

    const snap: BattleGridSnapshot = {
      turns: stateToCheck.turnNumber,
      totalDamageDealt: stateToCheck.totalDamageDealt,
      unitsSummoned: stateToCheck.unitsSummoned,
      enemiesDefeated: stateToCheck.enemiesDefeated,
      victory: check.victory,
    };

    const tel = battleTelemetryRef.current;
    const cmdUnit = stateToCheck.playerBoard.find((u) => u?.isCommander);
    const winnerHeroCard =
      (cmdUnit ? cardFromLibrary(cmdUnit.card) : null) ??
      allCards.find((c) => c.id === configuredPlayerHeroId) ??
      allCards[0] ??
      null;
    const topDealt =
      Object.values(tel.dealtByCardId).sort((a, b) => b.damage - a.damage)[0] ?? null;
    const topTaken =
      Object.values(tel.takenByUnitUid).sort((a, b) => b.damageTaken - a.damageTaken)[0] ?? null;
    const resolvedKillingCard =
      tel.killingCard ?? tel.lastPlayerDamagingCard ?? topDealt?.card ?? winnerHeroCard;

    setVictoryHighlights({
      winnerHeroCard,
      killingCard: resolvedKillingCard,
      killingDamage: tel.killingDamage > 0 ? tel.killingDamage : topDealt?.damage ?? 0,
      topDamageDealtCard: topDealt?.card ?? resolvedKillingCard,
      topDamageDealt: topDealt?.damage ?? stateToCheck.totalDamageDealt,
      mostDamagedCard: topTaken?.card ?? null,
      mostDamageTaken: topTaken?.damageTaken ?? 0,
    });

    if (!campaignReportedRef.current) {
      campaignReportedRef.current = true;
      onCampaignBattleComplete?.(snap);
    }

    const endLinesToPlay =
      campaignDialogueKit?.enabled
        ? campaignDialogueKit.trigger === 'battle-end' && campaignDialogueKit.lines.length > 0
          ? campaignDialogueKit.lines
          : campaignDialogueKit.endDialogueEnabled !== false &&
              campaignDialogueKit.endLines &&
              campaignDialogueKit.endLines.length > 0
            ? campaignDialogueKit.endLines
            : []
        : [];

    const hasEndDialogue = check.victory && endLinesToPlay.length > 0;
    if (hasEndDialogue) {
      setActiveDialogue({
        trigger: 'battle-end',
        lines: endLinesToPlay,
        lineIndex: 0,
        pendingVictorySnap: snap,
      });
      setIsPaused(true);
      return true;
    }
    setResultSnapshot(snap);
    return true;
  };

  const executeSummon = (handIndex: number, slotIndex: number) => {
    if (phase !== 'player' || isPaused || resultSnapshot) return;
    const rawCard = grid.playerHand[handIndex];
    if (!rawCard) return;
    const card = cardFromLibrary(rawCard);
    const syncedGrid =
      card === rawCard
        ? grid
        : {
            ...grid,
            playerHand: grid.playerHand.map((c, idx) => (idx === handIndex ? card : c)),
          };

    const uid = `p-u-${uidCounterRef.current++}`;
    const summonCost = getCardSummonPowerCost(card, Boolean(settings.allCardsCostOnePower));
    const res = summonCardToSlot(
      syncedGrid,
      'player',
      handIndex,
      slotIndex,
      uid,
      true,
      combatOptionsRef.current
    );
    if (!res.summoned) {
      if (syncedGrid.playerPower < summonCost) {
        setCombatLog(
          `Not enough Power to summon ${card.name} — needs ${summonCost} Power (you have ${syncedGrid.playerPower}/${syncedGrid.playerMaxPower}).`
        );
      }
      return;
    }

    soundEngine.playCardSlam();
    closeHoverImmediately();
    setHoveredHandIdx(null); // Clear hover so remaining cards don't animate on fan rearrange
    setGrid(res.nextState);
    setSelectedHandIdx(null);
    setDragSource(null);
    const summonedUnit = res.nextState.playerBoard[slotIndex];
    const pSummonPlayback = resolveCardSummonPlayback(card);
    const pSummonLifetimeMs =
      pSummonPlayback.sequenceId !== 'none'
        ? Math.max(summonGrowLifetimeMs, pSummonPlayback.durationMs + 80)
        : summonGrowLifetimeMs;
    if (summonedUnit) {
      setSummoningKeys((current) => ({ ...current, [summonedUnit.uid]: true }));
      scheduleTimeout(() => {
        setSummoningKeys((current) => {
          const next = { ...current };
          delete next[summonedUnit.uid];
          return next;
        });
      }, pSummonLifetimeMs);
    }

    scheduleTimeout(() => {
      res.events.forEach((ev) => playHitVfx(ev, card));
    }, 60);

    const intendedDraw = res.intendedDraw ?? 0;
    if (res.events.length > 0) {
      const totalBurst = res.events.reduce((acc, e) => acc + e.damage, 0);
      if (totalBurst > 0) {
        recordPlayerDamageTelemetry(card, totalBurst, res.nextState);
      }
      const anyKo = res.events.some((e) => e.ko);
      const totalHeal = res.events.reduce((acc, e) => acc + (e.heal ?? 0), 0);
      setCombatLog(
        totalBurst > 0
          ? `${card.name} summoned to Slot ${slotIndex + 1} · On-Summon dealt ${totalBurst} damage!`
          : `${card.name} summoned to Slot ${slotIndex + 1} · Blessed adjacent allies!`
      );
      if (intendedDraw > 0 && totalBurst > 0) {
        showBannerNotice(
          `SUMMON · DRAW: ${intendedDraw} ${intendedDraw === 1 ? 'CARD' : 'CARDS'} · DAMAGE: ${totalBurst}${anyKo ? ' (KO!)' : ''}`,
          'damage'
        );
      } else if (intendedDraw > 0 && totalHeal > 0) {
        showBannerNotice(
          `SUMMON · DRAW: ${intendedDraw} ${intendedDraw === 1 ? 'CARD' : 'CARDS'} · HEAL: +${totalHeal} HP`,
          'heal'
        );
      } else if (totalBurst > 0) {
        showBannerNotice(
          `SUMMON BLAST · DAMAGE: ${totalBurst}${anyKo ? ' (KO!)' : ''}`,
          'damage'
        );
      } else if (totalHeal > 0) {
        showBannerNotice(`SUMMON BLESSING · HEAL: +${totalHeal} HP`, 'heal');
      }
    } else {
      setCombatLog(`${card.name} deployed to Slot ${slotIndex + 1}.`);
      if (intendedDraw > 0) {
        showBannerNotice(
          `SUMMON · DRAW: ${intendedDraw} ${intendedDraw === 1 ? 'CARD' : 'CARDS'}`,
          'draw'
        );
      }
    }

    if (intendedDraw > 0) {
      setCombatLog(
        (prev) => `${prev} · Drawing ${intendedDraw} card${intendedDraw === 1 ? '' : 's'}...`
      );
      const multi = intendedDraw > 1 ? Math.max(1, settings.drawMultipleSpeed * intendedDraw) : 1;
      drawMultiSpeedRef.current = multi;
      let rem = intendedDraw;
      const gap = Math.max(80, Math.round((settings.cardDrawSpeedMs + 150) / multi));
      const drawOne = () => {
        setGrid((current) => drawCardForSide(current, 'player'));
        rem--;
        if (rem > 0) {
          scheduleTimeout(drawOne, gap);
        } else {
          scheduleTimeout(() => {
            drawMultiSpeedRef.current = 1;
          }, gap);
        }
      };
      scheduleTimeout(drawOne, 220);
    }

    scheduleTimeout(() => {
      finishIfEnded(gridRef.current);
    }, 360);
  };

  const executeSpellCast = (
    handIndex: number,
    targetSide?: 'player' | 'enemy',
    targetSlot?: number
  ) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    const currentGrid = gridRef.current;
    const rawCard = currentGrid.playerHand[handIndex];
    if (!rawCard) return;
    const card = cardFromLibrary(rawCard);
    if (card.cardType !== 'spell') return;

    const syncedGrid: BattleGridState =
      card === rawCard
        ? currentGrid
        : {
            ...currentGrid,
            playerHand: currentGrid.playerHand.map((c, idx) => (idx === handIndex ? card : c)),
          };

    const summonCost = getCardSummonPowerCost(card, Boolean(settings.allCardsCostOnePower));
    const preCastTargetSide: 'player' | 'enemy' =
      targetSide ?? (card.spellTarget === 'ally-unit' ? 'player' : 'enemy');
    const preCastTargetUnit =
      targetSlot !== undefined && targetSlot >= 0
        ? preCastTargetSide === 'player'
          ? syncedGrid.playerBoard[targetSlot]
          : syncedGrid.enemyBoard[targetSlot]
        : null;
    const res = castSpellCard(
      syncedGrid,
      'player',
      handIndex,
      targetSide,
      targetSlot,
      combatOptionsRef.current,
      activeTargetImpacts,
      true
    );

    if (!res.cast) {
      if (res.reason === 'INSUFFICIENT_POWER') {
        setCombatLog(
          `Not enough Power to cast ${card.name} — costs ${summonCost} Power (you have ${syncedGrid.playerPower}/${syncedGrid.playerMaxPower}).`
        );
      } else if (res.reason === 'TARGET_TOO_HIGH_POWER') {
        const threshold = Math.max(0, Math.round(card.spellEffect?.thresholdPower ?? 10));
        showBannerNotice(`TARGET MUST BE POWER ${threshold} OR LESS!`, 'damage');
        setCombatLog(
          `${card.name} requires a target with Power ${threshold} or less!`
        );
      } else if (res.reason === 'TARGET_TOO_HIGH_HP') {
        const threshold = card.spellEffect?.thresholdHp ?? 200;
        showBannerNotice(`TARGET MUST BE BELOW ${threshold} HP!`, 'damage');
        setCombatLog(
          `${card.name} requires a target below ${threshold} Health!`
        );
      } else if (res.reason === 'INVALID_TARGET') {
        const wantEnemy = (card.spellTarget ?? 'none') === 'enemy-unit';
        setCombatLog(
          `Click a valid ${wantEnemy ? 'Enemy' : 'Allied'} unit on the board to cast ${card.name}.`
        );
      }
      return;
    }

    soundEngine.playCardOverlay();
    closeHoverImmediately();
    setHoveredHandIdx(null);
    setSelectedHandIdx(null);
    setSelectedAttackerSlot(null);
    setDragSource(null);
    setGrid(res.nextState);

    const abilityPlayback = resolveCardAbilityPlayback(card);
    if (
      abilityPlayback.sequenceId === SOUL_REAPING_HANDS_ID &&
      preCastTargetUnit &&
      targetSlot !== undefined &&
      targetSlot >= 0
    ) {
      const reapKey = slotAnimKey(preCastTargetSide, targetSlot);
      const reapToken = ++animTokenRef.current;
      setSpellReapTargets((cur) => ({
        ...cur,
        [reapKey]: {
          unit: preCastTargetUnit,
          token: reapToken,
          speed: abilityPlayback.speed,
          smoothness: abilityPlayback.smoothness,
          stripUrl: abilityPlayback.stripUrl,
          gifUrl: abilityPlayback.gifUrl,
        },
      }));
      scheduleTimeout(() => {
        setSpellReapTargets((cur) => {
          if (cur[reapKey]?.token !== reapToken) return cur;
          const next = { ...cur };
          delete next[reapKey];
          return next;
        });
      }, Math.max(1350, abilityPlayback.durationMs + 120));
    }

    const castShowcaseMs = Math.max(
      1050,
      abilityPlayback.sequenceId !== 'none' ? abilityPlayback.durationMs + 140 : 1050
    );
    const showcaseToken = ++spellCastShowcaseTokenRef.current;
    setSpellCastShowcase({ card, token: showcaseToken });
    scheduleTimeout(() => {
      if (spellCastShowcaseTokenRef.current === showcaseToken) {
        setSpellCastShowcase(null);
      }
    }, castShowcaseMs);

    const beam = getElementBeamColors(card.element);
    const spellModeOverride: EffectModeId | undefined =
      card.spellImpactEffect === 'burn'
        ? 'strike'
        : card.spellImpactEffect === 'curse' || card.spellImpactEffect === 'poison' || card.spellImpactEffect === 'drain'
          ? 'curse'
          : card.spellImpactEffect === 'heal'
            ? 'heal'
            : card.spellImpactEffect === 'shield'
              ? 'shield'
              : card.spellImpactEffect === 'overcharge'
                ? 'lightning'
                : card.spellImpactEffect === 'strike'
                  ? 'strike'
                  : undefined;
    if (res.events.length > 0) {
      scheduleTimeout(() => {
        res.events.forEach((ev) => {
          playHitVfx(ev, card, spellModeOverride);
          const pos = getSlotCenter(
            ev.mode === 'heal' || ev.mode === 'shield' ? ev.side : ev.side === 'player' ? 'enemy' : 'player',
            ev.toSlot
          );
          vfxRef.current?.spawnShockwave(pos.x, pos.y, ev.color || beam.color);
        });
      }, 80);
    } else if (typeof window !== 'undefined') {
      vfxRef.current?.spawnShockwave(window.innerWidth * 0.5, window.innerHeight * 0.44, beam.color);
    }

    const totalBurst = res.events.reduce((acc, e) => acc + e.damage, 0);
    if (totalBurst > 0) {
      recordPlayerDamageTelemetry(card, totalBurst, res.nextState);
    }
    const totalHeal = res.events.reduce((acc, e) => acc + (e.heal ?? 0), 0);
    const anyKo = res.events.some((e) => e.ko);
    const intendedDraw = res.intendedDraw ?? 0;

    if (anyKo) {
      showBannerNotice(
        `SPELL: ${card.name}${res.bonusPowerAdded > 0 ? ` · +${res.bonusPowerAdded} PWR` : ''}`,
        'damage'
      );
      setCombatLog(
        `✦ ${card.name} slain target!${res.bonusPowerAdded > 0 ? ` Added +${res.bonusPowerAdded} Power.` : ''}`
      );
    } else if (totalBurst > 0) {
      showBannerNotice(
        `SPELL: ${card.name} · ${totalBurst} DMG`,
        'damage'
      );
      setCombatLog(`✦ ${card.name} dealt ${totalBurst} spell damage!`);
    } else if (totalHeal > 0) {
      const isShield = card.spellEffect?.kind === 'shield';
      showBannerNotice(
        `SPELL: ${card.name} · +${totalHeal} ${isShield ? 'SHIELD' : 'HP'}`,
        isShield ? 'shield' : 'heal'
      );
      setCombatLog(`✦ ${card.name} granted +${totalHeal} ${isShield ? 'Shield' : 'Health'}!`);
    } else if (intendedDraw > 0) {
      showBannerNotice(
        `SPELL: ${card.name} · DRAW ${intendedDraw}${res.bonusPowerAdded > 0 ? ` · +${res.bonusPowerAdded} PWR` : ''}`,
        'draw'
      );
      setCombatLog(
        `✦ ${card.name} drawing ${intendedDraw} card${intendedDraw === 1 ? '' : 's'}${res.bonusPowerAdded > 0 ? ` and +${res.bonusPowerAdded} Power` : ''}!`
      );
    } else {
      showBannerNotice(`SPELL CAST: ${card.name}`, 'buff');
      setCombatLog(`✦ Cast spell ${card.name}!`);
    }

    if (intendedDraw > 0) {
      const multi = intendedDraw > 1 ? Math.max(1, settings.drawMultipleSpeed * intendedDraw) : 1;
      drawMultiSpeedRef.current = multi;
      let rem = intendedDraw;
      const gap = Math.max(80, Math.round((settings.cardDrawSpeedMs + 150) / multi));
      const drawOne = () => {
        setGrid((current) => drawCardForSide(current, 'player'));
        rem--;
        if (rem > 0) {
          scheduleTimeout(drawOne, gap);
        } else {
          scheduleTimeout(() => {
            drawMultiSpeedRef.current = 1;
          }, gap);
        }
      };
      scheduleTimeout(drawOne, 220);
    }

    scheduleTimeout(() => {
      finishIfEnded(gridRef.current);
    }, 380);
  };

  const handleMoveOrSwapSlot = (fromSlot: number, toSlot: number) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    const currentGrid = gridRef.current;
    const rawMoving = currentGrid.playerBoard[fromSlot];
    if (!rawMoving) return;
    const syncedMoving = { ...rawMoving, card: cardFromLibrary(rawMoving.card) };
    const syncedGrid: BattleGridState = {
      ...currentGrid,
      playerBoard: currentGrid.playerBoard.map((u, idx) =>
        idx === fromSlot ? syncedMoving : u
      ),
    };
    const targetUnit = syncedGrid.playerBoard[toSlot];
    const res = moveOrSwapBoardUnit(syncedGrid, 'player', fromSlot, toSlot, {
      enforceDragAbility: true,
    });
    if (!res.moved) return;

    soundEngine.playCardSlam();
    closeHoverImmediately();
    setGrid(res.nextState);
    setSelectedAttackerSlot(null);
    setSelectedHandIdx(null);
    setDragSource(null);

    const movedUnitAfter = res.nextState.playerBoard[toSlot];
    const remaining = getUnitRemainingDrags(movedUnitAfter, toSlot);
    const dragNote = ` (${remaining} drag${remaining === 1 ? '' : 's'} left this turn)`;

    if (res.action === 'swap' && targetUnit) {
      setCombatLog(
        `Swapped ${syncedMoving.card.name} (Slot ${toSlot + 1}) with ${targetUnit.card.name} (Slot ${fromSlot + 1})${dragNote}.`
      );
    } else {
      setCombatLog(`Repositioned ${syncedMoving.card.name} to Slot ${toSlot + 1}${dragNote}.`);
    }
  };

  const parseDragPayload = (
    e: React.DragEvent<HTMLElement>
  ): { type: 'hand'; index: number } | null => {
    const jsonRaw = e.dataTransfer.getData('application/x-abyssal-drag');
    if (jsonRaw) {
      try {
        const parsed = JSON.parse(jsonRaw) as { type?: string; index?: number };
        if (parsed.type === 'hand' && typeof parsed.index === 'number') {
          return { type: 'hand', index: parsed.index };
        }
      } catch {
        // Fallback below
      }
    }
    const plain = e.dataTransfer.getData('text/plain');
    if (plain !== '' && !plain.startsWith('board:')) {
      const idx = Number(plain);
      if (!Number.isNaN(idx)) return { type: 'hand', index: idx };
    }
    return dragSource?.type === 'hand' ? dragSource : null;
  };

  const handleHandCardClick = (handIndex: number) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    closeHoverImmediately();
    setSelectedAttackerSlot(null);
    const rawCard = gridRef.current.playerHand[handIndex];
    const card = rawCard ? cardFromLibrary(rawCard) : null;
    if (card) {
      const cost = getCardSummonPowerCost(card, Boolean(settings.allCardsCostOnePower));
      if (cost > gridRef.current.playerPower) {
        setSelectedHandIdx(null);
        setCombatLog(
          `Not enough Power for ${card.name} — costs ${cost} Power (you have ${gridRef.current.playerPower}/${gridRef.current.playerMaxPower}).`
        );
        return;
      }
      if (card.cardType === 'spell') {
        const targetRule = card.spellTarget ?? 'none';
        const requiresBoardTarget =
          targetRule === 'enemy-unit' || targetRule === 'ally-unit' || targetRule === 'any-unit';

        if (selectedHandIdxRef.current === handIndex) {
          if (!requiresBoardTarget) {
            executeSpellCast(handIndex);
            return;
          }
          setSelectedHandIdx(null);
          setCombatLog(`Cancelled ${card.name} target selection.`);
          return;
        }

        soundEngine.playClick();
        setSelectedHandIdx(handIndex);
        if (targetRule === 'enemy-unit') {
          setCombatLog(
            `✦ SPELL READY: Click a glowing Enemy unit to cast ${card.name} (${cost} Power)!`
          );
        } else if (targetRule === 'ally-unit') {
          setCombatLog(
            `✦ SPELL READY: Click a glowing Allied unit to cast ${card.name} (${cost} Power)!`
          );
        } else if (targetRule === 'any-unit') {
          setCombatLog(
            `✦ SPELL READY: Click any glowing unit on the board to cast ${card.name} (${cost} Power)!`
          );
        } else {
          setCombatLog(
            `✦ SPELL ARMED: Click ${card.name} again (or drag onto arena) to cast (${cost} Power)!`
          );
        }
        return;
      }
      setSelectedHandIdx((prev) => (prev === handIndex ? null : handIndex));
      setCombatLog(
        `Click any glowing Slot (1–9) to summon ${card.name} (${cost} Power) or double-click card.`
      );
    }
  };

  const handleHandCardDoubleClick = (handIndex: number) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    const currentGrid = gridRef.current;
    const rawCard = currentGrid.playerHand[handIndex];
    if (rawCard) {
      const card = cardFromLibrary(rawCard);
      const cost = getCardSummonPowerCost(card, Boolean(settings.allCardsCostOnePower));
      if (cost > currentGrid.playerPower) {
        setCombatLog(
          `Not enough Power for ${card.name} — costs ${cost} Power (you have ${currentGrid.playerPower}/${currentGrid.playerMaxPower}).`
        );
        return;
      }
      if (card.cardType === 'spell') {
        const targetRule = card.spellTarget ?? 'none';
        if (targetRule === 'enemy-unit' || targetRule === 'ally-unit') {
          setSelectedHandIdx(handIndex);
          setCombatLog(
            `✦ SPELL READY: Click a glowing ${targetRule === 'enemy-unit' ? 'Enemy' : 'Allied'} unit to cast ${card.name}!`
          );
          return;
        }
        executeSpellCast(handIndex);
        return;
      }
    }
    const openSlot = QUICK_SUMMON_PRIORITY.find((idx) => currentGrid.playerBoard[idx] === null);
    if (openSlot === undefined) {
      setCombatLog('All 9 Player Slots are occupied!');
      return;
    }
    executeSummon(handIndex, openSlot);
  };

  const handleSummonToSlot = (slotIndex: number) => {
    if (selectedHandIdx === null) return;
    const card = gridRef.current.playerHand[selectedHandIdx];
    if (card?.cardType === 'spell') return;
    executeSummon(selectedHandIdx, slotIndex);
  };

  const handleDropOnPlayerSlot = (slotIndex: number, e: React.DragEvent<HTMLElement>) => {
    const payload = parseDragPayload(e);
    setDragSource(null);
    if (!payload) return;
    if (payload.type === 'hand') {
      const card = gridRef.current.playerHand[payload.index];
      if (card?.cardType === 'spell') {
        const targetRule = card.spellTarget ?? 'none';
        if (targetRule === 'ally-unit') {
          executeSpellCast(payload.index, 'player', slotIndex);
        } else if (targetRule === 'none' || targetRule === 'all-enemies' || targetRule === 'all-allies') {
          executeSpellCast(payload.index);
        }
        return;
      }
      executeSummon(payload.index, slotIndex);
    }
  };

  const executeBoardAttack = (attackerSlot: number, targetSlot: number) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }
    pendingWheelTriggerRef.current = null;
    const currentGrid = gridRef.current;
    const attacker = currentGrid.playerBoard[attackerSlot];
    if (!attacker) return;
    if (isTargetBlockedByMonsters(currentGrid.enemyBoard, currentGrid.enemyBoard[targetSlot])) {
      setCombatLog(
        'Cannot attack the opposing Hero yet — destroy all monsters on the opponent’s field first!'
      );
      return;
    }
    const libCard = cardFromLibrary(attacker.card);
    const activeWheelEffect = getUnitActiveWheelEffect(attacker.uid, attacker.card, attacker);
    const slots = getUnitWheelSlots(attacker);
    const strikeSlot = slots.find((s) => s.effectId === 'strike') ?? slots[0];
    if (activeWheelEffect === 'strike' && !strikeSlot?.enabled) {
      setCombatLog(
        `${attacker.card.name} has Strike Mode disabled (Pacifist) — scroll to an active Effect Slot to trigger.`
      );
      return;
    }
    const activeMode = getUnitActiveMode(attacker.uid, attacker.card, attacker);
    const legacyUnarmed =
      attacker.isCommander &&
      !(settings.heroConfig?.heroOverridesEnabled ?? true) &&
      Boolean(settings.heroConfig?.heroNoAttack);
    const effectiveAttackerAtk =
      attacker.isCommander && (attacker.canAttack === false || legacyUnarmed)
        ? 0
        : attacker.attack;
    if (
      effectiveAttackerAtk <= 0 &&
      activeMode === 'strike' &&
      (!activeWheelEffect || activeWheelEffect === 'strike')
    ) {
      setCombatLog(
        `${attacker.card.name} cannot Attack as Hero — scroll to a utility ability or enable Attack in Libraries → Heroes.`
      );
      return;
    }
    const gridForAttack =
      effectiveAttackerAtk !== attacker.attack
        ? {
            ...currentGrid,
            playerBoard: currentGrid.playerBoard.map((u, i) =>
              i === attackerSlot && u ? { ...u, attack: effectiveAttackerAtk } : u
            ),
          }
        : currentGrid;
    const res = resolveBoardUnitAttack(
      gridForAttack,
      'player',
      attackerSlot,
      targetSlot,
      activeMode,
      activeTargetImpacts,
      activeWheelEffect ?? undefined,
      combatOptionsRef.current
    );
    if (!res.event) return;

    // Trigger the configured Effect Trigger visual art for this unit's active mode on attack!
    if (activeWheelEffect) {
      const matchedSlot = slots.find((s) => s.effectId === activeWheelEffect);
      activateFieldWheelEffect(
        attacker.uid,
        libCard,
        activeWheelEffect,
        matchedSlot?.durationMs ?? 1500
      );
    } else {
      activateFieldEffect(attacker.uid, libCard, activeMode);
    }

    setGrid(res.nextState);
    setSelectedAttackerSlot(null);
    setDragSource(null);
    if (res.event.damage > 0) {
      recordPlayerDamageTelemetry(libCard, res.event.damage, res.nextState);
    }
    playHitVfx(res.event, libCard, activeMode, activeWheelEffect ?? undefined);
    const attackBanner = formatCombatAttackBanner({
      damage: res.event.damage,
      mode: activeMode,
      selfHeal: res.event.selfHeal,
      shieldAmount: res.event.shieldAmount,
      ko: res.event.ko,
    });
    showBannerNotice(attackBanner.text, attackBanner.tone);
    const extraNote = res.event.selfHeal
      ? ` · Healed +${res.event.selfHeal} HP!`
      : res.event.shieldAmount
      ? ` · Ward +${res.event.shieldAmount}`
      : '';
    setCombatLog(
      `${res.event.label} dealt ${res.event.damage} damage${res.event.ko ? ' (KO!)' : ''}${extraNote}`
    );

    scheduleTimeout(() => {
      finishIfEnded(res.nextState);
    }, 420);
  };

  const executeBoardSupportCast = (casterSlot: number, targetSlot: number, mode: 'heal' | 'shield') => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    const currentGrid = gridRef.current;
    const caster = currentGrid.playerBoard[casterSlot];
    if (!caster) return;
    const libCard = cardFromLibrary(caster.card);
    const res = resolveBoardUnitSupportAction(
      currentGrid,
      'player',
      casterSlot,
      targetSlot,
      mode,
      activeTargetImpacts
    );
    if (!res.event) return;

    activateFieldEffect(caster.uid, libCard, mode);
    setGrid(res.nextState);
    setSelectedAttackerSlot(null);
    setDragSource(null);
    playHitVfx(res.event, libCard, mode);
    if (mode === 'shield') {
      showBannerNotice(
        `SHIELD: +${res.event.shieldAmount ?? res.event.heal ?? 0}`,
        'shield'
      );
    } else {
      showBannerNotice(`HEAL: +${res.event.heal ?? 0} HP`, 'heal');
    }
    const targetUnit = currentGrid.playerBoard[targetSlot];
    setCombatLog(
      mode === 'shield'
        ? `${caster.card.name} cast Shield Ward on ${targetUnit?.card.name ?? 'ally'} (+${res.event.heal ?? 0} HP)!`
        : `${caster.card.name} healed ${targetUnit?.card.name ?? 'ally'} for +${res.event.heal ?? 0} HP!`
    );
  };

  const handlePlayerBoardCardClick = (slotIndex: number) => {
    if (suppressBoardClickRef.current) return;
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    closeHoverImmediately();
    const currentGrid = gridRef.current;
    const currentAttackerSlot = selectedAttackerSlotRef.current;
    const unit = currentGrid.playerBoard[slotIndex];
    if (!unit) return;

    const pendingHandIdx = selectedHandIdxRef.current;
    if (pendingHandIdx !== null) {
      const rawPendingSpell = currentGrid.playerHand[pendingHandIdx];
      const pendingSpell = rawPendingSpell ? cardFromLibrary(rawPendingSpell) : null;
      if (pendingSpell?.cardType === 'spell') {
        const pRule = pendingSpell.spellTarget ?? 'none';
        if (pRule === 'ally-unit' || pRule === 'any-unit') {
          executeSpellCast(pendingHandIdx, 'player', slotIndex);
          return;
        }
        if (pRule === 'enemy-unit') {
          setCombatLog(`${pendingSpell.name} targets an ENEMY unit!`);
          return;
        }
      }
    }
    setSelectedHandIdx(null);

    if (currentAttackerSlot !== null && currentAttackerSlot !== slotIndex) {
      const selectedCaster = currentGrid.playerBoard[currentAttackerSlot];
      if (selectedCaster && !selectedCaster.hasAttacked) {
        const activeMode = getUnitActiveMode(selectedCaster.uid, selectedCaster.card);
        if (activeMode === 'heal' || activeMode === 'shield') {
          executeBoardSupportCast(currentAttackerSlot, slotIndex, activeMode);
          return;
        }
      }
    }

    if (unit.hasAttacked) {
      const remDrags = getUnitRemainingDrags(
        { ...unit, card: cardFromLibrary(unit.card) },
        slotIndex
      );
      setCombatLog(
        remDrags > 0
          ? `${unit.card.name} already attacked — drag it to reposition (${remDrags} drag${remDrags === 1 ? '' : 's'} left).`
          : `${unit.card.name} already acted this turn.`
      );
      return;
    }

    // Scroll -> Click Wheel Activation: if a non-strike/non-drag wheel slot is selected (e.g. Slot 2 Draw 1 Card),
    // clicking the card or wheel slot activates it immediately with Extract Y!
    const pendingForUnit =
      pendingWheelTriggerRef.current?.cardKey === unit.uid ? pendingWheelTriggerRef.current : null;
    const selectedWheelEffect =
      pendingForUnit?.chosenEffect ??
      (fieldWheel?.key === unit.uid
        ? getUnitWheelSlots(unit)[fieldWheel.index]?.effectId ?? null
        : unitWheelEffects[unit.uid] ?? null);

    if (selectedWheelEffect && selectedWheelEffect !== 'strike' && selectedWheelEffect !== 'drag') {
      const matchedSlot = getUnitWheelSlots(unit).find(
        (s) => s.enabled && s.effectId === selectedWheelEffect
      );
      if (matchedSlot && !isWheelSlotUnlocked(matchedSlot, unit.turnsSurvived ?? 0)) {
        const req = getSlotRequiredTurns(matchedSlot);
        showBannerNotice(
          `LOCKED · SURVIVE ${req} ${req === 1 ? 'TURN' : 'TURNS'} (${unit.turnsSurvived ?? 0}/${req})`,
          'buff'
        );
        setCombatLog(
          `${unit.card.name} Transformation unlocks at Turn ${req + 1} (${unit.turnsSurvived ?? 0}/${req} turns survived).`
        );
        return;
      }
      if (wheelHideTimerRef.current !== null) {
        clearTimeout(wheelHideTimerRef.current);
        wheelHideTimerRef.current = null;
      }
      pendingWheelTriggerRef.current = null;
      setFieldWheel(null);
      soundEngine.playClick();
      executeWheelSlotTrigger(
        slotIndex,
        selectedWheelEffect,
        pendingForUnit?.slotDurationMs ?? matchedSlot?.durationMs ?? 1500,
        resolveSlotValue(pendingForUnit?.chosenSlot ?? matchedSlot, selectedWheelEffect)
      );
      return;
    }

    const activeMode = getUnitActiveMode(unit.uid, unit.card, unit);
    if (
      unit.isCommander &&
      (unit.canAttack === false || unit.attack <= 0) &&
      activeMode === 'strike'
    ) {
      soundEngine.playClick();
      setSelectedAttackerSlot(null);
      setCombatLog(
        `${unit.card.name} has Attack disabled as Hero — scroll to a utility ability or toggle Can Attack in Libraries → Heroes.`
      );
      return;
    }

    soundEngine.playClick();
    setSelectedAttackerSlot((prev) => (prev === slotIndex ? null : slotIndex));
    setCombatLog(
      activeMode === 'heal' || activeMode === 'shield'
        ? `✦ READY (${activeMode.toUpperCase()}): ${unit.card.name} — click an Ally to ${activeMode}, or Enemy to strike!`
        : `⚔ READY (${activeMode.toUpperCase()}): ${unit.card.name} — now LEFT CLICK an Enemy card to trigger & strike!`
    );
  };

  const handleEnemyBoardCardClick = (targetSlot: number) => {
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    closeHoverImmediately();
    const currentGrid = gridRef.current;
    const enemyUnit = currentGrid.enemyBoard[targetSlot];
    if (!enemyUnit) return;

    const pendingHandIdx = selectedHandIdxRef.current;
    if (pendingHandIdx !== null) {
      const rawPendingSpell = currentGrid.playerHand[pendingHandIdx];
      const pendingSpell = rawPendingSpell ? cardFromLibrary(rawPendingSpell) : null;
      if (pendingSpell?.cardType === 'spell') {
        const pRule = pendingSpell.spellTarget ?? 'none';
        if (pRule === 'enemy-unit' || pRule === 'any-unit') {
          executeSpellCast(pendingHandIdx, 'enemy', targetSlot);
          return;
        }
        if (pRule === 'ally-unit') {
          setCombatLog(`${pendingSpell.name} targets an ALLIED unit!`);
          return;
        }
      }
    }

    const currentAttackerSlot = selectedAttackerSlotRef.current;
    if (currentAttackerSlot === null) {
      const pending = pendingWheelTriggerRef.current;
      if (pending && pending.side === 'player' && pending.chosenEffect === 'strike') {
        if (wheelHideTimerRef.current !== null) {
          clearTimeout(wheelHideTimerRef.current);
          wheelHideTimerRef.current = null;
        }
        setFieldWheel(null);
        pendingWheelTriggerRef.current = null;
        const wheelUnit = currentGrid.playerBoard[pending.boardSlot];
        const unitSlots = wheelUnit ? getUnitWheelSlots(wheelUnit) : getCardWheelSlots(pending.card);
        if (
          wheelUnit &&
          !wheelUnit.hasAttacked &&
          wheelUnit.currentHealth > 0 &&
          unitSlots[0]?.enabled
        ) {
          executeBoardAttack(pending.boardSlot, targetSlot);
          return;
        }
      }
      setCombatLog('Click a ready unit first, then click an enemy card to attack.');
      return;
    }

    const attacker = currentGrid.playerBoard[currentAttackerSlot];
    if (!attacker || attacker.hasAttacked || attacker.currentHealth <= 0) {
      setCombatLog('Unit has already acted.');
      setSelectedAttackerSlot(null);
      return;
    }

    executeBoardAttack(currentAttackerSlot, targetSlot);
  };

  const openRightClickPreview = (params: {
    key: string;
    card: CardData;
    currentHealth: number;
    maxHealth: number;
    attack: number;
    label: string;
    rect?: { left: number; top: number; width: number; height: number };
  }) => {
    closeHoverImmediately();
    soundEngine.playCardOverlay();
    const rect = params.rect ?? {
      left: window.innerWidth / 2 - 120,
      top: window.innerHeight / 2 - 170,
      width: 240,
      height: 340,
    };
    setInspectedCardPreview({ ...params, rect });
  };

  const beginHandDrag = (
    e: React.MouseEvent<HTMLDivElement>,
    index: number,
    card: CardData
  ) => {
    if (e.button !== 0) return;
    if (phase !== 'player' || isPaused || resultSnapshot) return;
    const resolvedCard = cardFromLibrary(card);
    const summonCost = getCardSummonPowerCost(resolvedCard, Boolean(settings.allCardsCostOnePower));
    if (summonCost > grid.playerPower) {
      setCombatLog(
        `Not enough Power to summon ${resolvedCard.name} — costs ${summonCost} Power (you have ${grid.playerPower}/${grid.playerMaxPower}).`
      );
      return;
    }

    handDragCleanupRef.current?.();
    closeHoverImmediately();
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;
    let lastX = startX;
    let lastY = startY;
    let lastTime = performance.now();

    const findSlot = (clientX: number, clientY: number): number | null => {
      const slotRects = playerSlotRefs.current
        .map((el, idx) => {
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return null;
          return {
            index: idx,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const magnetic = findMagneticOpenSlot(clientX, clientY, slotRects, grid.playerBoard, {
        padX: 20,
        padY: 26,
        maxSnapDistancePx: 140,
      });
      if (magnetic !== null) return magnetic;

      const under = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      const slotEl = under?.closest('[data-player-slot]') as HTMLElement | null;
      const raw = slotEl?.getAttribute('data-player-slot');
      if (raw === null || raw === undefined) return null;
      const slot = Number(raw);
      return Number.isFinite(slot) ? slot : null;
    };

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!started) {
        if (dx * dx + dy * dy < 25) return; // Fast 5px threshold for snappy summoning without breaking single clicks
        started = true;
        closeHoverImmediately();
        setHoveredHandIdx(null);
        setSelectedHandIdx(null);
        setSelectedAttackerSlot(null);
        setDragSource({ type: 'hand', index });
        document.body.classList.add('abyssal-card-grabbing');
        soundEngine.playClick();
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const vx = (ev.clientX - lastX) / dt;
      const vy = (ev.clientY - lastY) / dt;
      lastX = ev.clientX;
      lastY = ev.clientY;
      lastTime = now;

      const hoverSlot =
        resolvedCard.cardType === 'spell' ? null : findSlot(ev.clientX, ev.clientY);
      setHandDrag({
        index,
        card: resolvedCard,
        x: ev.clientX,
        y: ev.clientY,
        tiltX: Math.max(-14, Math.min(14, -vy * 7)),
        tiltY: Math.max(-18, Math.min(18, vx * 8)),
        hoverSlot: hoverSlot !== null && grid.playerBoard[hoverSlot] === null ? hoverSlot : null,
      });
    };

    const finish = (ev: MouseEvent) => {
      handDragCleanupRef.current?.();
      handDragCleanupRef.current = null;
      document.body.classList.remove('abyssal-card-grabbing');
      if (!started) return;

      suppressHandClickRef.current = true;
      window.setTimeout(() => {
        suppressHandClickRef.current = false;
      }, 120);
      // Swallow the synthetic click that follows a drop so it cannot also select a unit.
      const blockClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
        window.removeEventListener('click', blockClick, true);
      };
      window.addEventListener('click', blockClick, true);
      window.setTimeout(() => window.removeEventListener('click', blockClick, true), 250);

      if (resolvedCard.cardType === 'spell') {
        setHandDrag(null);
        setDragSource(null);
        const targetRule = resolvedCard.spellTarget ?? 'none';
        if (targetRule === 'enemy-unit' || targetRule === 'ally-unit' || targetRule === 'any-unit') {
          const under = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
          const attrEl = under?.closest('[data-board-target]') as HTMLElement | null;
          const attr = attrEl?.getAttribute('data-board-target') ?? '';
          const [dropSide, dropSlotStr] = attr.split(':');
          const dropSlot = Number(dropSlotStr);
          if (
            (dropSide === 'enemy' || dropSide === 'player') &&
            Number.isFinite(dropSlot)
          ) {
            executeSpellCast(index, dropSide, dropSlot);
          } else {
            setCombatLog(
              `Drop ${resolvedCard.name} onto a glowing ${targetRule === 'enemy-unit' ? 'Enemy' : targetRule === 'ally-unit' ? 'Allied' : 'Target'} unit to cast.`
            );
          }
          return;
        }
        const arenaRect = arenaViewportRef.current?.getBoundingClientRect();
        const droppedOnArena = arenaRect
          ? ev.clientY >= arenaRect.top - 40 && ev.clientY <= arenaRect.bottom + 30
          : ev.clientY < window.innerHeight * 0.72;
        if (droppedOnArena) {
          executeSpellCast(index);
        } else {
          setCombatLog(`Drag ${resolvedCard.name} onto the battlefield to cast.`);
        }
        return;
      }

      const slot = findSlot(ev.clientX, ev.clientY);
      setHandDrag(null);
      setDragSource(null);
      if (slot !== null && grid.playerBoard[slot] === null) {
        executeSummon(index, slot);
      } else if (slot !== null) {
        setCombatLog('Slot occupied.');
      } else {
        setCombatLog('Deploy card to battlefield.');
      }
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', finish);
    };
    handDragCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', finish);
  };

  const beginBoardDrag = (
    e: React.MouseEvent<HTMLDivElement>,
    slotIndex: number,
    unit: BattleBoardUnit
  ) => {
    if (e.button !== 0) return;
    if (phaseRef.current !== 'player' || isPausedRef.current || resultSnapshotRef.current) return;
    if (unit.isCommander) return;
    const syncedUnit: BattleBoardUnit = { ...unit, card: cardFromLibrary(unit.card) };
    if (getUnitRemainingDrags(syncedUnit, slotIndex) <= 0) return;

    boardDragCleanupRef.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;
    let lastX = startX;
    let lastY = startY;
    let lastTime = performance.now();

    const findPlayerDropSlot = (clientX: number, clientY: number): number | null => {
      const currentGrid = gridRef.current;
      let bestSlot: number | null = null;
      let bestDist = Infinity;
      const padX = 12;
      const padY = 16;
      for (let idx = 0; idx < playerSlotRefs.current.length; idx++) {
        if (idx === slotIndex) continue;
        if (currentGrid.playerBoard[idx]?.isCommander) continue;
        const el = playerSlotRefs.current[idx];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (
          clientX >= rect.left - padX &&
          clientX <= rect.right + padX &&
          clientY >= rect.top - padY &&
          clientY <= rect.bottom + padY
        ) {
          const cx = (rect.left + rect.right) * 0.5;
          const cy = (rect.top + rect.bottom) * 0.5;
          const d = Math.hypot(clientX - cx, clientY - cy);
          if (d < bestDist) {
            bestDist = d;
            bestSlot = idx;
          }
        }
      }
      return bestSlot;
    };

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!started) {
        if (dx * dx + dy * dy < 64) return; // 8px threshold so click-to-attack stays crisp
        started = true;
        closeHoverImmediately();
        setSelectedHandIdx(null);
        setSelectedAttackerSlot(null);
        setDragSource({ type: 'board', slot: slotIndex });
        document.body.classList.add('abyssal-card-grabbing');
        soundEngine.playClick();
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const vx = (ev.clientX - lastX) / dt;
      const vy = (ev.clientY - lastY) / dt;
      lastX = ev.clientX;
      lastY = ev.clientY;
      lastTime = now;

      const hoverSlot = findPlayerDropSlot(ev.clientX, ev.clientY);
      setBoardDrag({
        slot: slotIndex,
        unit: syncedUnit,
        x: ev.clientX,
        y: ev.clientY,
        tiltX: Math.max(-14, Math.min(14, -vy * 7)),
        tiltY: Math.max(-18, Math.min(18, vx * 8)),
        hoverSlot,
      });
    };

    const finish = (ev: MouseEvent) => {
      boardDragCleanupRef.current?.();
      boardDragCleanupRef.current = null;
      document.body.classList.remove('abyssal-card-grabbing');
      if (!started) return;

      suppressBoardClickRef.current = true;
      window.setTimeout(() => {
        suppressBoardClickRef.current = false;
      }, 140);
      const blockClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
        window.removeEventListener('click', blockClick, true);
      };
      window.addEventListener('click', blockClick, true);
      window.setTimeout(() => window.removeEventListener('click', blockClick, true), 260);

      const dropSlot = findPlayerDropSlot(ev.clientX, ev.clientY);
      setBoardDrag(null);
      setDragSource(null);
      if (dropSlot !== null) {
        handleMoveOrSwapSlot(slotIndex, dropSlot);
      } else {
        setCombatLog('Field drag cancelled.');
      }
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', finish);
    };
    boardDragCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', finish);
  };

  useEffect(() => {
    return () => {
      handDragCleanupRef.current?.();
      boardDragCleanupRef.current?.();
      document.body.classList.remove('abyssal-card-grabbing');
    };
  }, []);

  const playTargetImpactTickVfx = (events: TargetImpactTickEvent[]) => {
    if (events.length === 0) return;
    for (const ev of events) {
      if (ev.damage > 0) {
        const hitToken = ++animTokenRef.current;
        setHitSlots((prev) => setSlotAnimValue(prev, ev.side, ev.slot, hitToken));
        scheduleTimeout(() => {
          setHitSlots((prev) => clearSlotAnimIfMatch(prev, ev.side, ev.slot, hitToken));
        }, 280);
      }
    }
    const primary = events[0];
    const meta = targetImpactEffectMeta(primary.effectId);
    const totalDmg = events.reduce((sum, e) => sum + e.damage, 0);
    const totalHeal = events.reduce((sum, e) => sum + e.heal, 0);
    if (totalDmg > 0) {
      showBannerNotice(
        `${meta.badgeLabel} TICK · DAMAGE: ${totalDmg}${events.some((e) => e.ko) ? ' (KO!)' : ''}`,
        'damage'
      );
      setCombatLog(
        `${meta.badgeLabel} dealt ${totalDmg} damage to ${primary.unitName}${primary.ko ? ' (KO!)' : ''}!`
      );
    } else if (totalHeal > 0) {
      showBannerNotice(`${meta.badgeLabel} TICK · HEAL: +${totalHeal} HP`, 'heal');
      setCombatLog(`${meta.badgeLabel} restored +${totalHeal} HP to ${primary.unitName}!`);
    }
  };

  const runEnemyAttacks = (initialWorking: BattleGridState) => {
    let working = initialWorking;
    const aiDelay = (base: number) => {
      let specific = base;
      if (base === 520) specific = settings.aiSummonDelayMs;
      else if (base === 560) specific = settings.aiAttackDelayMs;
      else if (base === 420) specific = settings.aiTransitionDelayMs;
      return Math.max(100, Math.round(specific * (settings.aiControlSpeedMs / 520)));
    };
    const finishEnemyTurnToPlayer = (current: BattleGridState) => {
      const enemyEndTick = processBoardTargetImpactTicks(
        current,
        'enemy',
        'end-of-turn',
        combatOptionsRef.current
      );
      if (enemyEndTick.events.length > 0) {
        playTargetImpactTickVfx(enemyEndTick.events);
      }
      if (finishIfEnded(enemyEndTick.nextState)) return;

      const prevPlayerBoard = enemyEndTick.nextState.playerBoard;
      const nextTurnBase = beginNextPlayerTurn(
        enemyEndTick.nextState,
        settings.powerPerTurnGrowth
      );
      const playerStartTick = processBoardTargetImpactTicks(
        nextTurnBase,
        'player',
        'start-of-turn',
        combatOptionsRef.current
      );
      if (playerStartTick.events.length > 0) {
        playTargetImpactTickVfx(playerStartTick.events);
      }
      setGrid(playerStartTick.nextState);
      if (finishIfEnded(playerStartTick.nextState)) return;
      setPhase('player');

      const matchingTurnEvent =
        campaignDialogueKit?.enabled && campaignDialogueKit.turnEvents?.length
          ? campaignDialogueKit.turnEvents.find(
              (ev) =>
                ev.triggerTurn === playerStartTick.nextState.turnNumber &&
                (ev.phase ?? 'player-start') === 'player-start' &&
                ev.lines.length > 0 &&
                !firedTurnEventIdsRef.current.has(ev.id)
            )
          : undefined;

      if (matchingTurnEvent) {
        firedTurnEventIdsRef.current.add(matchingTurnEvent.id);
        setActiveDialogue({
          trigger: 'turn-event',
          lines: matchingTurnEvent.lines,
          lineIndex: 0,
        });
        setIsPaused(true);
        if (matchingTurnEvent.lines[0]?.summonOnShow) {
          applyDialogueLineSummon(matchingTurnEvent.lines[0], playerStartTick.nextState);
        }
      }

      const newlyUnlockedTransformUnit = playerStartTick.nextState.playerBoard.find(
        (u, idx) => {
          if (!u || u.currentHealth <= 0) return false;
          if (u.isCommander && u.allowTransform === false) return false;
          const prevUnit = prevPlayerBoard[idx];
          const slots = getUnitWheelSlots(u);
          const tSlot = slots.find((s) => isWheelSlotActive(s) && s.effectId === 'transform');
          if (!tSlot) return false;
          const req = getSlotRequiredTurns(tSlot);
          return (prevUnit?.turnsSurvived ?? 0) < req && (u.turnsSurvived ?? 0) >= req;
        }
      );

      if (newlyUnlockedTransformUnit) {
        showBannerNotice(
          `✦ ${newlyUnlockedTransformUnit.card.name} TRANSFORMATION READY — SCROLL TO SLOT 3 & CLICK!`,
          'buff',
          3600
        );
        setCombatLog(
          `Turn ${playerStartTick.nextState.turnNumber} — ✦ ${newlyUnlockedTransformUnit.card.name} survived! Scroll to Slot 3 & click to Transform!`
        );
      } else {
        setCombatLog(
          `Turn ${playerStartTick.nextState.turnNumber} — Summon up to 2 monsters or strike!`
        );
      }
    };

    const executeNextEnemyAttack = (current: BattleGridState, attacksDone: number) => {
      if (finishIfEnded(current)) return;

      const wheelDecision =
        attacksDone < 9
          ? pickEnemyWheelAbilityAction(current, allCards, combatOptionsRef.current)
          : null;
      if (wheelDecision) {
        const casterUnit = current.enemyBoard[wheelDecision.unitSlot];
        const libCard = casterUnit
          ? allCards.find((c) => c.id === casterUnit.card.id) ?? casterUnit.card
          : undefined;
        const wheelRes = resolveBoardWheelEffectTrigger(
          current,
          'enemy',
          wheelDecision.unitSlot,
          wheelDecision.effectId,
          false,
          undefined,
          activeTargetImpacts,
          combatOptionsRef.current,
          allCards,
          wheelDecision.holdDurationMs
        );
        if (wheelRes.triggered && casterUnit && libCard) {
          const updated = wheelRes.nextState;
          setGrid(updated);

          if (wheelRes.event?.transformedFromCard && wheelRes.event?.transformedToCard) {
            const fromCard = wheelRes.event.transformedFromCard;
            const toCard = wheelRes.event.transformedToCard;
            const slotPos = getSlotCenter('enemy', wheelDecision.unitSlot);
            soundEngine.playAbility('lightning', true);
            const transformToken = ++animTokenRef.current;
            setTransformingSlots((prev) =>
              setSlotAnimValue(prev, 'enemy', wheelDecision.unitSlot, transformToken)
            );
            scheduleTimeout(() => {
              setTransformingSlots((prev) =>
                clearSlotAnimIfMatch(prev, 'enemy', wheelDecision.unitSlot, transformToken)
              );
            }, 950);
            vfxRef.current?.spawnShockwave(slotPos.x, slotPos.y, '#d97706');
            showBannerNotice(`ENEMY TRANSFORM: ${fromCard.name} → ${toCard.name}`, 'buff', 2600);
            setCombatLog(
              `Enemy ${fromCard.name} evolved into ${toCard.name} (ATK ${toCard.attack} · HP ${toCard.health})!`
            );
          } else {
            const mode = wheelEffectToModeId(wheelDecision.effectId);
            if (wheelRes.event) {
              playHitVfx(wheelRes.event, libCard, mode, wheelDecision.effectId);
            }
            if (wheelRes.splashEvents && wheelRes.splashEvents.length > 0) {
              for (const splashEv of wheelRes.splashEvents) {
                playHitVfx(splashEv, libCard, mode, wheelDecision.effectId);
              }
            }
            const totalWheelDmg =
              (wheelRes.event?.damage ?? 0) +
              (wheelRes.splashEvents?.reduce((sum, ev) => sum + ev.damage, 0) ?? 0);
            const wheelHeal = wheelRes.event?.heal ?? 0;
            const wheelLabel = WHEEL_EFFECT_META[wheelDecision.effectId].label;
            if (totalWheelDmg > 0) {
              const anyKo =
                Boolean(wheelRes.event?.ko) ||
                Boolean(wheelRes.splashEvents?.some((ev) => ev.ko));
              showBannerNotice(
                `ENEMY ${wheelLabel} · DAMAGE: ${totalWheelDmg}${anyKo ? ' (KO!)' : ''}`,
                'damage'
              );
              setCombatLog(
                `Enemy ${casterUnit.card.name} unleashed ${wheelLabel} for ${totalWheelDmg} damage${anyKo ? ' (KO!)' : ''}!`
              );
            } else if (wheelHeal > 0) {
              showBannerNotice(`ENEMY ${wheelLabel} · HEAL: +${wheelHeal} HP`, 'heal');
              setCombatLog(
                `Enemy ${casterUnit.card.name} activated ${wheelLabel} (+${wheelHeal} HP)!`
              );
            }
          }

          scheduleTimeout(() => {
            if (finishIfEnded(updated)) return;
            executeNextEnemyAttack(updated, attacksDone + 1);
          }, aiDelay(560));
          return;
        }
      }

      const pair = attacksDone < 9 ? pickEnemyAttackPair(current, combatOptionsRef.current) : null;
      if (!pair) {
        scheduleTimeout(() => {
          if (finishIfEnded(current)) return;
          finishEnemyTurnToPlayer(current);
        }, aiDelay(420));
        return;
      }

      const atkUnit = current.enemyBoard[pair.attackerSlot];
      const atkRes = resolveBoardUnitAttack(
        current,
        'enemy',
        pair.attackerSlot,
        pair.targetSlot,
        undefined,
        activeTargetImpacts,
        undefined,
        combatOptionsRef.current
      );
      if (!atkRes.event || !atkUnit) {
        finishEnemyTurnToPlayer(current);
        return;
      }

      const updated = atkRes.nextState;
      setGrid(updated);
      playHitVfx(atkRes.event, atkUnit.card);
      const enemyAttackBanner = formatCombatAttackBanner({
        damage: atkRes.event.damage,
        mode: atkRes.event.mode,
        selfHeal: atkRes.event.selfHeal,
        shieldAmount: atkRes.event.shieldAmount,
        ko: atkRes.event.ko,
      });
      showBannerNotice(enemyAttackBanner.text, enemyAttackBanner.tone);
      setCombatLog(
        `${atkUnit.card.name} dealt ${atkRes.event.damage} damage${atkRes.event.ko ? ' (KO!)' : ''}!`
      );

      scheduleTimeout(() => {
        if (finishIfEnded(updated)) return;
        executeNextEnemyAttack(updated, attacksDone + 1);
      }, aiDelay(560));
    };

    scheduleTimeout(() => executeNextEnemyAttack(working, 0), aiDelay(520));
  };

  const handleEndTurn = () => {
    if (phase !== 'player' || isPaused || resultSnapshot) return;
    cancelSuperPowerHold();
    if (wheelTriggerTimerRef.current !== null) {
      clearTimeout(wheelTriggerTimerRef.current);
      wheelTriggerTimerRef.current = null;
    }
    if (wheelHideTimerRef.current !== null) {
      clearTimeout(wheelHideTimerRef.current);
      wheelHideTimerRef.current = null;
    }
    pendingWheelTriggerRef.current = null;
    abilityTriggerTokenRef.current++;
    isAbilityTriggeringRef.current = false;
    setFieldWheel(null);
    soundEngine.playClick();
    closeHoverImmediately();
    if (handSmallHoverTimerRef.current !== null) {
      clearTimeout(handSmallHoverTimerRef.current);
      handSmallHoverTimerRef.current = null;
    }
    boardDragCleanupRef.current?.();
    boardDragCleanupRef.current = null;
    setBoardDrag(null);
    document.body.classList.remove('abyssal-card-grabbing');
    setHoveredHandIdx(null); // Clear hover so draw animation doesn't trigger transition on fan rearrange
    setSelectedHandIdx(null);
    setDragSource(null);
    setSelectedAttackerSlot(null);

    const playerEndTick = processBoardTargetImpactTicks(
      grid,
      'player',
      'end-of-turn',
      combatOptionsRef.current
    );
    if (playerEndTick.events.length > 0) {
      playTargetImpactTickVfx(playerEndTick.events);
    }
    if (finishIfEnded(playerEndTick.nextState)) {
      setGrid(playerEndTick.nextState);
      return;
    }

    const enemyStartTick = processBoardTargetImpactTicks(
      playerEndTick.nextState,
      'enemy',
      'start-of-turn',
      combatOptionsRef.current
    );
    if (enemyStartTick.events.length > 0) {
      playTargetImpactTickVfx(enemyStartTick.events);
    }
    if (finishIfEnded(enemyStartTick.nextState)) {
      setGrid(enemyStartTick.nextState);
      return;
    }

    setPhase('enemy');
    setCombatLog('Enemy Turn — Dark forces advance...');

    const aiDelay = (base: number) => {
      let specific = base;
      if (base === 520) specific = settings.aiSummonDelayMs;
      else if (base === 560) specific = settings.aiAttackDelayMs;
      else if (base === 420) specific = settings.aiTransitionDelayMs;
      return Math.max(100, Math.round(specific * (settings.aiControlSpeedMs / 520)));
    };

    const workingBeforeDraw = enemyStartTick.nextState;
    const working = drawCardForSide(workingBeforeDraw, 'enemy');

    // Make the enemy's draw visible: update state now (deck/hand counts) and
    // launch a face-down card flight from the enemy deck to the enemy hand.
    const drawnEnemyCard =
      working.enemyHand.length > workingBeforeDraw.enemyHand.length ? working.enemyHand[0] : null;
    if (drawnEnemyCard) {
      setEnemyDrawFlights((prev) => [
        ...prev,
        { card: drawnEnemyCard, key: `enemy-draw-${++animTokenRef.current}`, speedMultiplier: 1 },
      ]);
    }
    setGrid(working);
    setCombatLog('Enemy drew a card.');

    let aiCardPlaysDone = 0;
    const MAX_AI_CARD_PLAYS_PER_TURN = 4;

    const executeNextEnemyHandPlay = (stateNow: BattleGridState) => {
      if (finishIfEnded(stateNow)) return;
      if (aiCardPlaysDone >= MAX_AI_CARD_PLAYS_PER_TURN) {
        scheduleTimeout(() => runEnemyAttacks(stateNow), aiDelay(420));
        return;
      }

      const decision = pickBestEnemyHandPlay(
        stateNow,
        Boolean(settings.allCardsCostOnePower),
        combatOptionsRef.current
      );
      if (!decision) {
        scheduleTimeout(() => runEnemyAttacks(stateNow), aiDelay(420));
        return;
      }

      aiCardPlaysDone++;

      if (decision.kind === 'summon') {
        setEnemySummonFlights((prev) => [
          ...prev,
          {
            card: decision.card,
            key: `enemy-summon-${++animTokenRef.current}`,
            slot: decision.slot,
          },
        ]);
        return;
      }

      // Enemy Spell Play
      const enemyPreTargetSide = decision.targetSide ?? 'player';
      const enemyPreTargetUnit =
        decision.targetSlot !== undefined && decision.targetSlot >= 0
          ? enemyPreTargetSide === 'player'
            ? stateNow.playerBoard[decision.targetSlot]
            : stateNow.enemyBoard[decision.targetSlot]
          : null;
      const spellRes = castSpellCard(
        stateNow,
        'enemy',
        decision.handIndex,
        decision.targetSide,
        decision.targetSlot,
        combatOptionsRef.current,
        activeTargetImpacts,
        true
      );
      if (!spellRes.cast) {
        scheduleTimeout(() => runEnemyAttacks(stateNow), aiDelay(420));
        return;
      }

      let afterSpell = spellRes.nextState;
      setGrid(afterSpell);
      const enemySpellPlayback = resolveCardAbilityPlayback(cardFromLibrary(decision.card));
      if (
        enemySpellPlayback.sequenceId === SOUL_REAPING_HANDS_ID &&
        enemyPreTargetUnit &&
        decision.targetSlot !== undefined &&
        decision.targetSlot >= 0
      ) {
        const reapKey = slotAnimKey(enemyPreTargetSide, decision.targetSlot);
        const reapToken = ++animTokenRef.current;
        setSpellReapTargets((cur) => ({
          ...cur,
          [reapKey]: {
            unit: enemyPreTargetUnit,
            token: reapToken,
            speed: enemySpellPlayback.speed,
            smoothness: enemySpellPlayback.smoothness,
            stripUrl: enemySpellPlayback.stripUrl,
            gifUrl: enemySpellPlayback.gifUrl,
          },
        }));
        scheduleTimeout(() => {
          setSpellReapTargets((cur) => {
            if (cur[reapKey]?.token !== reapToken) return cur;
            const next = { ...cur };
            delete next[reapKey];
            return next;
          });
        }, Math.max(1350, enemySpellPlayback.durationMs + 120));
      }
      soundEngine.playCardOverlay();
      const beam = getElementBeamColors(decision.card.element);
      if (spellRes.events.length > 0) {
        spellRes.events.forEach((ev) => {
          playHitVfx(ev, decision.card);
          const pos = getSlotCenter(
            ev.mode === 'heal' || ev.mode === 'shield' ? ev.side : ev.side === 'player' ? 'enemy' : 'player',
            ev.toSlot
          );
          vfxRef.current?.spawnShockwave(pos.x, pos.y, ev.color || beam.color);
        });
      }

      const anyKo = spellRes.events.some((e) => e.ko);
      const totalBurst = spellRes.events.reduce((acc, e) => acc + e.damage, 0);
      const totalHeal = spellRes.events.reduce((acc, e) => acc + (e.heal ?? 0), 0);
      if (totalBurst > 0) {
        showBannerNotice(
          `ENEMY SPELL: ${decision.card.name} · DMG ${totalBurst}${anyKo ? ' (KO!)' : ''}`,
          'damage'
        );
        setCombatLog(
          `Enemy cast ${decision.card.name} dealing ${totalBurst} damage${anyKo ? ' (KO!)' : ''}!`
        );
      } else if (totalHeal > 0) {
        showBannerNotice(`ENEMY SPELL: ${decision.card.name} · +${totalHeal} HP`, 'heal');
        setCombatLog(`Enemy cast ${decision.card.name} restoring +${totalHeal} HP!`);
      } else {
        showBannerNotice(`ENEMY SPELL: ${decision.card.name}`, 'draw');
        setCombatLog(`Enemy cast ${decision.card.name}!`);
      }

      const intended = spellRes.intendedDraw;
      if (intended > 0) {
        const multi = intended > 1 ? Math.max(1, settings.drawMultipleSpeed * intended) : 1;
        drawMultiSpeedRef.current = multi;
        let rem = intended;
        const gap = Math.max(80, Math.round((settings.cardDrawSpeedMs + 150) / multi));
        const finalDelay = Math.max(80, Math.round((settings.cardDrawSpeedMs + 100) / multi));
        const drawSpellOne = () => {
          const next = drawCardForSide(afterSpell, 'enemy');
          if (next === afterSpell) {
            rem = 0;
            drawMultiSpeedRef.current = 1;
            executeNextEnemyHandPlay(afterSpell);
            return;
          }
          const drawnCard = next.enemyHand[0];
          afterSpell = next;
          setGrid((cur) => drawCardForSide(cur, 'enemy'));
          setEnemyDrawFlights((prev) => [
            ...prev,
            { card: drawnCard, key: `enemy-draw-${++animTokenRef.current}`, speedMultiplier: multi },
          ]);
          rem--;
          if (rem > 0) {
            scheduleTimeout(drawSpellOne, gap);
          } else {
            scheduleTimeout(() => {
              drawMultiSpeedRef.current = 1;
              executeNextEnemyHandPlay(afterSpell);
            }, finalDelay);
          }
        };
        scheduleTimeout(drawSpellOne, Math.max(100, settings.aiSummonDelayMs));
      } else {
        scheduleTimeout(
          () => executeNextEnemyHandPlay(afterSpell),
          Math.max(100, settings.aiSummonDelayMs)
        );
      }
    };

    handleEnemySummonFinishedRef.current = (entry: EnemySummonFlightEntry) => {
      setEnemySummonFlights((prev) => prev.filter((f) => f.key !== entry.key));
      const latestGrid = gridRef.current;
      const handIdx = latestGrid.enemyHand.indexOf(entry.card);
      if (handIdx === -1) {
        if (!finishIfEnded(latestGrid)) {
          scheduleTimeout(() => runEnemyAttacks(latestGrid), Math.max(100, settings.aiSummonDelayMs));
        }
        return;
      }
      const sumRes = summonCardToSlot(
        latestGrid,
        'enemy',
        handIdx,
        entry.slot,
        `e-u-${uidCounterRef.current++}`,
        true,
        combatOptionsRef.current
      );
      if (!sumRes.summoned) {
        if (!finishIfEnded(latestGrid)) {
          scheduleTimeout(() => runEnemyAttacks(latestGrid), Math.max(100, settings.aiSummonDelayMs));
        }
        return;
      }

      let afterSummon = sumRes.nextState;
      setGrid(afterSummon);
      const eSummonPlayback = resolveCardSummonPlayback(
        allCards.find((candidate) => candidate.id === entry.card.id) ?? entry.card
      );
      const eSummonLifetimeMs =
        eSummonPlayback.sequenceId !== 'none'
          ? Math.max(summonGrowLifetimeMs, eSummonPlayback.durationMs + 80)
          : summonGrowLifetimeMs;
      const summonedUid = sumRes.nextState.enemyBoard[entry.slot]?.uid;
      if (summonedUid) {
        setSummoningKeys((current) => ({ ...current, [summonedUid]: true }));
        scheduleTimeout(() => {
          setSummoningKeys((current) => {
            if (!current[summonedUid]) return current;
            const next = { ...current };
            delete next[summonedUid];
            return next;
          });
        }, eSummonLifetimeMs);
      }
      sumRes.events.forEach((ev) => playHitVfx(ev, entry.card));
      setCombatLog(`Enemy summoned ${entry.card.name} to Slot ${entry.slot + 1}!`);

      const intended = sumRes.intendedDraw;
      if (sumRes.events.length > 0 || intended > 0) {
        const totalBurst = sumRes.events.reduce((acc, e) => acc + e.damage, 0);
        const anyKo = sumRes.events.some((e) => e.ko);
        const totalHeal = sumRes.events.reduce((acc, e) => acc + (e.heal ?? 0), 0);
        const drawLabel =
          intended > 0 ? `DRAW: ${intended} ${intended === 1 ? 'CARD' : 'CARDS'}` : '';
        if (intended > 0 && totalBurst > 0) {
          showBannerNotice(
            `SUMMON · ${drawLabel} · DAMAGE: ${totalBurst}${anyKo ? ' (KO!)' : ''}`,
            'damage'
          );
        } else if (intended > 0 && totalHeal > 0) {
          showBannerNotice(`SUMMON · ${drawLabel} · HEAL: +${totalHeal} HP`, 'heal');
        } else if (intended > 0) {
          showBannerNotice(`SUMMON · ${drawLabel}`, 'draw');
        } else if (totalBurst > 0) {
          showBannerNotice(
            `SUMMON BLAST · DAMAGE: ${totalBurst}${anyKo ? ' (KO!)' : ''}`,
            'damage'
          );
        } else if (totalHeal > 0) {
          showBannerNotice(`SUMMON BLESSING · HEAL: +${totalHeal} HP`, 'heal');
        }
      }

      if (intended > 0) {
        const multi = intended > 1 ? Math.max(1, settings.drawMultipleSpeed * intended) : 1;
        drawMultiSpeedRef.current = multi;
        let rem = intended;
        const gap = Math.max(80, Math.round((settings.cardDrawSpeedMs + 150) / multi));
        const finalDelay = Math.max(80, Math.round((settings.cardDrawSpeedMs + 100) / multi));
        const drawOne = () => {
          const next = drawCardForSide(afterSummon, 'enemy');
          if (next === afterSummon) {
            rem = 0;
            drawMultiSpeedRef.current = 1;
            executeNextEnemyHandPlay(afterSummon);
            return;
          }
          const drawnCard = next.enemyHand[0];
          afterSummon = next;
          setGrid((cur) => drawCardForSide(cur, 'enemy'));
          setEnemyDrawFlights((prev) => [
            ...prev,
            { card: drawnCard, key: `enemy-draw-${++animTokenRef.current}`, speedMultiplier: multi },
          ]);
          rem--;
          if (rem > 0) {
            scheduleTimeout(drawOne, gap);
          } else {
            scheduleTimeout(() => {
              drawMultiSpeedRef.current = 1;
              executeNextEnemyHandPlay(afterSummon);
            }, finalDelay);
          }
        };
        scheduleTimeout(drawOne, Math.max(100, settings.aiSummonDelayMs));
      } else {
        scheduleTimeout(
          () => executeNextEnemyHandPlay(afterSummon),
          Math.max(100, settings.aiSummonDelayMs)
        );
      }
    };

    scheduleTimeout(() => {
      executeNextEnemyHandPlay(working);
    }, aiDelay(520) + (drawnEnemyCard ? settings.cardDrawSpeedMs : 0));
  };

  const handleZoomCardBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hoverPreview) return;
    if ((e.target as HTMLElement).closest('button')) return;

    soundEngine.playClick();
    if (hoverPreview.source === 'hand') {
      handleHandCardClick(hoverPreview.index);
    } else if (hoverPreview.source === 'player-board') {
      handlePlayerBoardCardClick(hoverPreview.index);
    } else {
      handleEnemyBoardCardClick(hoverPreview.index);
    }
  };

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen request errors in restricted iframe environments
    }
  }, []);

  const arenaBgSrc = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;
  const isDraggingHand = dragSource?.type === 'hand' || handDrag !== null;
  const isDraggingBoard = dragSource?.type === 'board' || boardDrag !== null;
  const isDraggingActive =
    dragSource !== null || handDrag !== null || boardDrag !== null || selectedHandIdx !== null;
  const hasReadyPlayerAttacker =
    phase === 'player' && grid.playerBoard.some((u) => u && !u.hasAttacked);
  const selectedAttackerUnit =
    selectedAttackerSlot !== null ? grid.playerBoard[selectedAttackerSlot] : null;
  const getTargetColor = (
    unit: { uid: string; card: CardData } | undefined | null
  ): 'red' | 'green' | 'blue' | 'purple' => {
    if (!unit) return 'red';
    const mode = getUnitActiveMode(unit.uid, unit.card);
    if (mode === 'heal') return 'green';
    if (mode === 'shield' || mode === 'lightning') return 'blue';
    if (mode === 'curse') return 'purple';
    const sockets = unit.card.sockets || [];
    if (sockets.some((sid) => sid === 'poison' || sid === 'curse')) return 'purple';
    if (sockets.some((sid) => (POWER_SOCKETS[sid]?.healAmount ?? 0) > 0)) return 'green';
    if (unit.card.element === 'LIGHT' || unit.card.element === 'EARTH') return 'green';
    if (unit.card.element === 'DARK' || unit.card.element === 'POISON / DARK') return 'blue';
    return 'red';
  };
  const selectedActiveMode = selectedAttackerUnit
    ? getUnitActiveMode(selectedAttackerUnit.uid, selectedAttackerUnit.card)
    : null;
  const selectedTargetColor = getTargetColor(selectedAttackerUnit);
  const selectedIsHealer = selectedActiveMode === 'heal' || selectedActiveMode === 'shield';
  const activeHandIndexForSummon =
    dragSource?.type === 'hand' ? dragSource.index : selectedHandIdx;
  const activeHandCardForSummon =
    activeHandIndexForSummon !== null && grid.playerHand[activeHandIndexForSummon]
      ? cardFromLibrary(grid.playerHand[activeHandIndexForSummon])
      : null;
  const activeHandAfforded =
    Boolean(activeHandCardForSummon) &&
    getCardSummonPowerCost(
      activeHandCardForSummon!,
      Boolean(settings.allCardsCostOnePower)
    ) <= grid.playerPower;
  const activeSelectedSpellCard =
    phase === 'player' &&
    !isPaused &&
    activeHandAfforded &&
    activeHandCardForSummon?.cardType === 'spell'
      ? activeHandCardForSummon
      : null;
  const canSummon =
    phase === 'player' &&
    activeHandAfforded &&
    activeHandCardForSummon?.cardType !== 'spell' &&
    !isPaused;
  const canMoveBoard = phase === 'player' && isDraggingBoard && !isPaused;
  const heroSummonDurationMs = Math.max(300, settings.heroSummonTransitionMs ?? 1200);
  const hoverPreviewData = hoverPreview
    ? computeZoomPreviewPosition(hoverPreview, settings.hoverPreviewScale, settings.previewPositionMode)
    : { cardW: 0, cardH: 0, scale: 1, centerX: 0, centerY: 0 };
  const {
    cardW: hoverCardW,
    cardH: hoverCardH,
    scale: hoverCardScale,
    centerX: hoverCenterX,
    centerY: hoverCenterY,
  } = hoverPreviewData;

  // Calculate slot gap based on settings
  const baseGap = settings.slotGapScale || 1.0;
  const slotGapValue = baseGap <= 1.0 
    ? `${(baseGap * 1.5).toFixed(1)}rem` // 0.5-1.0 range
    : `${(1.5 + (baseGap - 1.0) * 1.0).toFixed(1)}rem`; // 1.0-2.0 range

  // Calculate row container dimensions and responsive stage fit scale so full stage & fullscreen never clip
  const monsterWidth = Math.round(BASE_MONSTER_WIDTH * settings.monsterSlotScale);
  const monsterHeight = Math.round(BASE_MONSTER_HEIGHT * settings.monsterSlotScale);
  const heroWidth = Math.round(BASE_HERO_WIDTH * settings.heroSlotScale);
  const heroHeight = Math.round(BASE_HERO_HEIGHT * settings.heroSlotScale);
  const gapPixels = parseFloat(slotGapValue) * 16; // rem to px approximation
  // 9 cards total: 4 monsters + 1 hero + 4 monsters, 8 gaps
  const rowTotalWidth = (monsterWidth * 8) + heroWidth + (gapPixels * 8);
  const naturalStageW = rowTotalWidth + 44;
  const naturalStageH = (Math.max(monsterHeight, heroHeight) * 2) + 48;
  const isWideArenaViewport = arenaViewportSize.width >= 640;
  const rawFitScale = isWideArenaViewport
    ? Math.min(
        1,
        (arenaViewportSize.width - 16) / Math.max(1, naturalStageW),
        (arenaViewportSize.height - 12) / Math.max(1, naturalStageH)
      )
    : Math.min(1, (arenaViewportSize.height - 12) / Math.max(1, naturalStageH));
  const arenaFitScale = Math.max(0.45, Math.min(1, Number.isFinite(rawFitScale) ? rawFitScale : 1));
  const rowStyle = {
    width: `${naturalStageW}px`,
    transform: `scale(${arenaFitScale.toFixed(4)})`,
    transformOrigin: 'top left',
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`relative h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-[#0c0e13] transition-opacity duration-500 ease-out ${
        exitingToCampaign ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Underground Cavern Battlefield Backdrop */}
      <img
        src={arenaBgSrc}
        alt="Underground Cavern Tactical Battlefield"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover"
      />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(8,10,14,0.12) 0%, rgba(7,8,11,0.74) 100%)',
        }}
      />

      {/* Real adjustable battle-start fade, separate from the hero portrait timing. */}
      {introActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[65] bg-[#050609]"
          style={{
            opacity: introPhase === 'fadein' ? 1 : 0,
            transition: `opacity ${Math.max(300, settings.introFadeInMs ?? 1000)}ms ease-out`,
          }}
        />
      )}

      {/* Full-Screen 60FPS Canvas VFX Layer (floating combat numbers only) */}
      <BattleVfxCanvas ref={vfxRef} />


      {/* Always-Visible Top-Right Return Hot-Zone */}
      <div className="fixed top-0 right-0 z-50 flex flex-col items-end justify-start p-1.5 gap-1.5">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playClick();
            onExitToMenu();
          }}
          aria-label="Return"
          title="Return (Esc for Pause)"
          className="h-7 px-2 rounded-md flex items-center justify-center gap-1 bg-[#1c1612]/92 border border-[#8a6a3e]/90 text-[#f3cf88] text-[10px] font-display font-bold tracking-wider opacity-80 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer shadow-lg"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">RETURN</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playClick();
            onOpenSettings();
          }}
          aria-label="Open Settings"
          title="Open Settings"
          className="w-7 h-7 rounded-md flex items-center justify-center bg-[#1c1612]/90 border border-[#8a6a3e]/85 text-[#e7cf9e] opacity-25 md:opacity-15 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer shadow-lg"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playClick();
            resetMatch();
          }}
          aria-label="Restart Match"
          title="Restart Match"
          className="w-7 h-7 rounded-md flex items-center justify-center bg-[#1c1612]/90 border border-[#8a6a3e]/85 text-[#e7cf9e] opacity-25 md:opacity-15 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer shadow-lg"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playClick();
            void toggleFullscreen();
          }}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className="w-7 h-7 rounded-md flex items-center justify-center bg-[#1c1612]/90 border border-[#8a6a3e]/85 text-[#e7cf9e] opacity-25 md:opacity-15 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer shadow-lg"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* TOP EDGE & TOP ROW: Enemy Deck | Turn Banner overlapping Enemy Hand | Enemy Graveyard */}
      <header className="relative z-30 pt-1 pl-2.5 pr-10 md:px-6 flex items-start justify-between gap-2 shrink-0" style={{ contain: 'layout' }}>
        <div className="hidden md:flex flex-col items-start gap-1">
          <div ref={enemyDeckRef} data-testid="enemy-deck" className="flex">
            <DeckPileWidget
              side="enemy"
              count={grid.enemyDeck.length}
              cachedArtMap={cachedArtMap}
              pulse={deckPulse.enemy}
              scale={settings.deckScale}
            />
          </div>
          <span
            data-testid="enemy-power"
            className="px-2 py-0.5 rounded bg-[#140e12]/90 border border-rose-500/55 text-[10px] font-mono-nums font-bold text-rose-200 whitespace-nowrap flex items-center gap-1 shadow"
            title={`Enemy Power: ${formatStatDisplay(grid.enemyPower)}/${grid.enemyMaxPower}`}
          >
            <Zap className="w-2.5 h-2.5 text-rose-300" />
            Enemy: {formatStatDisplay(grid.enemyPower)}/{grid.enemyMaxPower}
          </span>
        </div>
        <div className="md:hidden flex flex-col items-start gap-1 mt-1 shrink-0">
          <div className="px-2 py-1 rounded bg-[#181310]/90 border border-[#d18a3f]/75 text-[10px] font-display font-bold text-[#f3ead8] font-mono-nums whitespace-nowrap text-center" style={{ minWidth: '48px' }}>
            DK {grid.enemyDeck.length}
          </div>
          <div className="px-1.5 py-0.5 rounded bg-[#140e12]/90 border border-rose-500/55 text-[9.5px] font-mono-nums font-bold text-rose-200 whitespace-nowrap">
            PWR {formatStatDisplay(grid.enemyPower)}/{grid.enemyMaxPower}
          </div>
        </div>

        <div className="flex flex-col items-center min-w-0">
          {(() => {
            const activeWheelUnit = fieldWheel ? findBoardUnitByUid(fieldWheel.key) : undefined;
            const activeWheelCard = fieldWheel
              ? allCards.find((candidate) => candidate.id === fieldWheel.cardId) ?? null
              : null;
            const activeWheelModeTitle = fieldWheel
              ? getScrollWheelModeTitle(
                  fieldWheel.index,
                  activeWheelUnit
                    ? getUnitWheelSlots(activeWheelUnit)
                    : activeWheelCard
                    ? getCardWheelSlots(activeWheelCard)
                    : undefined
                )
              : null;
            const explainBannerText = getExplainBannerText({
              turnNumber: grid.turnNumber,
              activeModeTitle: activeWheelModeTitle,
              triggeredActionText: bannerNotice?.text ?? null,
              hoverCardText: hoverCardExplain,
              hoverEnabled: settings.explainTextHoverEnabled,
            });

            const EXPLAIN_STYLE_MAP: Record<
              GameSettings['explainTextStyle'],
              { container: string; text: string }
            > = {
              'hover-nameplate': {
                container:
                  'bg-[#120f0c]/98 border border-[#c69742] shadow-[0_6px_20px_rgba(0,0,0,0.85)] rounded-md px-5 sm:px-8 py-1',
                text: 'text-[#f8e7c2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
              },
              'classic-bronze': {
                container:
                  'bg-gradient-to-b from-[#3b2f24] to-[#1e1813] border-2 border-[#b78c4f] shadow-[0_6px_18px_rgba(0,0,0,0.85)] rounded-md px-4 sm:px-7 py-0.5',
                text: 'text-[#f7d894]',
              },
              'runic-stone': {
                container:
                  'bg-[#1c1714]/95 border-2 border-[#8f6c3f] shadow-[0_6px_18px_rgba(0,0,0,0.95),inset_0_1px_4px_rgba(251,191,36,0.3)] rounded px-5 sm:px-8 py-1',
                text: 'text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]',
              },
              'minimal-onyx': {
                container:
                  'bg-black/90 border border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.25)] rounded-full px-5 sm:px-8 py-1',
                text: 'text-[#fef08a]',
              },
            };

            const EXPLAIN_FONT_MAP: Record<GameSettings['explainTextFont'], string> = {
              display: 'font-display tracking-[0.12em] sm:tracking-[0.14em]',
              serif: 'font-serif tracking-widest',
              gothic: 'font-display tracking-[0.22em] font-black',
              sans: 'font-sans tracking-wider font-bold',
            };

            const NOTICE_TONE_TEXT_MAP: Record<
              'damage' | 'heal' | 'shield' | 'draw' | 'buff',
              string
            > = {
              damage: 'text-rose-300 drop-shadow-[0_0_10px_rgba(244,63,94,0.65)]',
              heal: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.65)]',
              shield: 'text-sky-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]',
              draw: 'text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]',
              buff: 'text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]',
            };

            const styleConf =
              EXPLAIN_STYLE_MAP[settings.explainTextStyle] ?? EXPLAIN_STYLE_MAP['hover-nameplate'];
            const fontConf =
              EXPLAIN_FONT_MAP[settings.explainTextFont] ?? EXPLAIN_FONT_MAP.display;
            const activeBannerTextClass =
              !activeWheelModeTitle && bannerNotice
                ? NOTICE_TONE_TEXT_MAP[bannerNotice.tone]
                : styleConf.text;

            return (
              <div
                data-testid="explain-text-banner"
                className={`relative z-20 -mb-1.5 sm:-mb-2.5 transition-all duration-150 select-none ${styleConf.container}`}
              >
                <h1
                  data-testid="battle-mode-turn-banner"
                  className={`text-[11px] sm:text-sm md:text-[15px] font-extrabold whitespace-nowrap max-w-[92vw] sm:max-w-[560px] truncate transition-colors duration-150 ${fontConf} ${activeBannerTextClass}`}
                >
                  {explainBannerText}
                </h1>
              </div>
            );
          })()}

          <div
            ref={enemyHandRef}
            data-testid="enemy-hand"
            className="relative z-10 flex items-start justify-center"
            aria-label={`Enemy Hand (${grid.enemyHand.length} cards)`}
          >
            {grid.enemyHand.map((enemyCard, idx) => {
              if (introActive) return null;
              const mid = (grid.enemyHand.length - 1) / 2;
              const hidden =
                enemyFlyingDrawCardSet.has(enemyCard) ||
                enemySummonFlyingCardSet.has(enemyCard);
              const deg = (idx - mid) * 3.5;
              const arcY = -Math.abs(idx - mid) * 1.5;
              return (
                <div
                  key={`eh-${idx}`}
                  className={idx > 0 ? '-ml-2 sm:-ml-2.5' : ''}
                  style={{ transform: `translateY(${arcY}px) rotate(${deg}deg)`, visibility: hidden ? 'hidden' : undefined }}
                >
                  <OrnateCardBack cachedArtMap={cachedArtMap} scale={settings.enemyHandCardScale} side="enemy" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden md:flex">
          <GraveyardPileWidget
            side="enemy"
            count={grid.enemyGraveyard.length}
            cachedArtMap={cachedArtMap}
            pulse={graveyardPulse.enemy}
            onClick={() => setInspectGraveyard('enemy')}
            scale={settings.graveyardScale}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setInspectGraveyard('enemy');
          }}
          aria-label={`Inspect Enemy Graveyard (${grid.enemyGraveyard.length} cards)`}
          className="md:hidden px-2 py-1 rounded bg-[#181310]/90 border border-[#7b7585]/80 text-[10px] font-display font-bold text-[#cfc6d8] font-mono-nums whitespace-nowrap shrink-0 mt-1 cursor-pointer text-center" style={{ minWidth: '48px' }}
        >
          GY {grid.enemyGraveyard.length}
        </button>
      </header>

      {/* MIDDLE: MIRRORED 9-SLOT ARENA + CENTER CARVED STONE BATTLEFIELD DIVIDER */}
      <main
        ref={arenaViewportRef}
        className={`relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center px-1 sm:px-2 py-0.5 ${arenaShake ? 'animate-arena-shake' : ''}`}
      >
        {activeSelectedSpellCard && (
          <div
            data-testid="armed-spell-prompt"
            className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 z-[64] px-3.5 py-1 rounded-md border border-emerald-400/75 bg-[#091c14]/90 text-emerald-100 font-display text-[10px] font-bold tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.75)] whitespace-nowrap"
          >
            {activeSelectedSpellCard.spellTarget === 'enemy-unit'
              ? `✦ ${activeSelectedSpellCard.name}: CLICK GLOWING ENEMY TARGET`
              : activeSelectedSpellCard.spellTarget === 'ally-unit'
                ? `✦ ${activeSelectedSpellCard.name}: CLICK GLOWING ALLY TARGET`
                : activeSelectedSpellCard.spellTarget === 'any-unit'
                  ? `✦ ${activeSelectedSpellCard.name}: CLICK ANY GLOWING UNIT`
                  : `✦ ${activeSelectedSpellCard.name}: CLICK SPELL AGAIN TO ACTIVATE`}
          </div>
        )}
        <div
          ref={arenaScrollRef}
          className="w-full overflow-x-auto sm:overflow-visible no-scrollbar px-2 sm:px-0 py-1 flex sm:justify-center sm:items-center"
        >
          <div
            className="mx-auto shrink-0 relative"
            style={{
              width: `${Math.round(naturalStageW * arenaFitScale)}px`,
              height: `${Math.round(naturalStageH * arenaFitScale)}px`,
            }}
          >
          <div className="flex flex-col items-center gap-1.5 sm:gap-2" style={rowStyle}>
          {/* ENEMY ROW (9 SLOTS) */}
          <div
            data-testid="enemy-board-row"
            className={`relative flex items-center justify-center ${
              hasSideActiveSlotAnim(attackSequenceSlots, 'enemy') ||
              hasSideActiveSlotAnim(abilitySequenceSlots, 'enemy') ||
              hasSideActiveSlotAnim(abilityVfxSlots, 'enemy') ||
              hasSideActiveSlotAnim(transformingSlots, 'enemy') ||
              grid.enemyBoard.some((u) => u && summoningKeys[u.uid])
                ? 'z-50'
                : 'z-10'
            }`}
            style={{ gap: slotGapValue }}
            aria-label="Enemy 9-Slot Battlefield Row"
          >
            {grid.enemyBoard.map((unit, idx) => {
              const eSlotKey = slotAnimKey('enemy', idx);
              const eAtkSeqKey = attackSequenceSlots[eSlotKey];
              const eAbilSeqKey = abilitySequenceSlots[eSlotKey];
              const eAbilVfx = abilityVfxSlots[eSlotKey];
              const eIsHeroTile = Boolean(unit?.isCommander);
              const eHeroSuppressSheet =
                eIsHeroTile &&
                resolveHeroSummonMode(unit!.card.id, settings.heroConfig) === 'fade';
              return (!introActive && unit) ? (
              <BattleCardTile
                  key={unit.uid}
                  card={cardFromLibrary(unit.card)}
                  cachedArtMap={cachedArtMap}
                  variant={eIsHeroTile ? 'hero' : 'board'}
                  ownerSide="enemy"
                  currentHealth={unit.currentHealth}
                  maxHealth={unit.maxHealth}
                  attackOverride={unit.attack}
                  isCommander={unit.isCommander}
                  isValidTarget={
                    phase === 'player' &&
                    ((selectedAttackerSlot !== null &&
                      !isTargetBlockedByMonsters(grid.enemyBoard, unit)) ||
                      (activeSelectedSpellCard !== null &&
                        canSpellTargetUnit(activeSelectedSpellCard, 'enemy', unit, 'player')))
                  }
                  targetColor={activeSelectedSpellCard ? 'green' : selectedTargetColor}
                  isSpent={unit.hasAttacked}
                  isDraggingActive={isDraggingActive}
                  isSummoning={Boolean((heroRevealActive && eIsHeroTile) || summoningKeys[unit.uid])}
                  suppressSummonSheet={eHeroSuppressSheet}
                  isHit={hitSlots[eSlotKey] !== undefined}
                  isTransforming={transformingSlots[eSlotKey] !== undefined}
                  lungeDirection={attackingSlots[eSlotKey] !== undefined ? 'down' : null}
                  attackSequenceActive={eAtkSeqKey !== undefined}
                  attackSequenceReplayKey={eAtkSeqKey}
                  abilitySequenceActive={eAbilSeqKey !== undefined}
                  abilitySequenceReplayKey={eAbilSeqKey}
                  abilityVfxActive={Boolean(eAbilVfx)}
                  abilityVfxTitle={eAbilVfx?.title}
                  abilityVfxPrimaryColor={eAbilVfx?.color}
                  abilityVfxSecondaryColor={eAbilVfx?.secondary}
                  effectOpen={Boolean(effectOpenKeys[unit.uid])}
                  onToggleEffect={() => toggleEffectKey(unit.uid)}
                  onClick={() => handleEnemyBoardCardClick(idx)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    openRightClickPreview({
                      key: unit.uid,
                      card: cardFromLibrary(unit.card),
                      currentHealth: unit.currentHealth,
                      maxHealth: unit.maxHealth,
                      attack: unit.attack,
                      label: `ENEMY FIELD · SLOT ${idx + 1}`,
                      rect,
                    });
                  }}
                  onHoverStart={(el) => {
                    setHoverCardExplain(unit.card.name.toUpperCase());
                    openHoverPreview(
                      {
                        key: unit.uid,
                        card: cardFromLibrary(unit.card),
                        currentHealth: unit.currentHealth,
                        maxHealth: unit.maxHealth,
                        attack: unit.attack,
                        source: 'enemy-board',
                        index: idx,
                      },
                      el
                    );
                  }}
                  onHoverEnd={() => {
                    setHoverCardExplain(null);
                    scheduleHoverClose(unit.uid);
                  }}
                  showHoverNameplate={settings.showCardHoverNameplates}
                  cardScale={eIsHeroTile ? settings.heroSlotScale : settings.monsterSlotScale}
                  smallHoverScale={settings.smallHoverScale}
                  smallHoverDelayMs={settings.smallHoverDelayMs}
                  smallHoverDurationMs={settings.smallHoverDurationMs}
                  tileRef={(el) => {
                    enemySlotRefs.current[idx] = el;
                  }}
                  boardTargetAttr={`enemy:${idx}`}
                  scrollWheelOpen={fieldWheel?.key === unit.uid}
                  scrollWheelIndex={fieldWheel?.key === unit.uid ? fieldWheel.index : 0}
                  wheelSlots={getUnitWheelSlots(unit)}
                  activeWheelEffect={activeFieldWheelEffects[unit.uid] ?? null}
                  selectedWheelBadgeEffect={unitWheelEffects[unit.uid] ?? null}
                  activeEffectMode={activeFieldEffectModes[unit.uid] ?? null}
                  activeImpacts={unit.activeImpacts}
                  scrollWheelAlignLeft={idx >= 6}
                  scrollWheelSide={settings.scrollWheelSideBySlot?.[idx] ?? 'auto'}
                  turnsSurvived={unit.turnsSurvived ?? 0}
                  onFieldWheelStep={(dir) =>
                    handleFieldCardWheelStep(unit.uid, cardFromLibrary(unit.card), dir, 'enemy', idx)
                  }
                  heroConfig={eIsHeroTile ? (settings.heroConfig ?? DEFAULT_HERO_CONFIG) : undefined}
                  ariaLabel={`Enemy ${unit.card.name} in Slot ${idx + 1}, ${unit.currentHealth} Health`}
                />
              ) : (
                <div
                  key={`e-empty-${idx}`}
                  className="relative"
                  ref={(el) => {
                    enemySlotRefs.current[idx] = el;
                  }}
                >
                  <EmptyBoardSlot
                    slotNumber={idx + 1}
                    side="enemy"
                    isCenterHeroSlot={idx === enemyHeroSlotIdx}
                    monsterSlotScale={settings.monsterSlotScale}
                    heroSlotScale={settings.heroSlotScale}
                    stonePedestalSlots={(settings.heroConfig ?? DEFAULT_HERO_CONFIG).stonePedestalSlots}
                    circleHeroShape={(settings.heroConfig ?? DEFAULT_HERO_CONFIG).circleShapeEnabled}
                    isDraggingActive={isDraggingActive}
                  />
                  {spellReapTargets[eSlotKey] && (
                    <div
                      key={`e-reap-${spellReapTargets[eSlotKey].token}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-visible"
                    >
                      <div className="animate-soul-reap-pull">
                        <BattleCardTile
                          card={cardFromLibrary(spellReapTargets[eSlotKey].unit.card)}
                          cachedArtMap={cachedArtMap}
                          variant={spellReapTargets[eSlotKey].unit.isCommander ? 'hero' : 'board'}
                          ownerSide="enemy"
                          currentHealth={spellReapTargets[eSlotKey].unit.currentHealth}
                          maxHealth={spellReapTargets[eSlotKey].unit.maxHealth}
                          attackOverride={spellReapTargets[eSlotKey].unit.attack}
                          cardScale={
                            spellReapTargets[eSlotKey].unit.isCommander
                              ? settings.heroSlotScale
                              : settings.monsterSlotScale
                          }
                        />
                      </div>
                      <CardAttackSequenceOverlay
                        sequenceId={SOUL_REAPING_HANDS_ID}
                        mode="ability"
                        replayKey={spellReapTargets[eSlotKey].token}
                        speed={spellReapTargets[eSlotKey].speed}
                        smoothness={spellReapTargets[eSlotKey].smoothness}
                        customStripUrl={spellReapTargets[eSlotKey].stripUrl}
                        customGifUrl={spellReapTargets[eSlotKey].gifUrl}
                        boxWidthPct={155}
                        boxHeightPct={155}
                        centerLeftPct="50%"
                        centerTopPct="52%"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* MIDDLE SCREEN CRACKED STONE HORIZON RIDGE & CENTER RUNE CLASH SEAL */}
          <div
            data-testid="arena-center-divider"
            aria-hidden="true"
            className="relative w-full max-w-[1320px] h-6 sm:h-7 flex items-center justify-center pointer-events-none select-none"
          >
            {(settings.heroConfig ?? DEFAULT_HERO_CONFIG).fieldDividerStyle === 'sleek-plus' ? (
              <>
                <div
                  className="absolute inset-x-4 h-[1.5px] rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(168,125,68,0.4) 14%, rgba(226,180,96,0.8) 50%, rgba(168,125,68,0.4) 86%, transparent 100%)',
                    boxShadow: '0 0 10px rgba(245,158,11,0.22)',
                  }}
                />
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border transition-all duration-200 ${
                    selectedAttackerSlot !== null
                      ? 'border-amber-300 bg-[#2d1f14] text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.75)] scale-110'
                      : 'border-[#c89a54] bg-[#14110e] text-[#e8c67c] shadow-[0_4px_12px_rgba(0,0,0,0.9)]'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5">
                    <path
                      d="M12 5v14M5 12h14"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </>
            ) : (
              <>
                {/* Cracked Stone Horizon Ledge & Glowing Runic Seam */}
                <div
                  className="absolute inset-x-2 h-[3px] rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(168,125,68,0.45) 14%, rgba(245,185,66,0.75) 50%, rgba(168,125,68,0.45) 86%, transparent 100%)',
                    boxShadow: '0 0 14px rgba(245,158,11,0.35)',
                  }}
                />
                <div
                  className="absolute inset-x-10 h-[10px] opacity-70"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(20,16,13,0) 0%, rgba(18,14,11,0.88) 50%, rgba(20,16,13,0) 100%)',
                  }}
                />
                {/* Flanking Stone Rune Accents */}
                <span className="absolute left-6 w-3 h-[2px] bg-amber-500/40" />
                <span className="absolute right-6 w-3 h-[2px] bg-amber-500/40" />

                {/* Center Carved Battlefield Rune Medallion between Hero Slots */}
                <div
                  className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-200 ${
                    selectedAttackerSlot !== null
                      ? 'border-amber-300 bg-[#2d1f14] shadow-[0_0_20px_rgba(251,191,36,0.75)] scale-110'
                      : 'border-[#8f6c3f] bg-[#1a1511] shadow-[0_4px_14px_rgba(0,0,0,0.9)]'
                  }`}
                >
                  <svg viewBox="0 0 36 36" className="w-6 h-6">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#c89a54" strokeWidth="1.1" opacity="0.7" />
                    <polygon
                      points="18,5 21,15 31,18 21,21 18,31 15,21 5,18 15,15"
                      fill={selectedAttackerSlot !== null ? '#fbbf24' : '#b78947'}
                      opacity="0.9"
                    />
                  </svg>
                </div>
              </>
            )}
          </div>

          {/* PLAYER ROW (9 SLOTS) */}
          <div
            data-testid="player-board-row"
            className={`relative flex items-center justify-center ${
              hasSideActiveSlotAnim(attackSequenceSlots, 'player') ||
              hasSideActiveSlotAnim(abilitySequenceSlots, 'player') ||
              hasSideActiveSlotAnim(abilityVfxSlots, 'player') ||
              hasSideActiveSlotAnim(transformingSlots, 'player') ||
              grid.playerBoard.some((u) => u && summoningKeys[u.uid])
                ? 'z-50'
                : 'z-10'
            }`}
            style={{ gap: slotGapValue }}
            aria-label="Player 9-Slot Battlefield Row"
          >
            {grid.playerBoard.map((unit, idx) => {
              const pSlotKey = slotAnimKey('player', idx);
              const pAtkSeqKey = attackSequenceSlots[pSlotKey];
              const pAbilSeqKey = abilitySequenceSlots[pSlotKey];
              const pAbilVfx = abilityVfxSlots[pSlotKey];
              const libUnitCard = unit ? cardFromLibrary(unit.card) : null;
              const syncedUnit =
                unit && libUnitCard
                  ? libUnitCard === unit.card
                    ? unit
                    : { ...unit, card: libUnitCard }
                  : null;
              const dragsRemaining =
                syncedUnit && phase === 'player' && !isPaused && !resultSnapshot
                  ? getUnitRemainingDrags(syncedUnit, idx)
                  : 0;
              const canDragThisUnit = dragsRemaining > 0;
              const isBoardDragTarget =
                Boolean(unit) &&
                boardDrag !== null &&
                boardDrag.slot !== idx &&
                !unit?.isCommander;
              const canMoveIntoEmptySlot =
                boardDrag !== null && !grid.playerBoard[idx]?.isCommander;

              const pIsHeroTile = Boolean(unit?.isCommander);
              const pHeroSuppressSheet =
                pIsHeroTile &&
                libUnitCard !== null &&
                resolveHeroSummonMode(libUnitCard.id, settings.heroConfig) === 'fade';

              const isSuperPowerReadyForTile =
                Boolean(unit) &&
                phase === 'player' &&
                !isPaused &&
                !resultSnapshot &&
                !unit!.hasAttacked &&
                unit!.currentHealth > 0 &&
                (unitWheelEffects[unit!.uid] === 'super-power' ||
                  (fieldWheel?.key === unit!.uid &&
                    getUnitWheelSlots(syncedUnit!)[fieldWheel.index]?.effectId === 'super-power'));

              return (!introActive && unit && syncedUnit && libUnitCard) ? (
                <BattleCardTile
                  key={unit.uid}
                  card={libUnitCard}
                  cachedArtMap={cachedArtMap}
                  variant={pIsHeroTile ? 'hero' : 'board'}
                  ownerSide="player"
                  dataSlot={idx}
                  currentHealth={unit.currentHealth}
                  maxHealth={unit.maxHealth}
                  attackOverride={unit.attack}
                  isCommander={unit.isCommander}
                  isSelected={selectedAttackerSlot === idx}
                  isValidTarget={
                    phase === 'player' &&
                    ((selectedIsHealer &&
                      selectedAttackerSlot !== null &&
                      selectedAttackerSlot !== idx &&
                      unit.currentHealth > 0) ||
                      (activeSelectedSpellCard !== null &&
                        canSpellTargetUnit(activeSelectedSpellCard, 'player', unit, 'player')))
                  }
                  targetColor={activeSelectedSpellCard ? 'green' : selectedTargetColor}
                  isSpent={unit.hasAttacked}
                  isDragOrigin={boardDrag?.slot === idx}
                  canBoardDrag={canDragThisUnit}
                  dragsRemaining={dragsRemaining}
                  isBoardDropHighlight={isBoardDragTarget && boardDrag?.hoverSlot === idx}
                  canAcceptDrop={false}
                  isDraggingActive={isDraggingActive}
                  draggable={false}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    openRightClickPreview({
                      key: unit.uid,
                      card: libUnitCard,
                      currentHealth: unit.currentHealth,
                      maxHealth: unit.maxHealth,
                      attack: unit.attack,
                      label: `PLAYER FIELD · SLOT ${idx + 1}`,
                      rect,
                    });
                  }}
                  isSummoning={Boolean((heroRevealActive && pIsHeroTile) || summoningKeys[unit.uid])}
                  suppressSummonSheet={pHeroSuppressSheet}
                  isTransforming={transformingSlots[pSlotKey] !== undefined}
                  isHit={hitSlots[pSlotKey] !== undefined}
                  lungeDirection={attackingSlots[pSlotKey] !== undefined ? 'up' : null}
                  attackSequenceActive={pAtkSeqKey !== undefined}
                  attackSequenceReplayKey={pAtkSeqKey}
                  superPowerBreakoutActive={superPowerHold?.slotIndex === idx}
                  abilitySequenceActive={pAbilSeqKey !== undefined}
                  abilitySequenceReplayKey={pAbilSeqKey}
                  abilityVfxActive={Boolean(pAbilVfx)}
                  abilityVfxTitle={pAbilVfx?.title}
                  abilityVfxPrimaryColor={pAbilVfx?.color}
                  abilityVfxSecondaryColor={pAbilVfx?.secondary}
                  effectOpen={Boolean(effectOpenKeys[unit.uid])}
                  onToggleEffect={() => toggleEffectKey(unit.uid)}
                  onClick={() => handlePlayerBoardCardClick(idx)}
                  onMouseDown={
                    isSuperPowerReadyForTile
                      ? (e) => {
                          if (e.button !== 0) return;
                          e.preventDefault();
                          startSuperPowerHold(idx);
                        }
                      : canDragThisUnit
                        ? (e) => beginBoardDrag(e, idx, syncedUnit)
                        : undefined
                  }
                  onHoverStart={(el) => {
                    setHoverCardExplain(unit.card.name.toUpperCase());
                    openHoverPreview(
                      {
                        key: unit.uid,
                        card: libUnitCard,
                        currentHealth: unit.currentHealth,
                        maxHealth: unit.maxHealth,
                        attack: unit.attack,
                        source: 'player-board',
                        index: idx,
                      },
                      el
                    );
                  }}
                  onHoverEnd={() => {
                    setHoverCardExplain(null);
                    scheduleHoverClose(unit.uid);
                  }}
                  showHoverNameplate={settings.showCardHoverNameplates}
                  cardScale={pIsHeroTile ? settings.heroSlotScale : settings.monsterSlotScale}
                  smallHoverScale={settings.smallHoverScale}
                  smallHoverDelayMs={settings.smallHoverDelayMs}
                  smallHoverDurationMs={settings.smallHoverDurationMs}
                  tileRef={(el) => {
                    playerSlotRefs.current[idx] = el;
                  }}
                  boardTargetAttr={`player:${idx}`}
                  scrollWheelOpen={fieldWheel?.key === unit.uid}
                  scrollWheelIndex={fieldWheel?.key === unit.uid ? fieldWheel.index : 0}
                  wheelSlots={getUnitWheelSlots(syncedUnit)}
                  activeWheelEffect={activeFieldWheelEffects[unit.uid] ?? null}
                  selectedWheelBadgeEffect={unitWheelEffects[unit.uid] ?? null}
                  activeEffectMode={activeFieldEffectModes[unit.uid] ?? null}
                  activeImpacts={unit.activeImpacts}
                  scrollWheelAlignLeft={idx >= 6}
                  scrollWheelSide={settings.scrollWheelSideBySlot?.[idx] ?? 'auto'}
                  turnsSurvived={unit.turnsSurvived ?? 0}
                  prepareThinkingVfx={
                    phase === 'player' &&
                    !unit.hasAttacked &&
                    unit.currentHealth > 0 &&
                    fieldWheel?.key === unit.uid
                  }
                  onFieldWheelStep={(dir) =>
                    handleFieldCardWheelStep(unit.uid, libUnitCard, dir, 'player', idx)
                  }
                  onFieldWheelSelectSlot={(slotIdx) =>
                    handleFieldWheelSlotSelect(unit.uid, libUnitCard, 'player', idx, slotIdx)
                  }
                  onFieldWheelHoldStartSlot={(slotIdx) =>
                    startSuperPowerHold(idx, getUnitWheelSlots(syncedUnit)[slotIdx])
                  }
                  heroConfig={pIsHeroTile ? (settings.heroConfig ?? DEFAULT_HERO_CONFIG) : undefined}
                  ariaLabel={`Player ${unit.card.name} in Slot ${idx + 1}, ${unit.currentHealth} Health${
                    unit.hasAttacked ? ' (Acted)' : ' (Ready)'
                  }`}
                />
              ) : (
                <div
                  key={`p-empty-${idx}`}
                  data-player-slot={idx}
                  ref={(el) => {
                    playerSlotRefs.current[idx] = el;
                  }}
                  className={`relative ${
                    handDrag?.hoverSlot === idx || (canMoveIntoEmptySlot && boardDrag?.hoverSlot === idx)
                      ? 'rounded-[10px] ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                      : ''
                  }`}
                >
                  <EmptyBoardSlot
                    slotNumber={idx + 1}
                    side="player"
                    isCenterHeroSlot={idx === playerHeroSlotIdx}
                    canSummonHere={canSummon}
                    dropMode={canMoveIntoEmptySlot && canMoveBoard ? 'move' : canSummon ? 'summon' : 'none'}
                    monsterSlotScale={settings.monsterSlotScale}
                    heroSlotScale={settings.heroSlotScale}
                    stonePedestalSlots={(settings.heroConfig ?? DEFAULT_HERO_CONFIG).stonePedestalSlots}
                    circleHeroShape={(settings.heroConfig ?? DEFAULT_HERO_CONFIG).circleShapeEnabled}
                    isDraggingActive={isDraggingActive}
                    isHoveredDropTarget={
                      handDrag?.hoverSlot === idx || (canMoveIntoEmptySlot && boardDrag?.hoverSlot === idx)
                    }
                    onClick={() => handleSummonToSlot(idx)}
                    onDropCard={(e) => handleDropOnPlayerSlot(idx, e)}
                  />
                  {spellReapTargets[pSlotKey] && (
                    <div
                      key={`p-reap-${spellReapTargets[pSlotKey].token}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-visible"
                    >
                      <div className="animate-soul-reap-pull">
                        <BattleCardTile
                          card={cardFromLibrary(spellReapTargets[pSlotKey].unit.card)}
                          cachedArtMap={cachedArtMap}
                          variant={spellReapTargets[pSlotKey].unit.isCommander ? 'hero' : 'board'}
                          ownerSide="player"
                          currentHealth={spellReapTargets[pSlotKey].unit.currentHealth}
                          maxHealth={spellReapTargets[pSlotKey].unit.maxHealth}
                          attackOverride={spellReapTargets[pSlotKey].unit.attack}
                          cardScale={
                            spellReapTargets[pSlotKey].unit.isCommander
                              ? settings.heroSlotScale
                              : settings.monsterSlotScale
                          }
                        />
                      </div>
                      <CardAttackSequenceOverlay
                        sequenceId={SOUL_REAPING_HANDS_ID}
                        mode="ability"
                        replayKey={spellReapTargets[pSlotKey].token}
                        speed={spellReapTargets[pSlotKey].speed}
                        smoothness={spellReapTargets[pSlotKey].smoothness}
                        customStripUrl={spellReapTargets[pSlotKey].stripUrl}
                        customGifUrl={spellReapTargets[pSlotKey].gifUrl}
                        boxWidthPct={155}
                        boxHeightPct={155}
                        centerLeftPct="50%"
                        centerTopPct="52%"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </div>
          </div>
        </div>

        {/* Cinematic battle-start: fade in, then hero portrait cards (skipped for empty-field dialogue intros) */}
        {introActive && !usesEmptyFieldIntro && (() => {
          const introEnemyHero =
            grid.enemyBoard[enemyHeroSlotIdx] ?? grid.enemyBoard.find((u) => u?.isCommander) ?? null;
          const introPlayerHero =
            grid.playerBoard[playerHeroSlotIdx] ?? grid.playerBoard.find((u) => u?.isCommander) ?? null;
          return (
          <div className="absolute inset-0 z-[70] pointer-events-none">
            {(introPhase === 'portraits' || introPhase === 'transform' || introPhase === 'summon' || introPhase === 'fadein') && (
              <>
                {/* Enemy hero - top right */}
                <div
                  className="absolute top-6 right-6 sm:top-10 sm:right-10 flex flex-col items-center"
                  style={{
                    opacity: introPhase === 'fadein' ? 0 : 1,
                    transform: introPhase === 'summon' ? 'translate(-40vw, 40vh) scale(0.75)' : 'translate(0,0) scale(1)',
                    transition: `opacity ${Math.max(300, settings.introFadeInMs ?? 1000)}ms ease-in, transform ${Math.max(300, settings.heroSummonTransitionMs ?? 1200)}ms ease-in`,
                  }}
                >
                  <div className="relative w-[150px] h-[208px] sm:w-[180px] sm:h-[248px]">
                    <div className="relative w-full h-full overflow-hidden rounded-[14px] border-2 border-amber-400/80 shadow-[0_0_60px_rgba(251,191,36,0.65)] bg-[#1a120c]">
                      {introEnemyHero ? (
                        <div className="w-full h-full flex items-center justify-center" style={{ transform: 'scale(1.3)' }}>
                          <BattleCardTile
                            card={cardFromLibrary(introEnemyHero.card)}
                            cachedArtMap={cachedArtMap}
                            variant="hero"
                            ownerSide="enemy"
                            currentHealth={introEnemyHero.currentHealth}
                            maxHealth={introEnemyHero.maxHealth}
                            attackOverride={introEnemyHero.attack}
                            isCommander={introEnemyHero.isCommander}
                            heroConfig={settings.heroConfig ?? DEFAULT_HERO_CONFIG}
                            cardScale={1}
                            animDurationMs={heroSummonDurationMs}
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 font-display text-lg sm:text-xl font-bold tracking-[0.18em] text-amber-200 drop-shadow-[0_0_18px_rgba(251,191,36,0.85)]">
                    {introEnemyHero?.card?.name ?? 'Enemy Hero'}
                  </div>
                </div>
                {/* Player hero - bottom left */}
                <div
                  className="absolute bottom-6 left-6 sm:bottom-10 sm:left-10 flex flex-col items-center"
                  style={{
                    opacity: introPhase === 'fadein' ? 0 : 1,
                    transform: introPhase === 'summon' ? 'translate(40vw, -40vh) scale(0.75)' : 'translate(0,0) scale(1)',
                    transition: `opacity ${Math.max(300, settings.introFadeInMs ?? 1000)}ms ease-in, transform ${Math.max(300, settings.heroSummonTransitionMs ?? 1200)}ms ease-in`,
                  }}
                >
                  <div className="relative w-[150px] h-[208px] sm:w-[180px] sm:h-[248px]">
                    <div className="relative w-full h-full overflow-hidden rounded-[14px] border-2 border-amber-400/80 shadow-[0_0_60px_rgba(251,191,36,0.65)] bg-[#1a120c]">
                      {introPlayerHero ? (
                        <div className="w-full h-full flex items-center justify-center" style={{ transform: 'scale(1.3)' }}>
                          <BattleCardTile
                            card={cardFromLibrary(introPlayerHero.card)}
                            cachedArtMap={cachedArtMap}
                            variant="hero"
                            ownerSide="player"
                            currentHealth={introPlayerHero.currentHealth}
                            maxHealth={introPlayerHero.maxHealth}
                            attackOverride={introPlayerHero.attack}
                            isCommander={introPlayerHero.isCommander}
                            heroConfig={settings.heroConfig ?? DEFAULT_HERO_CONFIG}
                            cardScale={1}
                            animDurationMs={heroSummonDurationMs}
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 font-display text-lg sm:text-xl font-bold tracking-[0.18em] text-amber-200 drop-shadow-[0_0_18px_rgba(251,191,36,0.85)]">
                    {introPlayerHero?.card?.name ?? 'Your Hero'}
                  </div>
                </div>
              </>
            )}
          </div>
          );
        })()}
      </main>

      {/* BOTTOM ROW: PLAYER DECK | FANNED PLAYER HAND | TURN CONTROLS + PLAYER GRAVEYARD */}
      {/* The three footer zones sit in equal side columns so the hand is always
          centered: changing status text or button labels can never resize the
          hand's column and nudge the fanned cards. */}
      <footer className="relative z-30 pb-2 sm:pb-2.5 px-2.5 sm:px-6 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end gap-1.5 md:gap-3 shrink-0">
        {/* Mobile Compact Status & End-Turn Bar */}
        <div className="flex md:hidden items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5 text-[10px] font-display font-bold text-[#dfd0b4] font-mono-nums">
            <span className="px-2 py-0.5 rounded bg-[#151210]/90 border border-[#60a5fa]/70 text-sky-200">
              DK {grid.playerDeck.length}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setInspectGraveyard('player');
              }}
              aria-label={`Inspect Player Graveyard (${grid.playerGraveyard.length} cards)`}
              className="px-2 py-0.5 rounded bg-[#151210]/90 border border-[#7b7585]/80 text-[#cfc6d8] cursor-pointer"
            >
              GY {grid.playerGraveyard.length}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              data-testid="player-power-mobile"
              className="px-2 py-0.5 rounded bg-[#0f172a]/90 border border-sky-400/75 text-[10px] font-mono-nums font-bold text-sky-200 whitespace-nowrap flex items-center gap-1"
              title={`Power (${formatStatDisplay(grid.playerPower)}/${grid.playerMaxPower}) — +${settings.powerPerTurnGrowth ?? 2} Max Power each turn`}
            >
              <Zap className="w-2.5 h-2.5 text-sky-300" />
              {formatStatDisplay(grid.playerPower)}/{grid.playerMaxPower}
            </span>
            <button
              type="button"
              disabled={phase !== 'player' || isPaused || Boolean(resultSnapshot)}
              onClick={handleEndTurn}
              className="btn-bronze-orange px-3 py-1 rounded font-display text-[10px] font-bold tracking-wider text-white cursor-pointer disabled:opacity-45 shrink-0 whitespace-nowrap shadow-lg"
            >
              {phase === 'enemy' ? 'Acting...' : 'End Turn'}
            </button>
          </div>
        </div>

        {/* Desktop Bottom-Left: Player Deck + Subtle Non-Blocking Status Hint */}
        <div className="hidden md:flex flex-col items-start gap-1.5 min-w-0">
          <div className="pointer-events-none w-full max-w-[270px] px-2.5 py-0.5 rounded bg-[#14100e]/85 border border-[#5e4a31]/80 text-[10px] font-medium text-[#dfd0b4] truncate shadow">
            {combatLog}
          </div>
          <div ref={playerDeckRef} data-testid="player-deck">
            <DeckPileWidget
              side="player"
              count={grid.playerDeck.length}
              cachedArtMap={cachedArtMap}
              pulse={deckPulse.player}
              scale={settings.deckScale}
            />
          </div>
        </div>

        {/* Bottom-Center: Symmetrical Fanned Player Hand */}
        <div
          ref={handRef}
          data-testid="player-hand"
          className="w-full md:w-auto flex items-end justify-center pb-0.5 min-w-0 overflow-x-auto md:overflow-visible no-scrollbar px-1 md:px-0"
          aria-label={`Player Hand (${grid.playerHand.length} cards)`}
        >
          {grid.playerHand.map((card, idx) => {
            if (introActive) return null;
            const handCount = grid.playerHand.length;
            const { deg, lift } = handFanPose(idx, handCount);
            // Balanced overlap: no crowding for small hands, progressive overlap for large ones.
            const cardOverlap =
              handCount <= 4
                ? '0px'
                : handCount <= 6
                ? 'clamp(-6px, -0.4vw, -2px)'
                : 'clamp(-16px, -1.1vw, -5px)';
            const hKey = `hand-${card.id}-${idx}`;
            const libHandCard = cardFromLibrary(card);
            const handCardCost = getCardSummonPowerCost(
              libHandCard,
              Boolean(settings.allCardsCostOnePower)
            );
            const canDragCard =
              phase === 'player' &&
              handCardCost <= grid.playerPower &&
              !isPaused &&
              !resultSnapshot;
            // Hover styling only during the player's own phase: a stale or resting
            // hover during the enemy turn must never apply the transition class,
            // otherwise any hand re-layout (e.g. the end-of-turn draw) slides cards.
            const isHovered = phase === 'player' && hoveredHandIdx === idx;
            const enlargeMode = settings.handPreviewMode === 'enlarge';

            return (
              <div
                key={hKey}
                data-hand-idx={idx}
                onMouseDown={(e) => beginHandDrag(e, idx, card)}
                onDragStartCapture={(e) => e.preventDefault()}
                className={`shrink-0 hand-card-wrapper ${
                  isHovered ? 'z-50 drop-shadow-[0_18px_26px_rgba(0,0,0,0.82)] hand-card-wrapper--hovered' : 'hover:z-30'
                } ${landedHandCards.has(card) ? 'animate-draw-land' : ''}`}
                style={{
                  marginLeft: idx === 0 ? 0 : cardOverlap,
                  transform: isHovered
                    ? `translateY(-18px) rotate(0deg) scale(${enlargeMode ? 1.02 : settings.smallHoverScale})`
                    : `translateY(${lift}px) rotate(${deg}deg)`,
                  transformOrigin: 'bottom center',
                  transitionDuration: isHovered ? `${settings.smallHoverDurationMs}ms` : undefined,
                  // Hearthstone-style draw: while a card flies in from the
                  // deck, its hand slot stays reserved (layout intact) but
                  // invisible — each card reveals the instant its own flight ends.
                  visibility: flyingDrawCardSet.has(card) ? 'hidden' : undefined,
                }}
              >
                <BattleCardTile
                  card={libHandCard}
                  cachedArtMap={cachedArtMap}
                  variant="hand"
                  powerOverride={settings.allCardsCostOnePower ? 1 : undefined}
                  isPlayable={canDragCard}
                  isSelected={selectedHandIdx === idx}
                  isDragOrigin={dragSource?.type === 'hand' && dragSource.index === idx}
                  isDraggingActive={isDraggingActive}
                  effectOpen={Boolean(effectOpenKeys[hKey])}
                  draggable={false}
                  onDragStart={(e) => {
                    closeHoverImmediately();
                    if (handSmallHoverTimerRef.current !== null) {
                      clearTimeout(handSmallHoverTimerRef.current);
                      handSmallHoverTimerRef.current = null;
                    }
                    setHoveredHandIdx(null);
                    setSelectedAttackerSlot(null);
                    setDragSource({ type: 'hand', index: idx });
                    setSelectedHandIdx(idx);
                    e.dataTransfer.setData(
                      'application/x-abyssal-drag',
                      JSON.stringify({ type: 'hand', index: idx })
                    );
                    e.dataTransfer.setData('text/plain', String(idx));
                    e.dataTransfer.effectAllowed = 'move';
                    setCombatLog('Card prepared for tactical deployment.');
                  }}
                  onDragEnd={() => {
                    setDragSource(null);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    openRightClickPreview({
                      key: hKey,
                      card: cardFromLibrary(card),
                      currentHealth: card.health,
                      maxHealth: card.health,
                      attack: card.attack,
                      label: 'PLAYER HAND',
                      rect,
                    });
                  }}
                  onMouseDown={() => {
                    if (handSmallHoverTimerRef.current !== null) {
                      clearTimeout(handSmallHoverTimerRef.current);
                      handSmallHoverTimerRef.current = null;
                    }
                    setHoveredHandIdx(null);
                    closeHoverImmediately();
                  }}
                  onToggleEffect={() => toggleEffectKey(hKey)}
                  onClick={() => {
                    if (suppressHandClickRef.current) return;
                    handleHandCardClick(idx);
                  }}
                  onDoubleClick={() => {
                    if (suppressHandClickRef.current) return;
                    handleHandCardDoubleClick(idx);
                  }}
                  onHoverStart={(el) => {
                    if (handSmallHoverTimerRef.current !== null) {
                      clearTimeout(handSmallHoverTimerRef.current);
                      handSmallHoverTimerRef.current = null;
                    }
                    if (settings.smallHoverDelayMs <= 0) {
                      setHoveredHandIdx(idx);
                    } else {
                      handSmallHoverTimerRef.current = window.setTimeout(() => {
                        handSmallHoverTimerRef.current = null;
                        setHoveredHandIdx(idx);
                      }, settings.smallHoverDelayMs);
                    }
                    setHoverCardExplain(card.name.toUpperCase());
                    openHoverPreview(
                      {
                        key: hKey,
                        card: cardFromLibrary(card),
                        currentHealth: card.health,
                        maxHealth: card.health,
                        attack: card.attack,
                        source: 'hand',
                        index: idx,
                      },
                      el
                    );
                  }}
                  onHoverEnd={() => {
                    if (handSmallHoverTimerRef.current !== null) {
                      clearTimeout(handSmallHoverTimerRef.current);
                      handSmallHoverTimerRef.current = null;
                    }
                    setHoveredHandIdx((cur) => (cur === idx ? null : cur));
                    setHoverCardExplain(null);
                    scheduleHoverClose(hKey);
                  }}
                  showHoverNameplate={settings.showCardHoverNameplates}
                  enlargeOnHover={settings.handPreviewMode === 'enlarge'}
                  enlargeScale={settings.handEnlargeScale}
                  cardScale={settings.handCardScale}
                  smallHoverScale={settings.smallHoverScale}
                  smallHoverDelayMs={settings.smallHoverDelayMs}
                  smallHoverDurationMs={settings.smallHoverDurationMs}
                  ariaLabel={`Hand card ${card.name} (${handCardCost} Power, ${card.attack} Attack, ${card.health} Health)`}
                />
              </div>
            );
          })}
        </div>

        {/* Desktop Bottom-Right: Power + Summons + End Turn Action Dock & Player Graveyard */}
        <div className="hidden md:flex flex-col items-end gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <span
              data-testid="player-power"
              className="px-2.5 py-0.5 rounded bg-[#0f172a]/90 border border-sky-400/75 text-[10px] font-mono-nums font-bold text-sky-200 whitespace-nowrap flex items-center gap-1 shadow-[0_0_10px_rgba(56,189,248,0.22)]"
              title={`Power: ${formatStatDisplay(grid.playerPower)}/${grid.playerMaxPower} (+${settings.powerPerTurnGrowth ?? 2} Max Power every turn)`}
            >
              <Zap className="w-3 h-3 text-sky-300" />
              Power: {formatStatDisplay(grid.playerPower)}/{grid.playerMaxPower}
              {settings.allCardsCostOnePower && (
                <span className="ml-1 text-[9px] text-amber-300 font-display tracking-wider">
                  [1-PWR]
                </span>
              )}
              {settings.heroesNeverDie && (
                <span
                  className="ml-1 text-[9px] text-emerald-300 font-display tracking-wider border border-emerald-500/40 rounded px-1 py-0.5 bg-emerald-950/60"
                  title={
                    settings.heroesNeverDieScope === 'both'
                      ? 'Both Commanders Immortal (Testing)'
                      : 'Player Commander Immortal (Testing)'
                  }
                >
                  {settings.heroesNeverDieScope === 'both' ? '[IMMORTAL: BOTH]' : '[HERO IMMORTAL]'}
                </span>
              )}
            </span>
            <button
              type="button"
              disabled={phase !== 'player' || isPaused || Boolean(resultSnapshot)}
              onClick={handleEndTurn}
              className="btn-bronze-orange px-3.5 py-1 rounded font-display text-[11px] font-bold tracking-wider text-white cursor-pointer disabled:opacity-45 shrink-0 whitespace-nowrap shadow-lg"
            >
              {phase === 'enemy' ? 'Enemy Acting...' : 'End Turn'}
            </button>
          </div>
          <GraveyardPileWidget
            side="player"
            count={grid.playerGraveyard.length}
            cachedArtMap={cachedArtMap}
            pulse={graveyardPulse.player}
            onClick={() => setInspectGraveyard('player')}
            scale={settings.graveyardScale}
          />
        </div>
      </footer>

      {/* FLOATING 3D HAND CARD — centered under the hidden cursor while dragging */}
      {handDrag && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[70] [transform-style:preserve-3d]"
          style={{
            left: `${handDrag.x}px`,
            top: `${handDrag.y}px`,
            opacity: handDrag.hoverSlot !== null ? 0.88 : 0.96,
            transform: `translate(-50%, -62%) perspective(1100px) rotateX(${
              handDrag.tiltX + 6
            }deg) rotateY(${handDrag.tiltY}deg) translateZ(72px) scale(${
              handDrag.hoverSlot !== null ? 0.98 : 1.05
            })`,
            transition: 'transform 50ms ease-out, opacity 80ms ease-out',
            filter:
              'drop-shadow(0 26px 24px rgba(0,0,0,0.82)) drop-shadow(0 0 22px rgba(253,224,71,0.45))',
            willChange: 'transform',
          }}
        >
          <BattleCardTile
            card={cardFromLibrary(handDrag.card)}
            cachedArtMap={cachedArtMap}
            variant="hand"
            powerOverride={settings.allCardsCostOnePower ? 1 : undefined}
            isPlayable
            cardScale={settings.handCardScale}
          />
        </div>
      )}

      {/* CENTER ARENA UNROLLED SPELL CAST SHOWCASE + 6-FRAME SPELL ANIMATION SHEET */}
      {spellCastShowcase && (() => {
        const castPlayback = resolveCardAbilityPlayback(spellCastShowcase.card);
        return (
          <div
            key={`spell-cast-${spellCastShowcase.token}`}
            data-testid="spell-cast-showcase"
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[68] flex items-center justify-center"
          >
            <div className="relative scale-100 sm:scale-110 max-h-[90vh] drop-shadow-[0_0_38px_rgba(52,211,153,0.55)]">
              <SpellScrollCard
                card={spellCastShowcase.card}
                cachedArtMap={cachedArtMap}
                sizeMode="card"
                effectOpen={false}
                disableClickToggle
              />
              {castPlayback.sequenceId !== 'none' &&
                castPlayback.sequenceId !== SOUL_REAPING_HANDS_ID && (
                <CardAttackSequenceOverlay
                  sequenceId={castPlayback.sequenceId}
                  mode="ability"
                  replayKey={spellCastShowcase.token}
                  speed={castPlayback.speed}
                  smoothness={castPlayback.smoothness}
                  customStripUrl={castPlayback.stripUrl}
                  customFrameCount={castPlayback.frameCount}
                  customGifUrl={castPlayback.gifUrl}
                  boxWidthPct={castPlayback.boxWidthPct}
                  boxHeightPct={castPlayback.boxHeightPct}
                  centerLeftPct={castPlayback.centerLeftPct}
                  centerTopPct={castPlayback.centerTopPct}
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* FLOATING 3D BOARD MONSTER — only for Drag-ability monsters repositioning across player slots */}
      {boardDrag && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[70] [transform-style:preserve-3d]"
          style={{
            left: `${boardDrag.x}px`,
            top: `${boardDrag.y}px`,
            opacity: boardDrag.hoverSlot !== null ? 0.92 : 0.98,
            transform: `translate(-50%, -58%) perspective(1100px) rotateX(${
              boardDrag.tiltX + 6
            }deg) rotateY(${boardDrag.tiltY}deg) translateZ(72px) scale(${
              boardDrag.hoverSlot !== null ? 1.0 : 1.06
            })`,
            transition: 'transform 50ms ease-out, opacity 80ms ease-out',
            filter:
              'drop-shadow(0 26px 24px rgba(0,0,0,0.82)) drop-shadow(0 0 22px rgba(251,191,36,0.5))',
            willChange: 'transform',
          }}
        >
          <BattleCardTile
            card={cardFromLibrary(boardDrag.unit.card)}
            cachedArtMap={cachedArtMap}
            variant="board"
            ownerSide="player"
            currentHealth={boardDrag.unit.currentHealth}
            maxHealth={boardDrag.unit.maxHealth}
            attackOverride={boardDrag.unit.attack}
            cardScale={settings.monsterSlotScale}
          />
        </div>
      )}

      {/* IN-PLACE 3D ZOOMED HOVER CARD PREVIEW (1s hand / 2s field dwell, fade in/out) */}
      {hoverPreview && phase === 'player' && !isPaused && !resultSnapshot &&
        createPortal(
          <div
          data-testid="hover-card-preview"
          onMouseEnter={() => {
            if (hoverCloseTimerRef.current !== null) {
              clearTimeout(hoverCloseTimerRef.current);
              hoverCloseTimerRef.current = null;
            }
            setHoverPreviewVisible(true);
          }}
          onMouseLeave={(e) => {
            // Moving from the preview back onto the card itself should keep it open.
            const r = hoverPreview.rect;
            const insideCard =
              e.clientX >= r.left &&
              e.clientX <= r.left + r.width &&
              e.clientY >= r.top &&
              e.clientY <= r.top + r.height;
            if (!insideCard) scheduleHoverClose(hoverPreview?.key);
          }}
          onClick={handleZoomCardBodyClick}
          onContextMenu={(e) => {
            e.preventDefault();
            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
            openRightClickPreview({
              key: hoverPreview.key,
              card: cardFromLibrary(hoverPreview.card),
              currentHealth: hoverPreview.currentHealth,
              maxHealth: hoverPreview.maxHealth,
              attack: hoverPreview.attack,
              label: hoverPreview.source === 'hand' ? 'PLAYER HAND' : 
                     hoverPreview.source === 'player-board' ? `PLAYER FIELD · SLOT ${hoverPreview.index + 1}` :
                     `ENEMY FIELD · SLOT ${hoverPreview.index + 1}`,
              rect,
            });
          }}
          onMouseDown={(e) => {
            // Start drag from preview for hand cards
            if (hoverPreview.source === 'hand' && e.button === 0) {
              if (phase !== 'player' || isPaused || resultSnapshot) return;
              const card = grid.playerHand[hoverPreview.index];
              if (!card) return;
              beginHandDrag(e, hoverPreview.index, card);
            }
          }}
          draggable={
            hoverPreview.source === 'hand' &&
            phase === 'player' &&
            getCardSummonPowerCost(
              cardFromLibrary(hoverPreview.card),
              Boolean(settings.allCardsCostOnePower)
            ) <= grid.playerPower &&
            !isPaused &&
            !resultSnapshot
          }
          onDragStart={(e) => {
            if (hoverPreview.source !== 'hand') return;
            closeHoverImmediately();
            setHoveredHandIdx(null);
            setSelectedAttackerSlot(null);
            setDragSource({ type: 'hand', index: hoverPreview.index });
            setSelectedHandIdx(hoverPreview.index);
            e.dataTransfer.setData(
              'application/x-abyssal-drag',
              JSON.stringify({ type: 'hand', index: hoverPreview.index })
            );
            e.dataTransfer.setData('text/plain', String(hoverPreview.index));
            e.dataTransfer.effectAllowed = 'move';
            const card = grid.playerHand[hoverPreview.index];
            if (card) {
              setCombatLog('Card prepared for tactical deployment.');
            }
          }}
          onDragEnd={() => {
            setDragSource(null);
          }}
          style={{
            left: `${hoverCenterX}px`,
            top: `${hoverCenterY}px`,
            width: `${hoverCardW}px`,
            height: `${hoverCardH}px`,
            transform: `translate(-50%, -50%) scale(${hoverCardScale})`,
            transformOrigin: 'center center',
            opacity: hoverPreviewVisible ? 1 : 0,
            transition: `opacity ${
              hoverPreviewVisible
                ? hoverPreview.source === 'hand'
                  ? settings.handPreviewFadeInMs
                  : settings.fieldPreviewFadeInMs
                : hoverPreview.source === 'hand'
                ? settings.handPreviewFadeOutMs
                : settings.fieldPreviewFadeOutMs
            }ms ease`,
            pointerEvents: 'auto',
          }}
          className={`fixed z-40 drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)]${
            hoverPreview?.source === 'hand' ? ' cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          <GameCard
            card={cardFromLibrary(hoverPreview.card)}
            cachedArtMap={cachedArtMap}
            currentHealth={hoverPreview.currentHealth}
            maxHealth={hoverPreview.maxHealth}
            attackOverride={hoverPreview.attack}
            powerOverride={
              settings.allCardsCostOnePower && hoverPreview.source === 'hand' ? 1 : undefined
            }
            socketLayout="none"
            subtitleContext={hoverPreview.source === 'hand' ? 'hand' : 'field'}
            enableTilt
            idleBreathe
            compact
            showPowerLabel={
              getCardStyleSpec(cardFromLibrary(hoverPreview.card).cardStyle).layout === 'crest-bar'
            }
            effectOpen={Boolean(effectOpenKeys[hoverPreview.key])}
            onToggleEffect={() => toggleEffectKey(hoverPreview.key)}
          />
          </div>,
          document.body
        )}

      {/* CONCURRENT FLYING CARD DRAW OVERLAYS (deck -> 3D flip arc -> hand) */}
      {drawFlights.map((flight) => (
        <PlayerDrawFlightCard
          key={flight.key}
          entry={flight}
          displayCard={cardFromLibrary(flight.card)}
          cachedArtMap={cachedArtMap}
          cardDrawSpeedMs={settings.cardDrawSpeedMs}
          allCardsCostOnePower={Boolean(settings.allCardsCostOnePower)}
          handCardScale={settings.handCardScale}
          handRef={handRef}
          playerDeckRef={playerDeckRef}
          gridRef={gridRef}
          vfxRef={vfxRef}
          onLanded={handlePlayerDrawLanded}
        />
      ))}

      {/* CONCURRENT ENEMY DRAW FLIGHT OVERLAYS */}
      {enemyDrawFlights.map((flight) => (
        <EnemyDrawFlightCard
          key={flight.key}
          entry={flight}
          cachedArtMap={cachedArtMap}
          cardDrawSpeedMs={settings.cardDrawSpeedMs}
          enemyHandCardScale={settings.enemyHandCardScale}
          enemyHandRef={enemyHandRef}
          enemyDeckRef={enemyDeckRef}
          gridRef={gridRef}
          onFinished={handleEnemyDrawFinished}
        />
      ))}

      {/* CONCURRENT ENEMY SUMMON DRAG FLIGHT OVERLAYS */}
      {enemySummonFlights.map((flight) => (
        <EnemySummonFlightCard
          key={flight.key}
          entry={flight}
          cachedArtMap={cachedArtMap}
          cardDragSpeedMs={settings.cardDragSpeedMs}
          enemyHandCardScale={settings.enemyHandCardScale}
          enemyHandRef={enemyHandRef}
          enemySlotRefs={enemySlotRefs}
          onFinishedRef={handleEnemySummonFinishedRef}
        />
      ))}

      {/* EXTRACT Z3 SUPER POWER HOLD CHARGE & ROCK BARRAGE OVERLAY */}
      {superPowerHold && (() => {
        const fromPos = getSlotCenter('player', superPowerHold.slotIndex);
        let targetEnemyIdx =
          grid.enemyBoard[superPowerHold.slotIndex] &&
          grid.enemyBoard[superPowerHold.slotIndex]!.currentHealth > 0
            ? superPowerHold.slotIndex
            : -1;
        if (targetEnemyIdx === -1) {
          const aliveEnemies = grid.enemyBoard
            .map((u, idx) => (u && u.currentHealth > 0 ? idx : -1))
            .filter((idx) => idx !== -1)
            .sort(
              (a, b) =>
                Math.abs(a - superPowerHold.slotIndex) - Math.abs(b - superPowerHold.slotIndex)
            );
          targetEnemyIdx = aliveEnemies[0] ?? 4;
        }
        const toPos = getSlotCenter('enemy', targetEnemyIdx);
        return (
          <SuperPowerHoldOverlay
            active={!superPowerHold.launching}
            holdMs={superPowerHold.holdMs}
            unitCapMs={superPowerHold.unitCapMs}
            effectiveMaxHoldMs={superPowerHold.effectiveMaxHoldMs}
            launching={superPowerHold.launching}
            launchProgress={superPowerHold.launchProgress}
            fromPos={fromPos}
            toPos={toPos}
            casterName={superPowerHold.casterName}
            baseDamage={superPowerHold.baseDamage}
            casterAttack={superPowerHold.casterAttack}
            heroUrl={superPowerHold.z3HeroOverride?.url ?? null}
            heroCenterXPct={superPowerHold.z3HeroOverride?.centerXPct ?? null}
            heroHandXPct={superPowerHold.z3HeroOverride?.handXPct ?? null}
            heroHandYPct={superPowerHold.z3HeroOverride?.handYPct ?? null}
            introStripUrl={superPowerHold.z3HeroOverride?.introStripUrl ?? null}
            introFrameCount={superPowerHold.z3HeroOverride?.introFrameCount}
            introHoldFrameIndex={superPowerHold.z3HeroOverride?.introHoldFrameIndex}
            rocksStripUrl={superPowerHold.z3HeroOverride?.rocksStripUrl ?? null}
            rocksFrameCount={superPowerHold.z3HeroOverride?.rocksFrameCount}
            themeVariant={superPowerHold.z3HeroOverride?.themeVariant}
            chargeStyle={superPowerHold.z3HeroOverride?.chargeStyle}
          />
        );
      })()}

      {/* CAMPAIGN DIALOGUE KIT BANNER OVERLAY */}
      {activeDialogue && !introActive && !resultSnapshot && activeDialogue.lines[activeDialogue.lineIndex] && (
        <div
          className="fixed inset-0 z-[65] flex items-end justify-center px-4 pb-8 sm:pb-12 transition-colors duration-200"
          style={{
            backgroundColor: `rgba(5, 6, 10, ${Math.max(
              0,
              Math.min(0.95, settings.dialogueBackdropOpacity ?? 0.35)
            )})`,
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Campaign Dialogue"
        >
          <CampaignDialogueBanner
            line={activeDialogue.lines[activeDialogue.lineIndex]}
            lineIndex={activeDialogue.lineIndex}
            totalLines={activeDialogue.lines.length}
            allCards={allCards}
            cachedArtMap={cachedArtMap}
            dialogueSpeed={settings.dialogueSpeed ?? 'normal'}
            onPrevious={() => {
              const prevIdx = activeDialogue.lineIndex - 1;
              if (prevIdx < 0) return;
              const prevLine = activeDialogue.lines[prevIdx];
              setActiveDialogue((prev) =>
                prev && prev.lineIndex > 0
                  ? { ...prev, lineIndex: prev.lineIndex - 1 }
                  : prev
              );
              if (prevLine?.summonOnShow) {
                applyDialogueLineSummon(prevLine);
              }
            }}
            onAdvance={() => {
              if (activeDialogue.lineIndex + 1 < activeDialogue.lines.length) {
                const nextIdx = activeDialogue.lineIndex + 1;
                const nextLine = activeDialogue.lines[nextIdx];
                setActiveDialogue((prev) =>
                  prev ? { ...prev, lineIndex: prev.lineIndex + 1 } : prev
                );
                if (nextLine?.summonOnShow) {
                  applyDialogueLineSummon(nextLine);
                }
              } else {
                if (activeDialogue.pendingVictorySnap) {
                  setResultSnapshot(activeDialogue.pendingVictorySnap);
                }
                const finishedTrigger = activeDialogue.trigger;
                setActiveDialogue(null);
                finalizeEmptyIntroAfterDialogue(finishedTrigger);
                setIsPaused(false);
              }
            }}
            onSkip={() => {
              if (activeDialogue.pendingVictorySnap) {
                setResultSnapshot(activeDialogue.pendingVictorySnap);
              }
              const skippedTrigger = activeDialogue.trigger;
              setActiveDialogue(null);
              finalizeEmptyIntroAfterDialogue(skippedTrigger);
              setIsPaused(false);
            }}
          />
        </div>
      )}

      {/* PAUSE MODAL */}
      {isPaused && !resultSnapshot && !introActive && !activeDialogue && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
          aria-label="Battle Paused"
        >
          <div className="fantasy-panel rounded-xl p-6 w-full max-w-sm max-h-[90dvh] overflow-y-auto text-center space-y-5">
            <h2 className="font-display text-2xl font-bold tracking-widest text-[#f3cf88]">
              PAUSED
            </h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsPaused(false);
                }}
                className="w-full btn-bronze-orange py-2.5 rounded-lg font-display text-sm font-bold tracking-wider text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Battle
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  resetMatch();
                }}
                className="w-full btn-bronze-gold py-2.5 rounded-lg font-display text-sm font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Match
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  void toggleFullscreen();
                }}
                className="w-full btn-bronze-stone py-2.5 rounded-lg font-display text-sm font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExitToMenu();
                }}
                className="w-full btn-bronze-stone py-2.5 rounded-lg font-display text-sm font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                {exitButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT MODAL */}
      {resultSnapshot && campaignStageLabel && resultSnapshot.victory && !exitingToCampaign && (
        <div
          data-testid="campaign-victory-summary-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#05060a]/88 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Victory"
        >
          <div className="relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[#b78b46] bg-gradient-to-b from-[#1d1510] via-[#120d0b] to-[#090707] p-5 sm:p-7 text-center shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_46px_rgba(245,158,11,0.24)] space-y-5">
            {/* Dark Fantasy Crest Header */}
            <div className="space-y-2 border-b border-[#5b4328]/70 pb-4">
              <div className="flex items-center justify-center gap-3">
                <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-amber-400/80" />
                <Trophy className="w-10 h-10 text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.75)]" />
                <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-amber-400/80" />
              </div>
              <div className="text-[11px] font-display font-bold tracking-[0.22em] text-[#e5cfa0]">
                {campaignStageLabel}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.18em] text-transparent bg-clip-text bg-gradient-to-b from-[#fef08a] via-[#f59e0b] to-[#b45309]">
                VICTORY
              </h2>
              {campaignRewardSummary && (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/55 bg-[#22180e] px-4 py-1.5 text-xs font-bold text-amber-200 shadow-inner">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{campaignRewardSummary}</span>
                </div>
              )}
            </div>

            {/* 3 Dark-Fantasy Battle Honors Showcase Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
              {/* 1. Winner Hero */}
              <div className="rounded-xl border-2 border-amber-400/75 bg-gradient-to-b from-[#231910] to-[#120d09] p-3.5 flex flex-col items-center text-center gap-2 shadow-[0_12px_28px_rgba(0,0,0,0.7)]">
                <div className="flex items-center gap-1.5 text-[10px] font-display font-extrabold tracking-[0.16em] text-amber-300">
                  <Crown className="w-3.5 h-3.5" />
                  WINNER HERO
                </div>
                {victoryHighlights?.winnerHeroCard ? (
                  <>
                    <div className="w-24 h-28 rounded-lg overflow-hidden border-2 border-amber-300/80 bg-[#080a0e] shadow-[0_0_20px_rgba(251,191,36,0.3)]">
                      <FantasyArt
                        artKey={victoryHighlights.winnerHeroCard.artKey}
                        customArtUrl={victoryHighlights.winnerHeroCard.customArtUrl}
                        cachedArtMap={cachedArtMap}
                        alt={victoryHighlights.winnerHeroCard.name}
                        artScale={victoryHighlights.winnerHeroCard.artScale}
                        artPanX={victoryHighlights.winnerHeroCard.artPanX}
                        artPanY={victoryHighlights.winnerHeroCard.artPanY}
                      />
                    </div>
                    <div className="font-display text-sm font-extrabold text-[#f7e7c2] leading-tight">
                      {victoryHighlights.winnerHeroCard.name}
                    </div>
                    <div className="text-[11px] font-mono-nums text-[#d6c4a4]">
                      ATK {victoryHighlights.winnerHeroCard.attack} · HP{' '}
                      {victoryHighlights.winnerHeroCard.health}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#9e8f77] py-8">Commander Victorious</div>
                )}
              </div>

              {/* 2. Killing Card (Card that defeated the enemy) */}
              <div className="rounded-xl border-2 border-rose-500/70 bg-gradient-to-b from-[#251216] to-[#12090b] p-3.5 flex flex-col items-center text-center gap-2 shadow-[0_12px_28px_rgba(0,0,0,0.7)]">
                <div className="flex items-center gap-1.5 text-[10px] font-display font-extrabold tracking-[0.16em] text-rose-300">
                  <Swords className="w-3.5 h-3.5" />
                  KILLING BLOW CARD
                </div>
                {victoryHighlights?.killingCard ? (
                  <>
                    <div className="w-24 h-28 rounded-lg overflow-hidden border-2 border-rose-400/80 bg-[#080a0e] shadow-[0_0_20px_rgba(244,63,94,0.3)]">
                      <FantasyArt
                        artKey={victoryHighlights.killingCard.artKey}
                        customArtUrl={victoryHighlights.killingCard.customArtUrl}
                        cachedArtMap={cachedArtMap}
                        alt={victoryHighlights.killingCard.name}
                        artScale={victoryHighlights.killingCard.artScale}
                        artPanX={victoryHighlights.killingCard.artPanX}
                        artPanY={victoryHighlights.killingCard.artPanY}
                      />
                    </div>
                    <div className="font-display text-sm font-extrabold text-rose-100 leading-tight">
                      {victoryHighlights.killingCard.name}
                    </div>
                    <div className="text-[11px] font-mono-nums font-bold text-rose-300">
                      FINAL STRIKE · {victoryHighlights.killingDamage} DMG
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#9e8f77] py-8">Decisive Final Strike</div>
                )}
              </div>

              {/* 3. Most Damaged Card */}
              {(() => {
                const topCard =
                  victoryHighlights?.topDamageDealtCard ?? victoryHighlights?.mostDamagedCard ?? null;
                const takenCard = victoryHighlights?.mostDamagedCard ?? null;
                const showTakenPrimary = !victoryHighlights?.topDamageDealtCard && Boolean(takenCard);
                const displayCard = showTakenPrimary ? takenCard : topCard;
                return (
                  <div className="rounded-xl border-2 border-sky-400/65 bg-gradient-to-b from-[#121c27] to-[#0a0f15] p-3.5 flex flex-col items-center text-center gap-2 shadow-[0_12px_28px_rgba(0,0,0,0.7)]">
                    <div className="flex items-center gap-1.5 text-[10px] font-display font-extrabold tracking-[0.16em] text-sky-300">
                      <Flame className="w-3.5 h-3.5" />
                      MOST DAMAGED CARD
                    </div>
                    {displayCard ? (
                      <>
                        <div className="w-24 h-28 rounded-lg overflow-hidden border-2 border-sky-300/80 bg-[#080a0e] shadow-[0_0_20px_rgba(56,189,248,0.28)]">
                          <FantasyArt
                            artKey={displayCard.artKey}
                            customArtUrl={displayCard.customArtUrl}
                            cachedArtMap={cachedArtMap}
                            alt={displayCard.name}
                            artScale={displayCard.artScale}
                            artPanX={displayCard.artPanX}
                            artPanY={displayCard.artPanY}
                          />
                        </div>
                        <div className="font-display text-sm font-extrabold text-sky-100 leading-tight">
                          {displayCard.name}
                        </div>
                        <div className="text-[11px] font-mono-nums font-bold text-sky-300">
                          {showTakenPrimary
                            ? `${victoryHighlights?.mostDamageTaken ?? 0} DMG TAKEN`
                            : `${victoryHighlights?.topDamageDealt ?? 0} TOTAL DMG DEALT`}
                        </div>
                        {!showTakenPrimary && takenCard && (victoryHighlights?.mostDamageTaken ?? 0) > 0 && (
                          <div className="text-[10px] font-mono-nums text-[#b5c2cf]">
                            Most Hit: {takenCard.name} ({victoryHighlights?.mostDamageTaken} HP)
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-[#9e8f77] py-8">No Damage Recorded</div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Compact Match Metrics Row */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="fantasy-inset rounded-lg py-2 px-2">
                <div className="text-[9px] font-display text-[#b8aa93]">TURNS</div>
                <div className="font-mono-nums text-base font-bold text-[#f3ead8]">
                  {resultSnapshot.turns}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg py-2 px-2">
                <div className="text-[9px] font-display text-[#b8aa93]">DAMAGE DEALT</div>
                <div className="font-mono-nums text-base font-bold text-amber-300">
                  {resultSnapshot.totalDamageDealt}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg py-2 px-2">
                <div className="text-[9px] font-display text-[#b8aa93]">SUMMONED</div>
                <div className="font-mono-nums text-base font-bold text-sky-300">
                  {resultSnapshot.unitsSummoned}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg py-2 px-2">
                <div className="text-[9px] font-display text-[#b8aa93]">FOES SLAIN</div>
                <div className="font-mono-nums text-base font-bold text-emerald-300">
                  {resultSnapshot.enemiesDefeated}
                </div>
              </div>
            </div>

            {/* Continue Directly to Campaign Map + Optional Packs Shortcut */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                data-start="true"
                data-testid="victory-continue-to-campaign-btn"
                onClick={handleSmoothExitToCampaign}
                className="flex-1 btn-bronze-orange py-3.5 px-5 rounded-lg font-display text-sm font-extrabold tracking-[0.14em] text-white cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.4)]"
              >
                CONTINUE TO CAMPAIGN MAP
              </button>
              {onOpenCampaignPacks && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenCampaignPacks();
                  }}
                  className="btn-bronze-stone py-3 px-4 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
                >
                  Open Reward Pack
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {resultSnapshot && (!campaignStageLabel || !resultSnapshot.victory) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
          role="dialog"
          aria-modal="true"
          aria-label={resultSnapshot.victory ? 'Victory' : 'Defeat'}
        >
          <div className="fantasy-panel rounded-xl p-7 w-full max-w-md text-center space-y-5">
            <div className="flex justify-center">
              {resultSnapshot.victory ? (
                <Trophy className="w-12 h-12 text-amber-300" />
              ) : (
                <Skull className="w-12 h-12 text-rose-400" />
              )}
            </div>

            <div>
              {campaignStageLabel && (
                <div className="text-[11px] font-display font-bold tracking-[0.18em] text-[#d6c29d] mb-1">
                  {campaignStageLabel}
                </div>
              )}
              <h2
                className={`font-display text-3xl font-extrabold tracking-widest ${
                  resultSnapshot.victory ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {resultSnapshot.victory ? 'VICTORY' : 'DEFEATED'}
              </h2>
            </div>

            {campaignStageLabel && resultSnapshot.victory && campaignRewardSummary && (
              <div className="rounded-lg border border-amber-400/50 bg-[#1c150e] px-4 py-3 text-xs font-semibold text-amber-200">
                {campaignRewardSummary}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="fantasy-inset rounded-lg p-3">
                <div className="text-[10px] font-display text-[#b8aa93]">TURNS</div>
                <div className="font-mono-nums text-xl font-bold text-[#f3ead8]">
                  {resultSnapshot.turns}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg p-3">
                <div className="text-[10px] font-display text-[#b8aa93]">DAMAGE DEALT</div>
                <div className="font-mono-nums text-xl font-bold text-amber-300">
                  {resultSnapshot.totalDamageDealt}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg p-3">
                <div className="text-[10px] font-display text-[#b8aa93]">SUMMONED</div>
                <div className="font-mono-nums text-xl font-bold text-sky-300">
                  {resultSnapshot.unitsSummoned}
                </div>
              </div>
              <div className="fantasy-inset rounded-lg p-3">
                <div className="text-[10px] font-display text-[#b8aa93]">FOES DEFEATED</div>
                <div className="font-mono-nums text-xl font-bold text-emerald-300">
                  {resultSnapshot.enemiesDefeated}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  soundEngine.playClick();
                  resetMatch();
                }}
                className="flex-1 btn-bronze-orange py-3 rounded-lg font-display text-sm font-bold tracking-wider text-white cursor-pointer flex items-center justify-center gap-2"
              >
                <Swords className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={handleSmoothExitToCampaign}
                className="flex-1 btn-bronze-stone py-3 rounded-lg font-display text-sm font-bold tracking-wider cursor-pointer"
              >
                {exitButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* GRAVEYARD INSPECTOR MODAL */}
      {inspectGraveyard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82"
          role="dialog"
          aria-modal="true"
          aria-label={`${inspectGraveyard === 'enemy' ? 'Enemy' : 'Player'} Graveyard`}
        >
          <div className="fantasy-panel rounded-xl p-5 sm:p-6 w-full max-w-2xl max-h-[85dvh] overflow-y-auto space-y-4 text-[#f3ead8]">
            <div className="flex items-center justify-between gap-3 border-b border-[#5b472f] pb-3">
              <div className="flex items-center gap-2.5">
                <Skull className="w-5 h-5 text-purple-300" />
                <h2 className="font-display text-lg font-bold tracking-wider text-[#f3cf88]">
                  {inspectGraveyard === 'enemy' ? 'ENEMY GRAVEYARD' : 'PLAYER GRAVEYARD'} (
                  {(inspectGraveyard === 'enemy'
                    ? grid.enemyGraveyard
                    : grid.playerGraveyard
                  ).length}
                  )
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setInspectGraveyard(null);
                }}
                aria-label="Close graveyard"
                className="w-8 h-8 rounded flex items-center justify-center bg-[#2a211b] border border-[#8e6e43] text-amber-100 hover:border-amber-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(inspectGraveyard === 'enemy' ? grid.enemyGraveyard : grid.playerGraveyard).length ===
            0 ? (
              <div className="fantasy-inset rounded-lg py-10 px-4 text-center text-sm text-[#b8aa93]">
                No fallen cards rest in this Graveyard yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 justify-items-center">
                {(inspectGraveyard === 'enemy' ? grid.enemyGraveyard : grid.playerGraveyard).map(
                  (c, idx) => (
                    <div key={`gy-${inspectGraveyard}-${c.id}-${idx}`} className="pointer-events-none">
                      <BattleCardTile
                        card={cardFromLibrary(c)}
                        cachedArtMap={cachedArtMap}
                        variant="hand"
                        cardScale={settings.handCardScale}
                      />
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RIGHT-CLICK CARD PREVIEW — enlarged in place, following the source card */}
      {inspectedCardPreview && (() => {
        const previewCardData = cardFromLibrary(inspectedCardPreview.card);
        const previewPosition = computeZoomPreviewPosition(
          {
            key: inspectedCardPreview.key,
            card: previewCardData,
            currentHealth: inspectedCardPreview.currentHealth,
            maxHealth: inspectedCardPreview.maxHealth,
            attack: inspectedCardPreview.attack,
            source: 'player-board',
            index: 0,
            rect: inspectedCardPreview.rect,
          },
          settings.rightClickPreviewScale,
          settings.previewPositionMode
        );

        // Render directly under body and scale around the exact viewport center.
        // This prevents app/arena transforms and size changes from shifting the
        // right-click preview toward the upper-left.
        return createPortal(
          <div
            data-testid="right-click-card-preview"
            role="dialog"
            aria-modal="true"
            aria-label={`Card Preview: ${previewCardData.name}`}
            onClick={() => setInspectedCardPreview(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setInspectedCardPreview(null);
            }}
            className="fixed inset-0 z-[100] cursor-pointer pointer-events-auto"
            style={{ background: 'rgba(0,0,0,0.28)' }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute animate-scale-in"
              style={{
                left: `${previewPosition.centerX}px`,
                top: `${previewPosition.centerY}px`,
                width: `${previewPosition.cardW}px`,
                height: `${previewPosition.cardH}px`,
                transform:
                  `translate(-50%, -50%) scale(${previewPosition.scale}) perspective(920px) rotateX(-5deg) rotateY(7deg) translateZ(24px)`,
                transformOrigin: 'center center',
                filter: 'drop-shadow(0 26px 44px rgba(0,0,0,0.88))',
              }}
            >
              <GameCard
                card={previewCardData}
                cachedArtMap={cachedArtMap}
                currentHealth={inspectedCardPreview.currentHealth}
                maxHealth={inspectedCardPreview.maxHealth}
                attackOverride={inspectedCardPreview.attack}
                powerOverride={
                  settings.allCardsCostOnePower && inspectedCardPreview.label === 'PLAYER HAND'
                    ? 1
                    : undefined
                }
                socketLayout="none"
                subtitleContext={inspectedCardPreview.label === 'PLAYER HAND' ? 'hand' : 'field'}
                enableTilt
                idleBreathe
                compact
                showPowerLabel
                effectOpen={Boolean(effectOpenKeys[inspectedCardPreview.key])}
                onToggleEffect={() => toggleEffectKey(inspectedCardPreview.key)}
              />
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
};
