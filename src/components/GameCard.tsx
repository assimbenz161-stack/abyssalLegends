import React, { useEffect, useRef, useState } from 'react';
import { Shield, Flame, Skull, Biohazard, Zap } from 'lucide-react';
import type { CardData, HeroFieldConfig, RarityTier, StatusState } from '../types/game';
import { FantasyArt } from './FantasyArt';
import { SpellScrollCard } from './SpellScrollCard';
import {
  CrestButtonEmblem,
  ElementEmblem,
  PowerBadgeVisual,
  PowerSocketIcon,
  RarityGemIcon,
} from './PowerSocketIcon';
import { AttackStatIcon, HealthStatIcon } from './StatIcon';
import { soundEngine } from '../audio/soundEngine';
import { renderEffectText } from '../utils/effectTextRenderer';
import {
  getCardFrameSpec,
  getCardStyleSpec,
  getRarityButtonColors,
} from '../game/cardForgeStyles';
import { CardFrameOrnament } from './CardFrameOrnament';
import { formatStatDisplay } from '../game/cardLogic';
import { useCardDisplaySettings } from './CardDisplaySettingsContext';
import {
  isRarityEffectButtonDisabled,
  shouldShowCardSubtitle,
  type CardSubtitleContext,
} from '../game/displaySettings';
import {
  isCardHero,
  resolveHeroEffectiveAttack,
  shouldDisplayHeroAttack,
} from '../game/heroLogic';

export type SocketLayoutMode = 'none' | 'bottom' | 'left' | 'right';

interface GameCardProps {
  card: CardData;
  cachedArtMap?: Record<string, string>;
  currentHealth?: number;
  maxHealth?: number;
  attackOverride?: number;
  powerOverride?: number;
  statuses?: StatusState;
  usedSocketIndices?: number[];
  socketCooldowns?: Record<number, number>;
  chargingSocketIndex?: number | null;
  socketLayout?: SocketLayoutMode;
  interactiveSockets?: boolean;
  showSocketTooltips?: boolean;
  socketsDisabled?: boolean;
  onSocketClick?: (socketIndex: number) => void;
  socketRefs?: React.MutableRefObject<(HTMLElement | null)[]>;
  cardRef?: React.Ref<HTMLDivElement>;
  effectOpen?: boolean;
  onToggleEffect?: () => void;
  /**
   * Hand/field origin for the subtitle display option (Options → Disable subtitle).
   * 'preview' (default) hides the subtitle only when disabled in both hand and field.
   */
  subtitleContext?: CardSubtitleContext;
  compact?: boolean;
  animState?: 'idle' | 'hit' | 'lunge-right' | 'lunge-left';
  entranceKey?: string | number;
  enableTilt?: boolean;
  idleBreathe?: boolean;
  isActiveTurn?: boolean;
  /** Show the "POWER:" label inside the badge (right-click inspect view only). */
  showPowerLabel?: boolean;
  /** Subtle ambient glow behind the card in Card Forge Live Preview. */
  previewHalo?: boolean;
  /** Apply card.cardScale multiplier to the card container (default true). */
  applyCardScale?: boolean;
  className?: string;
}

// Every rarity shares one neutral grey frame — rarity is shown by the gem, not by frame color.
const GREY_FRAME = {
  border: '#8b8f96',
  glow: 'rgba(148, 163, 184, 0.28)',
  badgeBg: '#3f444b',
  labelColor: '#d3d7dc',
};

const RARITY_STYLES: Record<
  RarityTier,
  { border: string; glow: string; badgeBg: string; labelColor: string }
> = {
  COMMON: { ...GREY_FRAME },
  UNCOMMON: { ...GREY_FRAME },
  RARE: { ...GREY_FRAME },
  EPIC: { ...GREY_FRAME },
  LEGENDARY: { ...GREY_FRAME },
};

