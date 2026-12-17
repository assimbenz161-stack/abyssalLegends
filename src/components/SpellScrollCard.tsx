import React, { useId, useState } from 'react';
import type {
  CardData,
  ElementType,
  RarityTier,
  SpellPortraitFrameStyle,
  SpellScrollConfig,
} from '../types/game';
import { FantasyArt } from './FantasyArt';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { renderEffectText } from '../utils/effectTextRenderer';
import { formatStatDisplay } from '../game/cardLogic';
import { useCardDisplaySettings } from './CardDisplaySettingsContext';

export interface SpellScrollTheme {
  orbTint: string;
  gemGlow: string;
  auraGlow: string;
  ribbonAccent: string;
}

export const DEFAULT_SPELL_SCROLL_CONFIG: Required<SpellScrollConfig> = {
  showClosedTitle: false,
  bannerScale: 100,
  bannerCurve: 0,
  bannerTiltDeg: 0,
  bannerOffsetY: 0,
  bannerLetterSpacing: 0.1,
  bannerColor: 'bone',
  portraitWidthPct: 70.5,
  portraitHeightPct: 74.5,
  portraitOffsetX: 0,
  portraitOffsetY: 0,
  portraitFrameStyle: 'none',
  portraitBorderPx: 0,
  portraitRadiusPx: 0,
  scrollFrameScaleX: 100,
  scrollFrameScaleY: 100,
  bottomBarThickness: 100,
  bottomBarOffsetY: 0,
};

export function resolveSpellScrollConfig(
  cfg?: SpellScrollConfig
): Required<SpellScrollConfig> {
  return {
    showClosedTitle: cfg?.showClosedTitle ?? DEFAULT_SPELL_SCROLL_CONFIG.showClosedTitle,
    bannerScale: cfg?.bannerScale ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerScale,
    bannerCurve: cfg?.bannerCurve ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerCurve,
    bannerTiltDeg: cfg?.bannerTiltDeg ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerTiltDeg,
    bannerOffsetY: cfg?.bannerOffsetY ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerOffsetY,
    bannerLetterSpacing:
      cfg?.bannerLetterSpacing ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerLetterSpacing,
    bannerColor: cfg?.bannerColor ?? DEFAULT_SPELL_SCROLL_CONFIG.bannerColor,
    portraitWidthPct: cfg?.portraitWidthPct ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitWidthPct,
    portraitHeightPct: cfg?.portraitHeightPct ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitHeightPct,
    portraitOffsetX: cfg?.portraitOffsetX ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitOffsetX,
    portraitOffsetY: cfg?.portraitOffsetY ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitOffsetY,
    portraitFrameStyle: cfg?.portraitFrameStyle ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitFrameStyle,
    portraitBorderPx: cfg?.portraitBorderPx ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitBorderPx,
    portraitRadiusPx: cfg?.portraitRadiusPx ?? DEFAULT_SPELL_SCROLL_CONFIG.portraitRadiusPx,
    scrollFrameScaleX: cfg?.scrollFrameScaleX ?? DEFAULT_SPELL_SCROLL_CONFIG.scrollFrameScaleX,
    scrollFrameScaleY: cfg?.scrollFrameScaleY ?? DEFAULT_SPELL_SCROLL_CONFIG.scrollFrameScaleY,
    bottomBarThickness:
      cfg?.bottomBarThickness ?? DEFAULT_SPELL_SCROLL_CONFIG.bottomBarThickness,
    bottomBarOffsetY: cfg?.bottomBarOffsetY ?? DEFAULT_SPELL_SCROLL_CONFIG.bottomBarOffsetY,
  };
}

const PORTRAIT_FRAME_STYLE_MAP: Record<
  SpellPortraitFrameStyle,
  { borderColor: string; innerShadow: string; defaultWidth: number }
