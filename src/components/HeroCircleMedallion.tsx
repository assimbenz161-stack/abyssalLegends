import React from 'react';
import type { CardData, HeroCircleFrameStyle, HeroFieldConfig } from '../types/game';
import { DEFAULT_HERO_CONFIG, getHeroCircleFrameMeta } from '../game/heroLogic';
import { formatStatDisplay } from '../game/cardLogic';
import { FantasyArt } from './FantasyArt';
import { ElementEmblem, RarityGemIcon } from './PowerSocketIcon';
import { AttackStatIcon, HealthStatIcon } from './StatIcon';

interface HeroCircleMedallionProps {
  card: CardData;
  cachedArtMap?: Record<string, string>;
  side: 'player' | 'enemy';
  heroConfig?: HeroFieldConfig;
  currentHealth?: number;
  maxHealth?: number;
  attackOverride?: number;
  powerOverride?: number;
  diameterPx?: number;
  isSelected?: boolean;
  isValidTarget?: boolean;
  isSpent?: boolean;
  hitActive?: boolean;
  hidePortraitForBreakout?: boolean;
  locationBgUrl?: string | null;
  showBreakoutLocation?: boolean;
  effectOpen?: boolean;
  onToggleEffect?: () => void;
  rarityEffectDisabled?: boolean;
}