export const GameCard: React.FC<GameCardProps> = ({
  card,
  cachedArtMap,
  currentHealth,
  maxHealth,
  attackOverride,
  powerOverride,
  statuses,
  usedSocketIndices = [],
  socketCooldowns = {},
  chargingSocketIndex = null,
  socketLayout = 'none',
  interactiveSockets = false,
  showSocketTooltips = false,
  socketsDisabled = false,
  onSocketClick,
  socketRefs,
  cardRef,
  effectOpen: controlledEffectOpen,
  onToggleEffect,
  subtitleContext = 'preview',
  compact = false,
  animState = 'idle',
  entranceKey,
  enableTilt = true,
  idleBreathe = false,
  isActiveTurn = false,
  showPowerLabel = false,
  previewHalo = false,
  applyCardScale = true,
  className = '',
}) => {
  const [internalEffectOpen, setInternalEffectOpen] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });

  const displaySettings = useCardDisplaySettings();
  const rarityEffectDisabled = isRarityEffectButtonDisabled(displaySettings);
  const showSubtitle = shouldShowCardSubtitle(displaySettings, subtitleContext);

  const isEffectOpen =
    (controlledEffectOpen !== undefined ? controlledEffectOpen : internalEffectOpen) &&
    !rarityEffectDisabled;

  const handleToggleEffect = () => {
    if (rarityEffectDisabled) return;
    soundEngine.playCardOverlay();
    if (onToggleEffect) {
      onToggleEffect();
    } else {
      setInternalEffectOpen((prev) => !prev);
    }
  };

  // Tilt perf: cache the frame rect (never layout-read per mousemove) and
  // coalesce mousemove bursts into one rAF state write, skipping writes when
  // the tilt barely changed. Unthrottled, this re-rendered the whole preview
  // card on every mousemove — visible lag over auras/sequences after abilities.
  const tiltRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const pendingTiltRef = useRef<{ rx: number; ry: number; sx: number; sy: number } | null>(null);

  useEffect(() => {
    return () => {
      if (tiltRafRef.current !== null) cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
      pendingTiltRef.current = null;
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt) return;
    let rect = tiltRectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      const live = e.currentTarget.getBoundingClientRect();
      if (live.width <= 0 || live.height <= 0) return;
      rect = { left: live.left, top: live.top, width: live.width, height: live.height };
      tiltRectRef.current = rect;
    }
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pendingTiltRef.current = {
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 12,
      sx: px * 100,
      sy: py * 100,
    };
    if (tiltRafRef.current === null) {
      tiltRafRef.current = requestAnimationFrame(() => {
        tiltRafRef.current = null;
        const next = pendingTiltRef.current;
        if (!next) return;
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
  };

  const handleMouseLeave = () => {
    if (!enableTilt) return;
    tiltRectRef.current = null;
    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    pendingTiltRef.current = null;
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  const cardIsHeroIdentity = isCardHero(card, {
    heroNames: [...displaySettings.heroNames],
    ...(displaySettings.heroCardIds !== undefined
      ? { heroCardIds: [...displaySettings.heroCardIds] }
      : {}),
  } as HeroFieldConfig);
  const displayHealth = currentHealth !== undefined ? currentHealth : card.health;
  const displayMaxHealth = maxHealth !== undefined ? maxHealth : card.health;
  const applyLegacyNoAttack =
    !displaySettings.heroOverridesEnabled && Boolean(displaySettings.heroNoAttack) && cardIsHeroIdentity;
  const displayAttack =
    attackOverride !== undefined
      ? applyLegacyNoAttack
        ? 0
        : Math.max(0, attackOverride)
      : applyLegacyNoAttack
      ? resolveHeroEffectiveAttack(card.attack, { heroNoAttack: true })
      : card.attack;
  const showHeroAttack = shouldDisplayHeroAttack(displayAttack, applyLegacyNoAttack);
  const attackLabel = formatStatDisplay(displayAttack);
  const healthLabel = formatStatDisplay(displayHealth);
  const isDamaged = displayHealth < displayMaxHealth;
  const isCritical = displayHealth > 0 && displayHealth <= displayMaxHealth * 0.3;

  const rStyle = RARITY_STYLES[card.rarity];
  const frameSpec = getCardFrameSpec(card.cardFrame);
  const styleSpec = getCardStyleSpec(card.cardStyle);
  const rarityTheme = getRarityButtonColors(card.rarity);
  const hasCustomFrame = Boolean(card.cardFrame && card.cardFrame !== 'default');
  const isCrestStyle = styleSpec.layout === 'crest-bar';
  const isIroncladStyle = card.cardStyle === 'ironclad-steel';
  const isEmberfangStyle = card.cardStyle === 'emberfang-charcoal';
  const isFrostveilStyle = card.cardStyle === 'frostveil-glacial';
  const isVoltreaverStyle = card.cardStyle === 'voltreaver-storm';
  const isTerrabaneStyle = card.cardStyle === 'terrabane-monolith';
  const isBlightfangStyle = card.cardStyle === 'blightfang-venom';
  const isDawnbladeStyle = card.cardStyle === 'dawnblade-radiant';
  const isDuskweaverStyle = card.cardStyle === 'duskweaver-astral';
  const isCrimsonhornStyle = card.cardStyle === 'crimsonhorn-bloodiron';
  const isTidemirStyle = card.cardStyle === 'tidemir-depths';
  const isZephyraStyle = card.cardStyle === 'zephyra-tempest';
  const isGravehowlStyle = card.cardStyle === 'gravehowl-nether';
  const isIronvowStyle = card.cardStyle === 'ironvow-steelforge';
  const isPyresoulStyle = card.cardStyle === 'pyresoul-solstice';
  const isDrakosStyle = card.cardStyle === 'drakos-inferno';
  const isValorisStyle = card.cardStyle === 'valoris-solstice';
  const isUmbrisStyle = card.cardStyle === 'umbris-void';
  const isSylphoraStyle = card.cardStyle === 'sylphora-glade';
  const isVorgrimStyle = card.cardStyle === 'vorgrim-necropolis';
  const isAstralonStyle = card.cardStyle === 'astralon-starforge';
  const isMalakorStyle = card.cardStyle === 'malakor-caldera';
  const isNyxarisStyle = card.cardStyle === 'nyxaris-umbra';
  const isThornguardStyle = card.cardStyle === 'thornguard-grove';
  const isKryovexStyle = card.cardStyle === 'kryovex-citadel';
  const isAureliusStyle = card.cardStyle === 'aurelius-sanctum';
  const isVoltcaliberStyle = card.cardStyle === 'voltcaliber-foundry';
  const isVeilwingStyle = card.cardStyle === 'veilwing-shroud';
  const isCindermawStyle = card.cardStyle === 'cindermaw-furnace';
  const isBasaltionStyle = card.cardStyle === 'basaltion-monolith';
  const isSolarionStyle = card.cardStyle === 'solarion-aegis';
  const isPlaguebornStyle = card.cardStyle === 'plagueborn-vial';
  const isRiftwardenStyle = card.cardStyle === 'riftwarden-chronos';
  const isGlaciermawStyle = card.cardStyle === 'glaciermaw-permafrost';
  const isMorgathaStyle = card.cardStyle === 'morgatha-gravebinder';
  const isKenjiraStyle = card.cardStyle === 'kenjira-thunderblade';
  const isThalassorStyle = card.cardStyle === 'thalassor-abyss';
  const isVesperionStyle = card.cardStyle === 'vesperion-crimson';
  const isKairozenStyle = card.cardStyle === 'kairozen-sunfist';
  const isUrsarionStyle = card.cardStyle === 'ursarion-wildwood';
  const isRavennaStyle = card.cardStyle === 'ravenna-gale';
  const isLuminaraStyle = card.cardStyle === 'luminara-lantern';
  const isVantaStyle = card.cardStyle === 'vanta-emberhunt';
  const isChelonarStyle = card.cardStyle === 'chelonar-tideback';
  const isKitsaraStyle = card.cardStyle === 'kitsara-stormtails';
  const isArachneaStyle = card.cardStyle === 'arachnea-voidwidow';
  const isCelestaraStyle = card.cardStyle === 'celestara-dawnstar';
  const isHalvorStyle = card.cardStyle === 'halvor-emberfrost';
  const isSekharaStyle = card.cardStyle === 'sekhara-sunstone';
  const isMyceliaStyle = card.cardStyle === 'mycelia-sporelight';
  const isNepharaStyle = card.cardStyle === 'nephara-cloudback';
  const isGorokanStyle = card.cardStyle === 'gorokan-irononi';
  const isNerionStyle = card.cardStyle === 'nerion-trenchborn';
  const isValseiraStyle = card.cardStyle === 'valseira-clockwork';
  const isUrosStyle = card.cardStyle === 'uros-ouroboros';
  const isSomniaStyle = card.cardStyle === 'somnia-dreamwarden';
  const isAntlerjackStyle = card.cardStyle === 'antlerjack-dustbowl';
  const isKarkinosStyle = card.cardStyle === 'karkinos-bastion';
  const isLilithraStyle = card.cardStyle === 'lilithra-hexheart';
  const isVexholdStyle = card.cardStyle === 'vexhold-hollowplate';
  const isZafiraStyle = card.cardStyle === 'zafira-sirocco';
  const isElkarionStyle = card.cardStyle === 'elkarion-heartwood';
  const isBristlebackStyle = card.cardStyle === 'bristleback-ironhide';
  const isNoctuaStyle = card.cardStyle === 'noctua-moonmoth';
  const isLokomarStyle = card.cardStyle === 'lokomar-steamforge';
  const isAerissaStyle = card.cardStyle === 'aerissa-tempestalon';
  const isPetrissStyle = card.cardStyle === 'petriss-stonegaze';
  const isMedusaraStyle = card.cardStyle === 'medusara-gorgon';
  const isKhimaraStyle = card.cardStyle === 'khimara-triad';
  const isAlarionStyle = card.cardStyle === 'alarion-stormmane';
  const isVektisStyle = card.cardStyle === 'vektis-voidscythe';
  const isPrismalStyle = card.cardStyle === 'prismal-prism';
  const isNixStyle = card.cardStyle === 'nix-voidpanther';
  const isBorinStyle = card.cardStyle === 'borin-emberforge';
  const isAelianaStyle = card.cardStyle === 'aeliana-thornwood';
  const isMalacharStyle = card.cardStyle === 'malachar-hexblood';
  const isIgnissaStyle = card.cardStyle === 'ignissa-magmaheart';
  const hasCustomCrestButton = Boolean(card.crestButton && card.crestButton !== 'default');
  const elementLine =
    card.secondaryElement && card.secondaryElement !== card.element
      ? `${card.element} / ${card.secondaryElement}`
      : card.element;
  const trimmedClass = card.classification?.trim();
  const subtitleLine =
    (isIroncladStyle ||
      isEmberfangStyle ||
      isFrostveilStyle ||
      isVoltreaverStyle ||
      isTerrabaneStyle ||
      isBlightfangStyle ||
      isDawnbladeStyle ||
      isDuskweaverStyle ||
      isCrimsonhornStyle ||
      isTidemirStyle ||
      isZephyraStyle ||
      isGravehowlStyle ||
      isIronvowStyle ||
      isPyresoulStyle ||
      isDrakosStyle ||
      isValorisStyle ||
      isUmbrisStyle ||
      isSylphoraStyle ||
      isVorgrimStyle ||
      isAstralonStyle ||
      isMalakorStyle ||
      isNyxarisStyle ||
      isThornguardStyle ||
      isKryovexStyle ||
      isAureliusStyle ||
      isVoltcaliberStyle ||
      isVeilwingStyle ||
      isCindermawStyle ||
      isBasaltionStyle ||
      isSolarionStyle ||
      isPlaguebornStyle ||
      isRiftwardenStyle ||
      isGlaciermawStyle ||
      isMorgathaStyle ||
      isKenjiraStyle ||
      isThalassorStyle ||
      isVesperionStyle ||
      isKairozenStyle ||
      isUrsarionStyle ||
      isRavennaStyle ||
      isLuminaraStyle ||
      isVantaStyle ||
      isChelonarStyle ||
      isKitsaraStyle ||
      isArachneaStyle ||
      isCelestaraStyle ||
      isHalvorStyle ||
      isSekharaStyle ||
      isMyceliaStyle ||
      isNepharaStyle ||
      isGorokanStyle ||
      isChelonarStyle ||
      isNerionStyle ||
      isValseiraStyle ||
      isUrosStyle ||
      isSomniaStyle ||
      isAntlerjackStyle ||
      isKarkinosStyle ||
      isLilithraStyle ||
      isVexholdStyle ||
      isZafiraStyle ||
      isElkarionStyle ||
      isChelonarStyle ||
      isBristlebackStyle ||
      isNoctuaStyle ||
      isLokomarStyle ||
      isAerissaStyle ||
      isPetrissStyle ||
      isMedusaraStyle ||
      isKhimaraStyle ||
      isAlarionStyle ||
      isVektisStyle ||
      isPrismalStyle ||
      isNixStyle ||
      isBorinStyle ||
      isAelianaStyle ||
      isMalacharStyle ||
      isIgnissaStyle ||
      isChelonarStyle) &&
    trimmedClass
      ? trimmedClass.toUpperCase()
      : trimmedClass && trimmedClass.toUpperCase() !== elementLine.toUpperCase()
      ? `${trimmedClass.toUpperCase()} · ${elementLine}`
      : elementLine;

  const animClass =
    animState === 'hit'
      ? 'animate-card-hit'
      : animState === 'lunge-right'
      ? 'animate-lunge-right'
      : animState === 'lunge-left'
      ? 'animate-lunge-left'
      : '';

  const cardWidth = compact
    ? 'w-[220px] sm:w-[228px]'
    : 'w-[238px] sm:w-[280px] lg:w-[304px]';
  const artHeight = compact
    ? 'h-[182px] sm:h-[190px]'
    : 'h-[164px] sm:h-[222px] lg:h-[250px]';
  const typeWidthFactor = Math.max(
    0.25,
    Math.min(3.0, (card.typeWidth ?? card.typeScale ?? 100) / 100)
  );
  const typeHeightFactor = Math.max(
    0.25,
    Math.min(3.0, (card.typeHeight ?? card.typeScale ?? 100) / 100)
  );
  const typeOffsetX = Math.max(-40, Math.min(40, card.typeOffsetX ?? 0));
  const typeOffsetY = Math.max(-40, Math.min(40, card.typeOffsetY ?? 0));
  const cardWidthFactor = applyCardScale
    ? Math.max(0.5, Math.min(2.0, (card.cardWidth ?? card.cardScale ?? 100) / 100))
    : 1;
  const cardHeightFactor = applyCardScale
    ? Math.max(0.5, Math.min(2.0, (card.cardHeight ?? card.cardScale ?? 100) / 100))
    : 1;
  const hasCustomCardSize = cardWidthFactor !== 1 || cardHeightFactor !== 1;
  const useExplicitDimensions = compact || hasCustomCardSize;
  const baseCardW = compact ? 228 : 304;
  const baseCardH = compact ? 316 : 408;
  const resolvedCardW = Math.round(baseCardW * cardWidthFactor);
  const resolvedCardH = Math.round(baseCardH * cardHeightFactor);
  const emblemBasePx = isCrestStyle ? (compact ? 28 : 32) : compact ? 20 : 28;
  const headerHeightPx = compact ? 46 : 54;
  const attackSizeFactor = Math.max(0.6, Math.min(1.6, (card.attackSize ?? 100) / 100));
  const attackOffsetX = Math.max(-24, Math.min(24, card.attackOffsetX ?? 0));
  const attackOffsetY = Math.max(-24, Math.min(24, card.attackOffsetY ?? 0));
  const healthSizeFactor = Math.max(0.6, Math.min(1.6, (card.healthSize ?? 100) / 100));
  const healthOffsetX = Math.max(-24, Math.min(24, card.healthOffsetX ?? 0));
  const healthOffsetY = Math.max(-24, Math.min(24, card.healthOffsetY ?? 0));
  const atkLenScale = attackLabel.length >= 6 ? 0.8 : attackLabel.length >= 5 ? 0.88 : 1;
  const hpLenScale = healthLabel.length >= 6 ? 0.8 : healthLabel.length >= 5 ? 0.88 : 1;
  const attackIconPx = Math.max(9, Math.round((compact ? 14 : 16) * attackSizeFactor));
  const healthIconPx = Math.max(9, Math.round((compact ? 14 : 16) * healthSizeFactor));
  const attackTextPx = Math.max(9, Math.round((compact ? 13 : 16) * attackSizeFactor * atkLenScale));
  const healthTextPx = Math.max(9, Math.round((compact ? 13 : 16) * healthSizeFactor * hpLenScale));
  const classicAttackTextPx = Math.max(10, Math.round((compact ? 14 : 17) * attackSizeFactor * atkLenScale));
  const classicHealthTextPx = Math.max(10, Math.round((compact ? 14 : 17) * healthSizeFactor * hpLenScale));

  const renderSockets = (orientation: 'vertical' | 'horizontal') => {
    const isVert = orientation === 'vertical';
    const tooltipSide =
      socketLayout === 'left' ? 'left' : socketLayout === 'right' ? 'right' : 'top';

    return (
      <div
        className={`flex ${
          isVert ? 'flex-col gap-2.5 py-2' : 'flex-row gap-2.5 justify-center pt-2.5'
        } items-center z-30`}
      >
        {card.sockets.slice(0, 5).map((socketId, idx) => (
          <PowerSocketIcon
            key={`${card.id}-sock-${idx}-${socketId}`}
            socketId={socketId}
            size={compact ? 'sm' : 'md'}
            used={usedSocketIndices.includes(idx)}
            cooldownTurns={socketCooldowns[idx] ?? 0}
            charging={chargingSocketIndex === idx}
            disabled={socketsDisabled}
            interactive={interactiveSockets}
            showTooltip={showSocketTooltips}
            tooltipSide={tooltipSide}
            onClick={() => onSocketClick?.(idx)}
            buttonRef={(el) => {
              if (socketRefs) {
                socketRefs.current[idx] = el;
              }
            }}
          />
        ))}
      </div>
    );
  };

  if (card.cardType === 'spell') {
    return (
      <div
        className={`relative inline-flex items-center transition-transform duration-150 ease-out ${animClass} ${className}`}
      >
        <div
          key={entranceKey}
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className={`group relative flex flex-col items-center ${
            entranceKey !== undefined ? 'animate-card-slam' : ''
          }`}
          style={{
            transform: tilt.active
              ? `perspective(920px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.015)`
              : 'perspective(920px) rotateX(0deg) rotateY(0deg)',
          }}
        >
          {previewHalo && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 rounded-[26px] blur-xl opacity-75 -z-10"
              style={{
                background:
                  'radial-gradient(circle at 50% 55%, rgba(16, 185, 129, 0.34) 0%, transparent 72%)',
              }}
            />
          )}
          <SpellScrollCard
            card={card}
            cachedArtMap={cachedArtMap}
            powerOverride={powerOverride}
            sizeMode={compact ? 'compact' : 'card'}
            effectOpen={controlledEffectOpen !== undefined ? isEffectOpen : undefined}
            onToggleEffect={onToggleEffect ? handleToggleEffect : undefined}
            showNameFooterWhenClosed={Boolean(card.spellScrollConfig?.showClosedTitle)}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center transition-transform duration-150 ease-out ${animClass} ${className}`}
    >
      {/* Left-edge sockets (used when card is on the RIGHT side in battle) */}
      {socketLayout === 'left' && (
        <div className="-mr-3 pr-1 z-30">{renderSockets('vertical')}</div>
      )}

      <div
        key={entranceKey}
        className={`flex flex-col items-center ${entranceKey !== undefined ? 'animate-card-slam' : ''}`}
      >
        {/* Optional soft ambient backlight behind preview card (does not tint the steel frame) */}
        {previewHalo && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-5 rounded-[26px] blur-xl opacity-75 -z-10"
            style={{
              background: `radial-gradient(circle at 50% 55%, ${frameSpec.previewHalo} 0%, transparent 72%)`,
            }}
          />
        )}

        {/* Main Ornate Card Frame with 3D Tilt & Specular Parallax */}
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className={`relative ${useExplicitDimensions ? '' : cardWidth} p-[6px] select-none transition-transform duration-150 ease-out`}
          style={{
            borderRadius: styleSpec.outerBorderRadius,
            ...(useExplicitDimensions
              ? { width: `${resolvedCardW}px`, height: `${resolvedCardH}px` }
              : {}),
            transform: tilt.active
              ? `perspective(920px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.015)`
              : 'perspective(920px) rotateX(0deg) rotateY(0deg)',
            background: hasCustomFrame
              ? frameSpec.outerBg
              : 'linear-gradient(165deg, #52565e 0%, #23252a 48%, #3c4047 100%)',
            border: `2.5px solid ${hasCustomFrame ? frameSpec.borderColor : rStyle.border}`,
            boxShadow: isActiveTurn
              ? `0 0 28px rgba(226, 232, 240, 0.35), 0 20px 44px rgba(0,0,0,0.9)`
              : hasCustomFrame
              ? frameSpec.glowShadow
              : `0 0 16px ${rStyle.glow}, 0 14px 34px rgba(0,0,0,0.84)`,
          }}
        >
          {/* Specular Parallax Sheen on Hover */}
          {tilt.active && (
            <div
              className="pointer-events-none absolute inset-0 z-30"
              style={{
                borderRadius: styleSpec.innerBorderRadius,
                background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,244,214,0.18) 0%, transparent 58%)`,
              }}
            />
          )}

          {/* Impact Hit Flash Overlay */}
          {animState === 'hit' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[12px] z-30 animate-hit-flash bg-gradient-to-b from-white/75 via-rose-500/65 to-red-700/75"
            />
          )}

          {/* Sculpted Metallic Architectural Frame Ornamentation (Diamonds, Peaks, Corner Caps) */}
          <CardFrameOrnament frameId={card.cardFrame} compact={compact} />

          {/* Inner Recessed Dark Frame */}
          <div
            className={`relative overflow-hidden bg-[#121317] border ${
              useExplicitDimensions ? 'h-full flex flex-col' : ''
            }`}
            style={{
              borderRadius: styleSpec.innerBorderRadius,
              borderColor: hasCustomFrame ? frameSpec.innerBorderColor : '#555a63',
            }}
          >
            {/* Top Header Bar: Fixed-dimension Element spacer + Name/Element + Top-Right POWER Circle */}
            <div
              className="relative flex items-center justify-between gap-2 px-2.5 border-b shrink-0"
              style={{
                height: `${headerHeightPx}px`,
                background: styleSpec.headerBg,
                borderColor: hasCustomFrame ? frameSpec.innerBorderColor : styleSpec.footerBorder,
              }}
            >
              {isCrestStyle ? (
                <div className={`flex items-center gap-2 min-w-0 flex-1 ${compact ? 'pr-11' : 'pr-13'}`}>
                  <div
                    aria-hidden="true"
                    className="shrink-0"
                    style={{ width: `${emblemBasePx}px`, height: `${emblemBasePx}px` }}
                  />
                  <div className="min-w-0 flex-1 text-center">
                    <div
                      className={`font-display font-bold tracking-wide truncate leading-tight ${
                        compact ? 'text-[10.5px]' : 'text-[12px] sm:text-[13.5px] lg:text-[14.5px]'
                      }`}
                      style={{ color: card.nameColor || styleSpec.titleColor }}
                    >
                      {card.name}
                    </div>
                    {showSubtitle && (
                      <div
                        className="text-[8px] font-semibold tracking-[0.12em] truncate leading-tight mt-0.5"
                        style={{ color: card.classificationColor || styleSpec.sublineColor }}
                      >
                        {subtitleLine}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className={`flex items-center gap-1.5 min-w-0 flex-1 ${compact ? 'pr-12' : 'pr-14'}`}>
                  <div
                    aria-hidden="true"
                    className="shrink-0"
                    style={{ width: `${emblemBasePx}px`, height: `${emblemBasePx}px` }}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-display font-bold tracking-wide truncate leading-tight ${
                        compact ? 'text-[10.5px]' : 'text-[11.5px] sm:text-[13px] lg:text-[14px]'
                      }`}
                      style={{ color: card.nameColor || styleSpec.titleColor }}
                    >
                      {card.name}
                    </div>
                    {showSubtitle && (
                      <div
                        className="text-[9.5px] font-semibold tracking-wider truncate leading-tight mt-0.5"
                        style={{ color: card.classificationColor || styleSpec.sublineColor }}
                      >
                        {subtitleLine}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Center Artwork Frame */}
            <div
              className={`relative w-full ${
                useExplicitDimensions ? 'flex-1 min-h-[72px]' : artHeight
              } bg-[#0b0d12] overflow-hidden`}
              style={{
                ...(styleSpec.artBorderRadius ? { borderRadius: styleSpec.artBorderRadius } : {}),
                ...(styleSpec.artClipPath ? { clipPath: styleSpec.artClipPath } : {}),
              }}
            >
              <FantasyArt
                artKey={card.artKey}
                customArtUrl={card.customArtUrl}
                cachedArtMap={cachedArtMap}
                alt={`${card.name} dark fantasy illustration`}
                className={idleBreathe ? 'animate-card-breathe' : ''}
                artScale={card.artScale}
                artPanX={card.artPanX}
                artPanY={card.artPanY}
              />

              {/* Subtle inner vignette */}
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(0,0,0,0.75)]" />

              {(card.rarity === 'LEGENDARY' || card.rarity === 'EPIC' || card.rarity === 'RARE') && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-10 animate-foil-glint z-10"
                  style={{
                    background:
                      'linear-gradient(105deg, transparent 36%, rgba(255,235,175,0.14) 50%, transparent 64%)',
                  }}
                />
              )}

              {/* Persistent Overcharge Electric Aura */}
              {statuses && statuses.haste > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 border-2 border-amber-300/60 shadow-[inset_0_0_18px_rgba(250,204,21,0.3)]"
                />
              )}

              {/* Live Active Combat Status Chips (if in battle) */}
              {statuses && (
                <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap gap-1 z-20">
                  {statuses.armor > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-400/80 text-[10px] font-mono-nums font-bold text-sky-200">
                      <Shield className="w-3 h-3 text-sky-300" />
                      {statuses.armor}
                      {statuses.reflectRatio > 0 ? ' · 30%R' : ''}
                    </span>
                  )}
                  {statuses.burn > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-orange-950/90 border border-orange-400/70 text-[10px] font-mono-nums font-bold text-orange-200">
                      <Flame className="w-3 h-3 text-orange-400" />
                      {statuses.burn} ({statuses.burnTurns}T)
                    </span>
                  )}
                  {statuses.poison > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/70 text-[10px] font-mono-nums font-bold text-emerald-200">
                      <Biohazard className="w-3 h-3 text-emerald-400" />
                      {statuses.poison} ({statuses.poisonTurns}T)
                    </span>
                  )}
                  {statuses.curse > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-950/90 border border-purple-400/70 text-[10px] font-mono-nums font-bold text-purple-200">
                      <Skull className="w-3 h-3 text-purple-300" />
                      HEX -25%
                    </span>
                  )}
                  {statuses.haste > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/70 text-[10px] font-mono-nums font-bold text-amber-200">
                      <Zap className="w-3 h-3 text-amber-300" />
                      +{statuses.haste}%
                    </span>
                  )}
                </div>
              )}

              {/* Semi-Transparent CARD EFFECT OVERLAY toggled by clicking the Rarity Icon */}
              {isEffectOpen && (
                <div
                  className={`absolute inset-x-2.5 ${
                    compact ? 'bottom-1 px-2.5 py-2' : 'bottom-2.5 px-3.5 py-3'
                  } rounded-lg z-20 border border-amber-400/75 shadow-[0_8px_24px_rgba(0,0,0,0.9)]`}
                  style={{ background: 'rgba(18, 15, 19, 0.86)' }}
                >
                  <div
                    className={`${
                      compact ? 'text-[10px]' : 'text-[11px]'
                    } font-display font-bold tracking-wider text-center mb-0.5`}
                    style={{ color: rarityTheme.textColor }}
                  >
                    CARD EFFECT [{card.rarity}]:
                  </div>
                  <div
                    className={`${
                      compact ? 'text-[10.5px]' : 'text-[11.5px]'
                    } leading-snug text-[#f5efe2] text-center whitespace-pre-line`}
                  >
                    {card.effectText?.trim() ? (
                      renderEffectText(card.effectText)
                    ) : (
                      <span className="text-[#a89b84] italic">No card effect.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Stat Bar: 3-Column Grid (ATTACK | Clickable RARITY ICON | HEALTH) */}
            {isCrestStyle ? (
              <>
                <div
                  className={`relative grid grid-cols-[1fr_auto_1fr] items-center border-t shrink-0 ${
                    compact ? 'gap-1 px-1.5 py-1.5' : 'gap-1.5 px-2.5 sm:px-3 py-1.5'
                  }`}
                  style={{
                    background: styleSpec.footerBg,
                    borderColor: hasCustomFrame ? frameSpec.innerBorderColor : styleSpec.footerBorder,
                  }}
                >
                  {showHeroAttack ? (
                    <div
                      className={`relative flex items-center justify-self-start min-w-0 ${
                        compact ? 'gap-1' : 'gap-1.5'
                      } ${
                        styleSpec.statWellStyle === 'pill'
                          ? `${compact ? 'px-1.5' : 'px-2'} py-0.5 rounded-full border border-[#4c515c] bg-[#14161b]`
                          : styleSpec.statWellStyle === 'chamfered'
                          ? `${compact ? 'px-1.5' : 'px-2'} py-0.5 border border-[#4c515c] bg-[#14161b]`
                          : ''
                      }`}
                      style={{
                        ...(styleSpec.statWellStyle === 'chamfered'
                          ? {
                              clipPath:
                                'polygon(5px 0%, 100% 0%, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0% 100%, 0% 5px)',
                            }
                          : {}),
                        ...(attackOffsetX !== 0 || attackOffsetY !== 0
                          ? {
                              transform: `translate(${attackOffsetX}px, ${attackOffsetY}px)`,
                              zIndex: 20,
                            }
                          : {}),
                      }}
                    >
                      <AttackStatIcon
                        icon={card.attackIcon}
                        color={card.attackIconColor}
                        sizePx={attackIconPx}
                      />
                      <div
                        className="font-display font-bold tabular-nums whitespace-nowrap leading-none"
                        style={{
                          fontSize: `${attackTextPx}px`,
                          color: card.attackColor || '#ffffff',
                        }}
                      >
                        {attackLabel}
                      </div>
                    </div>
                  ) : (
                    <div className="justify-self-start min-w-0" />
                  )}

                  {/* Beveled Rarity Crest or Custom Sculpted Crest Button */}
                  {hasCustomCrestButton && card.crestButton ? (
                    <button
                      type="button"
                      disabled={rarityEffectDisabled}
                      onClick={handleToggleEffect}
                      aria-expanded={isEffectOpen}
                      aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                      title={rarityEffectDisabled ? 'Effect button disabled in Options (search: rarity)' : 'Click to toggle Card Effect Overlay'}
                      className="justify-self-center group relative z-10 inline-flex items-center justify-center p-0.5 cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
                    >
                      <CrestButtonEmblem
                        crestButton={card.crestButton}
                        rarity={card.rarity}
                        sizePx={compact ? 26 : 32}
                      />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={rarityEffectDisabled}
                      onClick={handleToggleEffect}
                      aria-expanded={isEffectOpen}
                      aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                      title={rarityEffectDisabled ? 'Effect button disabled in Options (search: rarity)' : 'Click to toggle Card Effect Overlay'}
                      className="justify-self-center group relative z-10 inline-flex items-center justify-center transition-all duration-150 cursor-pointer hover:scale-[1.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
                      style={{
                        clipPath: styleSpec.crestClipPath,
                        borderRadius: styleSpec.crestBorderRadius,
                        background: rarityTheme.outerBg,
                        padding: '1.5px',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 -z-10"
                        style={{
                          boxShadow: rarityTheme.hoverGlow,
                          borderRadius: styleSpec.crestBorderRadius ?? '8px',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                        style={{
                          background: rarityTheme.outerHoverBg,
                          borderRadius: styleSpec.crestBorderRadius,
                        }}
                      />
                      <span
                        className={`relative inline-flex items-center justify-center py-0.5 overflow-hidden ${
                          compact ? 'px-2' : 'px-2.5'
                        }`}
                        style={{
                          clipPath: styleSpec.crestClipPath,
                          borderRadius: styleSpec.crestBorderRadius,
                          background: rarityTheme.innerBg,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                          style={{
                            background: rarityTheme.innerHoverBg,
                            borderRadius: styleSpec.crestBorderRadius,
                          }}
                        />
                        <span
                          className={`relative font-display font-bold leading-none whitespace-nowrap transition-all duration-150 group-hover:brightness-125 ${
                            compact
                              ? 'text-[7.5px] tracking-[0.06em]'
                              : 'text-[8px] sm:text-[8.5px] tracking-[0.09em]'
                          }`}
                          style={{ color: rarityTheme.textColor }}
                        >
                          {card.rarity}
                        </span>
                      </span>
                    </button>
                  )}

                  <div
                    className={`relative flex items-center justify-self-end text-right min-w-0 ${
                      compact ? 'gap-1' : 'gap-1.5'
                    } ${
                      styleSpec.statWellStyle === 'pill'
                        ? `${compact ? 'px-1.5' : 'px-2'} py-0.5 rounded-full border border-[#4c515c] bg-[#14161b]`
                        : styleSpec.statWellStyle === 'chamfered'
                        ? `${compact ? 'px-1.5' : 'px-2'} py-0.5 border border-[#4c515c] bg-[#14161b]`
                        : ''
                    }`}
                    style={{
                      ...(styleSpec.statWellStyle === 'chamfered'
                        ? {
                            clipPath:
                              'polygon(0% 0%, calc(100% - 5px) 0%, 100% 5px, 100% 100%, 5px 100%, 0% calc(100% - 5px))',
                          }
                        : {}),
                      ...(healthOffsetX !== 0 || healthOffsetY !== 0
                        ? {
                            transform: `translate(${healthOffsetX}px, ${healthOffsetY}px)`,
                            zIndex: 20,
                          }
                        : {}),
                    }}
                  >
                    <div
                      className={`font-display font-bold tabular-nums whitespace-nowrap leading-none ${
                        isCritical
                          ? 'text-red-400'
                          : isDamaged
                          ? 'text-amber-300'
                          : ''
                      }`}
                      style={{
                        fontSize: `${healthTextPx}px`,
                        ...(isCritical || isDamaged
                          ? {}
                          : { color: card.healthColor || '#ffffff' }),
                      }}
                    >
                      {healthLabel}
                    </div>
                    <HealthStatIcon
                      icon={card.healthIcon}
                      color={card.healthIconColor}
                      sizePx={healthIconPx}
                      isCritical={isCritical}
                    />
                  </div>
                </div>

                {card.subtitle && showSubtitle && (
                  <div
                    className="px-2.5 py-1 border-t text-center truncate text-[10px] italic tracking-wide shrink-0"
                    style={{
                      background: styleSpec.subtitleBg,
                      borderColor: styleSpec.subtitleBorder,
                      color: styleSpec.subtitleTextColor,
                    }}
                  >
                    {card.subtitle}
                  </div>
                )}
              </>
            ) : (
              <>
                <div
                  className={`relative grid grid-cols-[1fr_auto_1fr] items-center border-t shrink-0 ${
                    compact ? 'gap-1 px-1.5 py-2' : 'gap-1.5 px-2.5 sm:px-3 py-2'
                  }`}
                  style={{
                    background: styleSpec.footerBg,
                    borderColor: hasCustomFrame ? frameSpec.innerBorderColor : styleSpec.footerBorder,
                  }}
                >
                  {/* Bottom-Left: ATTACK (hidden cleanly when Hero has 0 attack / unarmed) */}
                  {showHeroAttack ? (
                    <div
                      className="relative flex items-center gap-1.5 justify-self-start min-w-0"
                      style={
                        attackOffsetX !== 0 || attackOffsetY !== 0
                          ? {
                              transform: `translate(${attackOffsetX}px, ${attackOffsetY}px)`,
                              zIndex: 20,
                            }
                          : undefined
                      }
                    >
                      <AttackStatIcon
                        icon={card.attackIcon}
                        color={card.attackIconColor}
                        sizePx={attackIconPx}
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-[8px] font-semibold tracking-normal leading-none ${
                            isFrostveilStyle || isVoltreaverStyle || isTidemirStyle || isAstralonStyle || isKryovexStyle || isVoltcaliberStyle || isRiftwardenStyle || isGlaciermawStyle || isKenjiraStyle || isThalassorStyle || isChelonarStyle || isKitsaraStyle || isNepharaStyle || isNerionStyle || isKarkinosStyle || isAerissaStyle || isAlarionStyle
                              ? 'text-sky-200/85'
                              : isZephyraStyle || isSylphoraStyle || isRavennaStyle || isZafiraStyle
                              ? 'text-teal-200/85'
                              : isGravehowlStyle || isDuskweaverStyle || isUmbrisStyle || isNyxarisStyle || isVeilwingStyle || isMorgathaStyle || isArachneaStyle || isValseiraStyle || isVexholdStyle || isNoctuaStyle || isMedusaraStyle || isVektisStyle
                              ? 'text-violet-200/85'
                              : isIronvowStyle || isValorisStyle || isAureliusStyle || isBasaltionStyle || isSolarionStyle || isKairozenStyle || isLuminaraStyle || isCelestaraStyle || isSekharaStyle || isSomniaStyle || isPrismalStyle
                              ? 'text-amber-200/90'
                              : isPyresoulStyle || isDrakosStyle || isMalakorStyle || isCindermawStyle || isVantaStyle || isHalvorStyle || isGorokanStyle || isAntlerjackStyle || isLokomarStyle || isKhimaraStyle || isBorinStyle || isIgnissaStyle
                              ? 'text-orange-200/90'
                              : isBlightfangStyle || isVorgrimStyle || isThornguardStyle || isPlaguebornStyle || isUrsarionStyle || isMyceliaStyle || isUrosStyle || isElkarionStyle || isBristlebackStyle || isPetrissStyle || isAelianaStyle
                              ? 'text-emerald-200/85'
                              : isCrimsonhornStyle || isVesperionStyle || isLilithraStyle || isMalacharStyle
                              ? 'text-rose-200/85'
                              : isIroncladStyle
                              ? 'text-slate-300/90'
                              : 'text-amber-200/80'
                          }`}
                        >
                          ATTACK:
                        </div>
                        <div
                          className="font-display font-bold tabular-nums whitespace-nowrap leading-tight"
                          style={{
                            fontSize: `${classicAttackTextPx}px`,
                            color: card.attackColor || '#ffffff',
                          }}
                        >
                          {attackLabel}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="justify-self-start min-w-0" />
                  )}

                  {/* Bottom-Center: Custom Crest Button or Clickable Small Rarity Gem */}
                  {hasCustomCrestButton && card.crestButton ? (
                    <button
                      type="button"
                      disabled={rarityEffectDisabled}
                      onClick={handleToggleEffect}
                      aria-expanded={isEffectOpen}
                      aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                      title={rarityEffectDisabled ? 'Effect button disabled in Options (search: rarity)' : 'Click to toggle Card Effect Overlay'}
                      className="justify-self-center group relative z-10 inline-flex items-center justify-center p-0.5 cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
                    >
                      <CrestButtonEmblem
                        crestButton={card.crestButton}
                        rarity={card.rarity}
                        sizePx={compact ? 30 : 38}
                      />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={rarityEffectDisabled}
                      onClick={handleToggleEffect}
                      aria-expanded={isEffectOpen}
                      aria-label={`Toggle ${card.name} ${card.rarity} effect overlay`}
                      title={rarityEffectDisabled ? 'Effect button disabled in Options (search: rarity)' : 'Click to toggle Card Effect Overlay'}
                      className="justify-self-center group relative z-10 flex flex-col items-center justify-center px-1.5 sm:px-2 py-0.5 rounded-md border hover:scale-[1.05] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
                      style={{
                        borderColor: rarityTheme.border,
                        background: rarityTheme.tileBg,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-150 border"
                        style={{
                          borderColor: rarityTheme.hoverBorder,
                          background: rarityTheme.tileHoverBg,
                          boxShadow: rarityTheme.hoverGlow,
                        }}
                      />
                      <div className="relative">
                        <RarityGemIcon rarity={card.rarity} />
                      </div>
                      <span
                        className="relative text-[7px] sm:text-[7.5px] font-display font-bold tracking-wider leading-none mt-0.5 whitespace-nowrap group-hover:brightness-125 transition-all"
                        style={{ color: rarityTheme.textColor }}
                      >
                        {card.rarity}
                      </span>
                    </button>
                  )}

                  {/* Bottom-Right: HEALTH (0-1000) */}
                  <div
                    className="relative flex items-center gap-1.5 justify-self-end text-right min-w-0"
                    style={
                      healthOffsetX !== 0 || healthOffsetY !== 0
                        ? {
                            transform: `translate(${healthOffsetX}px, ${healthOffsetY}px)`,
                            zIndex: 20,
                          }
                        : undefined
                    }
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[8px] font-semibold tracking-normal leading-none ${
                          isFrostveilStyle || isVoltreaverStyle || isTidemirStyle || isAstralonStyle || isKryovexStyle || isVoltcaliberStyle || isRiftwardenStyle || isGlaciermawStyle || isKenjiraStyle || isThalassorStyle || isChelonarStyle || isKitsaraStyle || isNepharaStyle || isNerionStyle || isKarkinosStyle || isAerissaStyle || isAlarionStyle
                            ? 'text-sky-200/85'
                            : isZephyraStyle || isSylphoraStyle || isRavennaStyle || isZafiraStyle
                            ? 'text-teal-200/85'
                            : isGravehowlStyle || isDuskweaverStyle || isUmbrisStyle || isNyxarisStyle || isVeilwingStyle || isMorgathaStyle || isArachneaStyle || isValseiraStyle || isVexholdStyle || isNoctuaStyle || isMedusaraStyle || isVektisStyle
                            ? 'text-violet-200/85'
                            : isIronvowStyle || isValorisStyle || isAureliusStyle || isBasaltionStyle || isSolarionStyle || isKairozenStyle || isLuminaraStyle || isCelestaraStyle || isSekharaStyle || isSomniaStyle || isPrismalStyle
                            ? 'text-amber-200/90'
                            : isPyresoulStyle || isDrakosStyle || isMalakorStyle || isCindermawStyle || isVantaStyle || isHalvorStyle || isGorokanStyle || isAntlerjackStyle || isLokomarStyle || isKhimaraStyle || isBorinStyle || isIgnissaStyle
                            ? 'text-orange-200/90'
                            : isBlightfangStyle || isVorgrimStyle || isThornguardStyle || isPlaguebornStyle || isUrsarionStyle || isMyceliaStyle || isUrosStyle || isElkarionStyle || isBristlebackStyle || isPetrissStyle || isAelianaStyle
                            ? 'text-emerald-200/85'
                            : isCrimsonhornStyle || isVesperionStyle || isLilithraStyle || isMalacharStyle
                            ? 'text-rose-200/85'
                            : isIroncladStyle
                            ? 'text-slate-300/90'
                            : 'text-amber-200/80'
                        }`}
                      >
                        HEALTH:
                      </div>
                      <div
                        className={`font-display font-bold tabular-nums whitespace-nowrap leading-tight ${
                          isCritical
                            ? 'text-red-400'
                            : isDamaged
                            ? 'text-amber-300'
                            : ''
                        }`}
                        style={{
                          fontSize: `${classicHealthTextPx}px`,
                          ...(isCritical || isDamaged
                            ? {}
                            : { color: card.healthColor || '#ffffff' }),
                        }}
                      >
                        {healthLabel}
                      </div>
                    </div>
                    <HealthStatIcon
                      icon={card.healthIcon}
                      color={card.healthIconColor}
                      sizePx={healthIconPx}
                      isCritical={isCritical}
                    />
                  </div>
                </div>

                {card.subtitle && showSubtitle && (
                  <div
                    className="px-2.5 py-1 border-t text-center truncate text-[10px] italic tracking-wide shrink-0"
                    style={{
                      background: styleSpec.subtitleBg,
                      borderColor: styleSpec.subtitleBorder,
                      color: styleSpec.subtitleTextColor,
                    }}
                  >
                    {card.subtitle}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Top-Left Element Emblem — isolated outside inner frame with custom position offsets */}
          <div
            className="pointer-events-none absolute z-40 flex items-center justify-center"
            style={{
              left: `${17 + emblemBasePx / 2 + typeOffsetX}px`,
              top: `${7 + headerHeightPx / 2 + typeOffsetY}px`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <ElementEmblem
              element={card.element}
              secondaryElement={card.secondaryElement}
              shape={card.typeShape}
              scaleX={typeWidthFactor}
              scaleY={typeHeightFactor}
              sizePx={emblemBasePx}
            />
          </div>

          {/* Top-Right POWER Badge (0-100) — outside the inner frame so sculpted shapes are never clipped */}
          <div
            className="pointer-events-none absolute z-40 flex flex-col items-center"
            style={{
              top: 'calc(4px + var(--power-badge-offset-y, 0px))',
              right: 'calc(7px + var(--power-badge-offset-x, 0px))',
            }}
          >
            <PowerBadgeVisual
              powerStyle={card.powerStyle}
              value={powerOverride ?? card.power}
              showLabel={showPowerLabel || isCrestStyle}
              useCssVars
              compact={compact}
            />
          </div>
        </div>

        {/* Bottom Sockets (used in Tutorial / Inspection / Library) */}
        {socketLayout === 'bottom' && renderSockets('horizontal')}
      </div>

      {/* Right-edge sockets (used when card is on the LEFT side in battle) */}
      {socketLayout === 'right' && (
        <div className="-ml-3 pl-1 z-20">{renderSockets('vertical')}</div>
      )}
    </div>
  );
};