> = {
  none: {
    borderColor: 'rgba(18, 14, 10, 0.85)',
    innerShadow: 'none',
    defaultWidth: 0,
  },
  stone: {
    borderColor: '#5a626d',
    innerShadow: 'inset 0 0 0 1px rgba(203, 213, 225, 0.35), inset 0 0 10px rgba(0, 0, 0, 0.85)',
    defaultWidth: 3,
  },
  bronze: {
    borderColor: '#a67c47',
    innerShadow: 'inset 0 0 0 1px rgba(253, 230, 138, 0.4), inset 0 0 10px rgba(0, 0, 0, 0.85)',
    defaultWidth: 3,
  },
  iron: {
    borderColor: '#76808d',
    innerShadow: 'inset 0 0 0 1px rgba(226, 232, 240, 0.38), inset 0 0 12px rgba(0, 0, 0, 0.88)',
    defaultWidth: 3,
  },
  emerald: {
    borderColor: '#10b981',
    innerShadow: 'inset 0 0 0 1px rgba(167, 243, 208, 0.5), inset 0 0 12px rgba(6, 78, 59, 0.85)',
    defaultWidth: 2,
  },
  gold: {
    borderColor: '#eab308',
    innerShadow: 'inset 0 0 0 1px rgba(254, 240, 138, 0.6), inset 0 0 10px rgba(0, 0, 0, 0.8)',
    defaultWidth: 3,
  },
};

const ELEMENT_SCROLL_THEMES: Record<ElementType, SpellScrollTheme> = {
  DARK: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(110,231,183,0.45) 0%, rgba(16,185,129,0.28) 55%, rgba(6,78,59,0.5) 100%)',
    gemGlow: 'rgba(16, 185, 129, 0.78)',
    auraGlow: 'rgba(16, 185, 129, 0.25)',
    ribbonAccent: '#6ee7b7',
  },
  FIRE: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(253,230,138,0.55) 0%, rgba(249,115,22,0.55) 55%, rgba(124,45,18,0.72) 100%)',
    gemGlow: 'rgba(249, 115, 22, 0.8)',
    auraGlow: 'rgba(249, 115, 22, 0.28)',
    ribbonAccent: '#fdba74',
  },
  FROST: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(224,242,254,0.55) 0%, rgba(56,189,248,0.55) 55%, rgba(12,74,110,0.72) 100%)',
    gemGlow: 'rgba(56, 189, 248, 0.8)',
    auraGlow: 'rgba(56, 189, 248, 0.26)',
    ribbonAccent: '#bae6fd',
  },
  LIGHTNING: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(245,208,254,0.55) 0%, rgba(168,85,247,0.55) 55%, rgba(76,29,149,0.75) 100%)',
    gemGlow: 'rgba(168, 85, 247, 0.8)',
    auraGlow: 'rgba(168, 85, 247, 0.26)',
    ribbonAccent: '#e9d5ff',
  },
  'POISON / DARK': {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(190,242,100,0.5) 0%, rgba(34,197,94,0.5) 55%, rgba(20,83,45,0.72) 100%)',
    gemGlow: 'rgba(34, 197, 94, 0.78)',
    auraGlow: 'rgba(34, 197, 94, 0.25)',
    ribbonAccent: '#bbf7d0',
  },
  LIGHT: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(254,249,195,0.6) 0%, rgba(250,204,21,0.58) 55%, rgba(133,77,14,0.72) 100%)',
    gemGlow: 'rgba(250, 204, 21, 0.8)',
    auraGlow: 'rgba(250, 204, 21, 0.26)',
    ribbonAccent: '#fef08a',
  },
  EARTH: {
    orbTint:
      'radial-gradient(circle at 35% 30%, rgba(253,230,138,0.55) 0%, rgba(217,119,6,0.55) 55%, rgba(120,53,15,0.72) 100%)',
    gemGlow: 'rgba(217, 119, 6, 0.75)',
    auraGlow: 'rgba(217, 119, 6, 0.25)',
    ribbonAccent: '#fde68a',
  },
};

const RARITY_LABEL_COLOR: Record<RarityTier, string> = {
  COMMON: '#3f3f46',
  UNCOMMON: '#166534',
  RARE: '#1d4ed8',
  EPIC: '#6d28d9',
  LEGENDARY: '#b45309',
};