const SPIKE_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export const HeroCircleMedallion: React.FC<HeroCircleMedallionProps> = ({
  card,
  cachedArtMap,
  side,
  heroConfig = DEFAULT_HERO_CONFIG,
  currentHealth,
  maxHealth,
  attackOverride,
  powerOverride,
  diameterPx = 152,
  isSelected = false,
  isValidTarget = false,
  isSpent = false,
  hitActive = false,
  hidePortraitForBreakout = false,
  locationBgUrl,
  showBreakoutLocation = false,
  effectOpen = false,
  onToggleEffect,
  rarityEffectDisabled = false,
}) => {
  const isEnemy = side === 'enemy';
  const frameStyle: HeroCircleFrameStyle = isEnemy
    ? heroConfig.enemyFrameStyle
    : heroConfig.playerFrameStyle;
  const frameMeta = getHeroCircleFrameMeta(frameStyle);
  const accentColor = isEnemy
    ? heroConfig.enemyRingColor || frameMeta.defaultRingColor
    : heroConfig.playerRingColor || frameMeta.defaultRingColor;

  const scaleFactor = Math.max(0.75, Math.min(1.4, diameterPx / 152));
  const ringThickness = Math.max(2, Math.min(8, heroConfig.ringThickness ?? 4));
  const glowAlpha = Math.max(0, Math.min(1, (heroConfig.glowIntensity ?? 80) / 100));

  const displayAtk = attackOverride ?? card.attack;
  const displayHp = currentHealth ?? card.health;
  const maxHp = maxHealth ?? card.health;
  const displayPower = powerOverride ?? card.power;
  const isDamaged = displayHp < maxHp;
  const isCritical = displayHp <= Math.max(12, Math.round(maxHp * 0.25));

  const orbSize = Math.round(30 * scaleFactor);
  const emblemSize = Math.round(24 * scaleFactor);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{
        width: `${diameterPx}px`,
        height: `${diameterPx}px`,
      }}
    >
      {/* Perimeter Spikes for Spiked Iron / Solar Crown */}
      {frameMeta.hasSpikes && (
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] z-0"
        >
          {SPIKE_ANGLES.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 100 100)`}>
              <polygon
                points="100,2 95,18 105,18"
                fill={accentColor}
                stroke="#18120c"
                strokeWidth="1.2"
                opacity={deg % 60 === 0 ? 0.95 : 0.72}
              />
            </g>
          ))}
        </svg>
      )}

      {/* Subtle Runic Outer Halo Ring */}
      {frameMeta.hasRunes && (
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] z-0"
        >
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.4"
            strokeDasharray="6 6"
            opacity="0.6"
          />
        </svg>
      )}

      {/* Outer Sculpted Metallic Circular Bezel */}
      <div
        className={`relative z-10 w-full h-full rounded-full flex items-center justify-center transition-all duration-150 ${
          hitActive ? 'animate-card-hit' : ''
        }`}
        style={{
          padding: `${ringThickness}px`,
          background: frameMeta.bezelGradient,
          border: `2px solid ${
            isSelected ? '#fbbf24' : isValidTarget ? '#f87171' : accentColor
          }`,
          boxShadow: isSelected
            ? `0 0 28px rgba(251,191,36,0.95), 0 10px 24px rgba(0,0,0,0.92)`
            : isValidTarget
            ? `0 0 24px rgba(248,113,113,0.85), 0 10px 24px rgba(0,0,0,0.92)`
            : `0 0 ${Math.round(24 * glowAlpha)}px ${accentColor}${Math.round(glowAlpha * 145)
                .toString(16)
                .padStart(2, '0')}, 0 10px 26px rgba(0,0,0,0.92), inset 0 2px 6px rgba(255,255,255,0.18)`,
        }}
      >
        {/* Inner Circular Portrait Aperture */}
        <div
          className="relative w-full h-full rounded-full overflow-hidden bg-[#0a0c12] border"
          style={{ borderColor: frameMeta.innerRingColor }}
        >
          {hidePortraitForBreakout && showBreakoutLocation && locationBgUrl && (
            <img
              src={locationBgUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
          )}

          <div
            className={
              hidePortraitForBreakout
                ? 'w-full h-full opacity-0 transition-opacity duration-75'
                : 'w-full h-full'
            }
          >
            <FantasyArt
              artKey={card.artKey}
              customArtUrl={card.customArtUrl}
              cachedArtMap={cachedArtMap}
              alt={card.name}
              className={
                !isSpent ? 'animate-card-breathe object-cover' : 'object-cover opacity-85'
              }
              artScale={card.artScale}
              artPanX={card.artPanX}
              artPanY={card.artPanY}
            />
          </div>

          {/* Inner Portrait Vignette for Crisp Contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, transparent 45%, rgba(6,8,12,0.82) 100%)',
            }}
          />

          {/* Hit Flash Overlay */}
          {hitActive && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full animate-hit-flash bg-gradient-to-b from-white/70 via-rose-500/60 to-red-700/70"
            />
          )}

          {/* Optional Card Effect Overlay inside Circle */}
          {effectOpen && (
            <div className="absolute inset-2 rounded-full bg-[#100d15]/92 border border-amber-400/70 flex flex-col items-center justify-center p-3 text-center z-20">
              <div className="font-display text-[9px] font-bold tracking-wider text-amber-300 mb-0.5">
                {card.name}
              </div>
              <p className="text-[9px] text-[#f3ead8] leading-snug line-clamp-4">
                {card.effectText?.trim() || 'Hero Commander'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Top-Left Element Emblem Gem */}
      <div
        className="pointer-events-none absolute z-30 flex items-center justify-center rounded-full bg-[#14110e]/95 border border-[#7c613b] p-0.5 shadow-[0_3px_10px_rgba(0,0,0,0.9)]"
        style={{
          top: `${Math.round(4 * scaleFactor)}px`,
          left: `${Math.round(4 * scaleFactor)}px`,
          width: `${emblemSize + 4}px`,
          height: `${emblemSize + 4}px`,
        }}
      >
        <ElementEmblem
          element={card.element}
          secondaryElement={card.secondaryElement}
          shape={card.typeShape}
          sizePx={emblemSize - 2}
        />
      </div>

      {/* Top-Right Power Medallion Orb */}
      <div
        className="pointer-events-none absolute z-30 rounded-full flex items-center justify-center border-2 shadow-[0_4px_12px_rgba(0,0,0,0.92)]"
        style={{
          top: `${Math.round(2 * scaleFactor)}px`,
          right: `${Math.round(2 * scaleFactor)}px`,
          width: `${orbSize}px`,
          height: `${orbSize}px`,
          borderColor: isEnemy ? '#60a5fa' : '#fde68a',
          background: isEnemy
            ? 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1e40af 62%, #0f172a 100%)'
            : 'radial-gradient(circle at 35% 30%, #fde68a 0%, #b45309 62%, #451a03 100%)',
        }}
      >
        <span
          className="font-display font-extrabold text-white tabular-nums leading-none drop-shadow"
          style={{ fontSize: `${Math.max(10, Math.round(12 * scaleFactor))}px` }}
        >
          {formatStatDisplay(displayPower)}
        </span>
      </div>

      {/* Bottom Curved Stat Plaque (ATK · Rarity Crest · HP) */}
      <div
        className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-2.5 py-0.5 rounded-full border shadow-[0_6px_16px_rgba(0,0,0,0.95)] whitespace-nowrap"
        style={{
          background: 'linear-gradient(180deg, #241b13 0%, #0e0b09 100%)',
          borderColor: accentColor,
        }}
      >
        <span className="inline-flex items-center gap-1">
          <AttackStatIcon
            icon={card.attackIcon}
            color={card.attackIconColor || '#fcd34d'}
            sizePx={Math.max(10, Math.round(12 * scaleFactor))}
          />
          <span
            className="font-display font-extrabold tabular-nums text-[#fef3c7] leading-none"
            style={{ fontSize: `${Math.max(10, Math.round(11.5 * scaleFactor))}px` }}
          >
            {formatStatDisplay(displayAtk)}
          </span>
        </span>

        {onToggleEffect && !rarityEffectDisabled ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleEffect();
            }}
            aria-label={`Toggle ${card.name} Hero effect`}
            className="w-4 h-4 rounded-full bg-[#1a1322] border border-purple-400/70 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
          >
            <div className="scale-[0.42] origin-center">
              <RarityGemIcon rarity={card.rarity} />
            </div>
          </button>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300/75" aria-hidden="true" />
        )}

        <span className="inline-flex items-center gap-1">
          <span
            className={`font-display font-extrabold tabular-nums leading-none ${
              isCritical ? 'text-red-400' : isDamaged ? 'text-amber-300' : 'text-[#fef3c7]'
            }`}
            style={{ fontSize: `${Math.max(10, Math.round(11.5 * scaleFactor))}px` }}
          >
            {formatStatDisplay(displayHp)}
          </span>
          <HealthStatIcon
            icon={card.healthIcon}
            color={card.healthIconColor || '#f87171'}
            sizePx={Math.max(10, Math.round(12 * scaleFactor))}
            isCritical={isCritical}
          />
        </span>
      </div>
    </div>
  );
};