export function resolveSpellSchoolLabel(card: CardData): string {
  if (card.spellSchool?.trim()) return card.spellSchool.trim().toUpperCase();
  if (card.classification?.trim()) {
    return (
      card.classification
        .replace(/^SPELL\s*[:·-]?\s*/i, '')
        .trim()
        .toUpperCase() || 'ARCANE'
    );
  }
  switch (card.element) {
    case 'DARK':
      return 'NECROMANCY';
    case 'FIRE':
      return 'PYROMANCY';
    case 'FROST':
      return 'CRYOMANCY';
    case 'LIGHTNING':
      return 'ARCANE';
    case 'POISON / DARK':
      return 'ALCHEMY';
    case 'LIGHT':
      return 'DIVINITY';
    default:
      return 'RUNIC';
  }
}

export interface SpellScrollCardProps {
  card: CardData;
  cachedArtMap?: Record<string, string>;
  powerOverride?: number;
  /** 'card' (Library / Inspect / Extract S), 'compact' (smaller library card), 'hand' (battle hand tile) */
  sizeMode?: 'card' | 'compact' | 'hand';
  /** Controlled open/unrolled state. When omitted, clicking Power orb or scroll toggles internal state. */
  effectOpen?: boolean;
  onToggleEffect?: () => void;
  /** Optional continuous unroll override (0..1), e.g., for Extract S 6-frame scrubber. */
  unrollProgress?: number;
  /** Disable clicking the scroll body to unroll (e.g. when Battle hand click casts/selects). */
  disableClickToggle?: boolean;
  /** Keep the top Power orb clickable to scroll/unroll even when disableClickToggle is true (default: true). */
  allowOrbToggle?: boolean;
  /** Optional override transparent empty scroll frame URL (used by Extract S custom tests). */
  customFrameUrl?: string;
  /** Optional override parchment roll texture URL. */
  customParchmentUrl?: string;
  /** Override whether closed card title prints over art. If undefined, obeys card.spellScrollConfig.showClosedTitle (default false). */
  showNameFooterWhenClosed?: boolean;
  isPlayable?: boolean;
  isSelected?: boolean;
  /** Highlight border thickness px for hand/playable state (overrides global setting when provided). */
  highlightThickness?: number;
  className?: string;
}

export const SpellScrollCard: React.FC<SpellScrollCardProps> = ({
  card,
  cachedArtMap,
  powerOverride,
  sizeMode = 'card',
  effectOpen: controlledEffectOpen,
  onToggleEffect,
  unrollProgress,
  disableClickToggle = false,
  allowOrbToggle = true,
  customFrameUrl,
  customParchmentUrl,
  showNameFooterWhenClosed,
  isPlayable = false,
  isSelected = false,
  highlightThickness,
  className = '',
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const bannerPathId = useId();
  const displaySettings = useCardDisplaySettings();

  const isControlledOpen =
    controlledEffectOpen !== undefined ? controlledEffectOpen : internalOpen;
  const resolvedProgress =
    typeof unrollProgress === 'number'
      ? Math.max(0, Math.min(1, unrollProgress))
      : isControlledOpen
        ? 1
        : 0;
  const isRolledOpen = resolvedProgress > 0.04;
  const compact = sizeMode !== 'card';
  const isHand = sizeMode === 'hand';

  const cfg = resolveSpellScrollConfig(card.spellScrollConfig);
  const shouldShowClosedFooter =
    showNameFooterWhenClosed !== undefined
      ? showNameFooterWhenClosed
      : cfg.showClosedTitle;

  const theme = ELEMENT_SCROLL_THEMES[card.element] ?? ELEMENT_SCROLL_THEMES.DARK;
  const schoolLabel = resolveSpellSchoolLabel(card);
  const fullBannerText = `SPELL: ${schoolLabel}`;
  const powerVal = formatStatDisplay(powerOverride ?? card.power);
  const frameUrl = customFrameUrl || BUNDLED_ART_URLS.spellScrollFrameClean;
  const parchmentUrl = customParchmentUrl || BUNDLED_ART_URLS.spellScrollParchmentClean;

  const toggleScrollState = () => {
    soundEngine.playCardOverlay();
    if (onToggleEffect) {
      onToggleEffect();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  const handleBodyToggle = (e: React.MouseEvent) => {
    if (disableClickToggle) return;
    e.stopPropagation();
    toggleScrollState();
  };

  const handlePowerOrbClick = (e: React.MouseEvent) => {
    if (!allowOrbToggle && disableClickToggle) return;
    e.stopPropagation();
    toggleScrollState();
  };

  // Match the 896x1200 (~0.747 aspect) empty frame cleanly in all sizes
  const outerSizeClass =
    sizeMode === 'hand'
      ? 'w-full h-full'
      : sizeMode === 'compact'
        ? 'w-[218px] sm:w-[228px] aspect-[896/1200]'
        : 'w-[260px] sm:w-[300px] lg:w-[320px] aspect-[896/1200]';

  const revealPct = Math.round(resolvedProgress * 100);
  const rollerTopPct = Math.max(0, Math.min(84, resolvedProgress * 84));

  // Inner Portrait Aperture positioning & optional frame border
  const portraitLeftPct = 50.1 - cfg.portraitWidthPct / 2 + cfg.portraitOffsetX;
  const portraitTopPct = 14.2 + cfg.portraitOffsetY;
  const portraitFrameSpec = PORTRAIT_FRAME_STYLE_MAP[cfg.portraitFrameStyle];
  const resolvedPortraitBorderPx =
    cfg.portraitBorderPx > 0 ? cfg.portraitBorderPx : portraitFrameSpec.defaultWidth;

  // Curved / angled SVG banner text scaling (never truncates with '...')
  const rawBaseFontSize = Math.max(10, Math.min(14, 220 / Math.max(12, fullBannerText.length)));
  const svgBannerFontSize = rawBaseFontSize * (cfg.bannerScale / 100);
  const bannerFillColor = cfg.bannerColor === 'element' ? theme.ribbonAccent : '#f4ebd9';
  const curveDrop = cfg.bannerCurve * 0.45;
  const bannerPathD = `M 10,${20 + curveDrop} Q 120,${20 - cfg.bannerCurve} 230,${20 + curveDrop}`;

  // Playable / selected crisp frame highlight (matches Monster card thin blue highlight when thickness is ~1.5px)
  const hlThickness =
    typeof highlightThickness === 'number'
      ? highlightThickness
      : displaySettings.spellHighlightThickness;
  const showHighlightRing = (isPlayable || isSelected) && hlThickness > 0;
  const highlightColor = isSelected ? '#fde047' : '#60a5fa';
  const highlightGlow = isSelected
    ? 'rgba(253, 224, 71, 0.72)'
    : 'rgba(96, 165, 250, 0.65)';
  const highlightBlurPx =
    hlThickness <= 2 ? Math.round(hlThickness * 4.5) : Math.round(hlThickness * 6);

  return (
    <div
      className={`relative select-none ${outerSizeClass} ${className}`}
      style={{
        filter: `drop-shadow(0 8px 16px rgba(0, 0, 0, 0.85))`,
      }}
    >
      {/* Crisp Playable / Selected Border Highlight (adjustable thickness in Menu Settings to match Monster Card thin blue ring) */}
      {showHighlightRing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1px] z-40 rounded-[10px]"
          style={{
            border: `${hlThickness}px solid ${highlightColor}`,
            boxShadow: `0 0 ${highlightBlurPx}px ${highlightGlow}, inset 0 0 ${Math.max(
              1,
              Math.round(hlThickness * 1.5)
            )}px ${highlightGlow}`,
          }}
        />
      )}

      {/* LAYER 1: 100% Transparent Portrait Window + Customizable Inner Frame */}
      <div
        onClick={handleBodyToggle}
        className={`absolute overflow-hidden bg-[#06090c] ${
          disableClickToggle ? '' : 'cursor-pointer'
        }`}
        style={{
          left: `${portraitLeftPct}%`,
          top: `${portraitTopPct}%`,
          width: `${cfg.portraitWidthPct}%`,
          height: `${cfg.portraitHeightPct}%`,
          borderRadius: `${cfg.portraitRadiusPx}px`,
        }}
        title={
          disableClickToggle
            ? undefined
            : isRolledOpen
              ? 'Click scroll or Power orb to roll shut'
              : 'Click scroll or Power orb to unroll effect'
        }
      >
        {/* Full Swappable Spell Portrait — 100% transparent aperture, zero dark haze */}
        <FantasyArt
          artKey={card.artKey}
          customArtUrl={card.customArtUrl}
          cachedArtMap={cachedArtMap}
          alt={card.name}
          artScale={card.artScale}
          artPanX={card.artPanX}
          artPanY={card.artPanY}
          className="w-full h-full object-cover"
        />

        {/* Customizable Inner Portrait Frame Overlay */}
        {resolvedPortraitBorderPx > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[15]"
            style={{
              borderRadius: `${cfg.portraitRadiusPx}px`,
              border: `${resolvedPortraitBorderPx}px solid ${portraitFrameSpec.borderColor}`,
              boxShadow: portraitFrameSpec.innerShadow,
            }}
          />
        )}

        {/* LAYER 2: Unrolling Painted Aged Parchment Panel (Top -> Bottom without squashing text) */}
        <div
          className="absolute inset-0 z-10 overflow-hidden"
          style={{
            pointerEvents: isRolledOpen ? 'auto' : 'none',
          }}
        >
          {/* Stationary Painted Parchment & Inked Copy clipped progressively top -> bottom */}
          <div
            className="absolute inset-0 transition-[clip-path] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              clipPath: `inset(0 0 ${Math.max(0, 100 - revealPct)}% 0)`,
            }}
          >
            {/* Real Painted Aged Parchment Paper Surface */}
            <img
              src={parchmentUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-[116%] object-cover object-top select-none pointer-events-none"
            />

            {/* Razor-Sharp Card Title, Subtitle, Rarity & Effect Text */}
            <div
              className={`relative z-10 w-full h-full flex flex-col items-center justify-start text-center ${
                isHand
                  ? 'px-2 pt-3 pb-4'
                  : compact
                    ? 'px-2.5 pt-4 pb-5'
                    : 'px-4 pt-6 pb-8'
              }`}
            >
              <div
                className={`${
                  isHand
                    ? 'text-[9px]'
                    : compact
                      ? 'text-[11px]'
                      : 'text-[16px] sm:text-[17px]'
                } font-display font-black tracking-[0.05em] text-[#1a1107] leading-tight uppercase drop-shadow-[0_1px_0_rgba(255,244,214,0.45)]`}
              >
                {card.name}
              </div>

              {card.subtitle && (
                <div
                  className={`${
                    isHand
                      ? 'text-[6px]'
                      : compact
                        ? 'text-[7.5px] mt-0.5'
                        : 'text-[10px] mt-0.5'
                  } font-display font-bold tracking-[0.1em] text-[#4a3117] uppercase`}
                >
                  {card.subtitle}
                </div>
              )}

              <div className="my-1.5 sm:my-2 w-[82%] h-[1px] bg-[#6e4f28]/40 shrink-0" />

              <div
                className={`${
                  isHand
                    ? 'text-[6.5px] mb-0.5'
                    : compact
                      ? 'text-[8px] mb-1'
                      : 'text-[10px] mb-1.5'
                } font-display font-extrabold tracking-[0.08em] uppercase`}
                style={{ color: RARITY_LABEL_COLOR[card.rarity] }}
              >
                CARD EFFECT [{card.rarity}]
              </div>

              <div
                className={`${
                  isHand
                    ? 'text-[7.5px] leading-snug'
                    : compact
                      ? 'text-[9px] leading-snug'
                      : 'text-[12px] sm:text-[12.5px] leading-relaxed'
                } font-semibold text-[#1e1409] px-0.5 break-words overflow-y-auto`}
              >
                {renderEffectText(
                  card.effectText || 'Cast this chained spell scroll from your hand.',
                  compact ? 'compact' : 'preview'
                )}
              </div>
            </div>
          </div>

          {/* Sliding Bottom Rolled Wooden/Parchment Cylinder Rod (rides down top -> bottom) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[6%] -right-[6%] z-20 transition-[top,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden"
            style={{
              top: `${rollerTopPct}%`,
              height: '17%',
              opacity: resolvedProgress > 0.02 ? 1 : 0,
              filter: 'drop-shadow(0 6px 8px rgba(0, 0, 0, 0.78))',
            }}
          >
            <img
              src={parchmentUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-bottom select-none"
            />
          </div>
        </div>

        {/* Optional card nameplate bar when closed (off by default to match clean original portrait) */}
        {shouldShowClosedFooter && !isRolledOpen && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-1.5 pt-3 pb-1 text-center">
            <div
              className={`${
                isHand ? 'text-[7.5px] leading-tight' : 'text-[10px]'
              } font-display font-extrabold tracking-wider text-[#f3ead8] truncate`}
            >
              {card.name}
            </div>
          </div>
        )}
      </div>

      {/* LAYER 3: Real Extracted Empty Chained Scroll Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          transform: `scale(${cfg.scrollFrameScaleX / 100}, ${cfg.scrollFrameScaleY / 100})`,
          transformOrigin: 'center',
        }}
      >
        {cfg.bottomBarThickness >= 95 && cfg.bottomBarOffsetY === 0 ? (
          <img
            src={frameUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill select-none"
          />
        ) : (
          <>
            <img
              src={frameUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill select-none"
              style={{
                clipPath: 'inset(0 0 11.5% 0)',
              }}
            />
            <img
              src={frameUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill select-none"
              style={{
                clipPath: 'inset(88.5% 0 0 0)',
                transformOrigin: '50% 88.5%',
                transform: `translateY(${cfg.bottomBarOffsetY}%) scaleY(${cfg.bottomBarThickness / 100})`,
              }}
            />
          </>
        )}
      </div>

      {/* LAYER 4A: Crowned Shield Power Badge ('2') — Click to toggle scroll unroll */}
      <button
        type="button"
        onClick={handlePowerOrbClick}
        aria-label={`Power ${powerVal} — Toggle ${card.name} scroll effect`}
        title={
          isRolledOpen
            ? 'Click Power badge to roll scroll back up'
            : 'Click Power badge to unroll spell effect'
        }
        className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center transition-transform duration-200 ${
          allowOrbToggle || !disableClickToggle
            ? 'cursor-pointer hover:scale-110 active:scale-95'
            : 'pointer-events-none'
        }`}
        style={{
          left: '50.1%',
          top: '11.2%',
          width: '15.5%',
          height: '12%',
        }}
      >
        <span
          className={`${
            isHand ? 'text-[3.8px]' : compact ? 'text-[4.5px]' : 'text-[5.8px]'
          } font-display font-extrabold tracking-[0.14em] text-[#d6c7ab] leading-none uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,1)]`}
        >
          POWER
        </span>
        <span
          className={`${
            isHand ? 'text-[11px]' : compact ? 'text-[14px]' : 'text-[18px] sm:text-[19px]'
          } font-display font-black text-white leading-none tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,1)] mt-0.5`}
        >
          {powerVal}
        </span>
      </button>

      {/* LAYER 4B: Dark Rectangular School Nameplate Text (SPELL: NECROMANCY — 100% matched to gold-bordered banner) */}
      <div
        onClick={handleBodyToggle}
        className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center ${
          disableClickToggle ? 'pointer-events-none' : 'cursor-pointer'
        }`}
        style={{
          left: '50.1%',
          top: `${18.3 + cfg.bannerOffsetY}%`,
          width: '53.8%',
          height: '5.8%',
          transform: `translate(-50%, -50%) rotate(${cfg.bannerTiltDeg}deg)`,
        }}
      >
        <svg
          viewBox="0 0 240 40"
          className="w-full h-full overflow-visible pointer-events-none select-none"
          aria-hidden="true"
        >
          <defs>
            <path id={bannerPathId} d={bannerPathD} fill="none" />
          </defs>
          <text
            fill={bannerFillColor}
            fontSize={svgBannerFontSize}
            fontWeight="800"
            letterSpacing={`${cfg.bannerLetterSpacing}em`}
            style={{
              fontFamily: 'Cinzel, Georgia, serif',
              filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 1))',
            }}
          >
            <textPath href={`#${bannerPathId}`} startOffset="50%" textAnchor="middle">
              {fullBannerText}
            </textPath>
          </text>
        </svg>
      </div>
    </div>
  );
};
