import React from 'react';
import type { CardData, HeroCircleFrameStyle, HeroFieldConfig } from '../types/game';
import {
  DEFAULT_HERO_CONFIG,
  getHeroCircleFrameMeta,
  resolveHeroCommanderProfile,
  shouldDisplayHeroAttack,
} from '../game/heroLogic';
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
  widthPx?: number;
  heightPx?: number;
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
  widthPx,
  heightPx,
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

  const resolvedW = widthPx ?? diameterPx;
  const resolvedH = heightPx ?? diameterPx;
  const baseScale = Math.min(resolvedW, resolvedH) / 152;
  const scaleFactor = Math.max(0.4, Math.min(5.0, baseScale));
  const ringThickness = Math.max(2, Math.min(8, heroConfig.ringThickness ?? 4));
  const glowAlpha = Math.max(0, Math.min(1, (heroConfig.glowIntensity ?? 80) / 100));

  const typeSizeMultiplier = (heroConfig.typeSize ?? 100) / 100;
  const typeAutoMagnet = heroConfig.typeAutoMagnet ?? true;
  const typeOffsetX = heroConfig.typeOffsetX ?? 0;
  const typeOffsetY = heroConfig.typeOffsetY ?? 0;

  const powerSizeMultiplier = (heroConfig.powerSize ?? 100) / 100;
  const powerAutoMagnet = heroConfig.powerAutoMagnet ?? true;
  const powerOffsetX = heroConfig.powerOffsetX ?? 0;
  const powerOffsetY = heroConfig.powerOffsetY ?? 0;

  const statAutoMagnet = heroConfig.statAutoMagnet ?? true;
  const statSizeMultiplier = Math.max(0.5, Math.min(2.0, (heroConfig.statSize ?? 100) / 100));
  const atkOffsetX = heroConfig.atkOffsetX ?? 0;
  const atkOffsetY = heroConfig.atkOffsetY ?? 0;
  const hpOffsetX = heroConfig.hpOffsetX ?? 0;
  const hpOffsetY = heroConfig.hpOffsetY ?? 0;
  const claspOffsetY = heroConfig.claspOffsetY ?? 0;

  const resolvedCommander = resolveHeroCommanderProfile(card, heroConfig);
  const displayAtk =
    attackOverride !== undefined
      ? Math.max(0, attackOverride)
      : resolvedCommander.attack;
  const showHeroAttack = shouldDisplayHeroAttack(displayAtk, true);
  const displayHp = currentHealth ?? resolvedCommander.health;
  const maxHp = maxHealth ?? resolvedCommander.health;
  const displayPower = powerOverride ?? card.power;
  const isDamaged = displayHp < maxHp;
  const isCritical = displayHp <= Math.max(12, Math.round(maxHp * 0.25));

  const orbSize = Math.max(16, Math.round(33 * scaleFactor * powerSizeMultiplier));
  const emblemSize = Math.max(12, Math.round(21 * scaleFactor * typeSizeMultiplier));
  const statIconPx = Math.max(10, Math.round(12.5 * scaleFactor * statSizeMultiplier));
  const statFontPx = Math.max(10, Math.round(12 * scaleFactor * statSizeMultiplier));

  const customFrameUrl = isEnemy
    ? heroConfig.customEnemyFrameUrl
    : heroConfig.customPlayerFrameUrl;
  const frameOverlayUrl = customFrameUrl || frameMeta.overlayImageUrl;

  if (frameOverlayUrl) {
    const defaultAperture =
      !customFrameUrl && frameMeta.apertureInsetsPct
        ? frameMeta.apertureInsetsPct
        : isEnemy
          ? { left: 16.5, top: 15.5, width: 67, height: 60 }
          : { left: 14, top: 13.5, width: 72, height: 68 };

    const ringGlowShadow = isSelected
      ? '0 0 22px rgba(251,191,36,0.95), 0 8px 20px rgba(0,0,0,0.9)'
      : isValidTarget
        ? '0 0 20px rgba(248,113,113,0.9), 0 8px 20px rgba(0,0,0,0.9)'
        : glowAlpha > 0
          ? `0 0 ${Math.round(22 * glowAlpha)}px ${accentColor}${Math.round(
              glowAlpha * 170
            )
              .toString(16)
              .padStart(2, '0')}, 0 8px 20px rgba(0,0,0,0.88)`
          : '0 8px 20px rgba(0,0,0,0.88)';

    const isSpikedAperture = !customFrameUrl && frameStyle === 'spiked-iron';
    const wingBottomPct = statAutoMagnet
      ? isSpikedAperture
        ? 16.2
        : 10.4
      : isSpikedAperture
        ? 8.2
        : 8.0;
    const wingInsetPct = statAutoMagnet
      ? isSpikedAperture
        ? 13.5
        : 11.0
      : isSpikedAperture
        ? 12.0
        : 10.5;
    const wingWidthPct = statAutoMagnet
      ? isSpikedAperture
        ? 27.0
        : 30.0
      : isSpikedAperture
        ? 30.0
        : 31.0;
    const claspBottomPct = statAutoMagnet
      ? isSpikedAperture
        ? 15.2
        : 7.4
      : isSpikedAperture
        ? 7.5
        : 5.5;

    // Exact ring bezel coordinates calibrated from reference screenshot (151x155) & frame apertures
    const magnetTypeAnchor = isSpikedAperture
      ? { leftPct: 23.1, topPct: 23.1 }
      : { leftPct: 22.2, topPct: 21.3 };
    const magnetPowerAnchor = isSpikedAperture
      ? { leftPct: 76.9, topPct: 21.5 }
      : { leftPct: 79.1, topPct: 19.4 };

    return (
      <div
        className={`relative flex items-center justify-center select-none ${
          hitActive ? 'animate-card-hit' : ''
        }`}
        style={{
          width: `${resolvedW}px`,
          height: `${resolvedH}px`,
        }}
      >
        {/* Outer Halo & Depth Shadow Behind Frame Only (never bleeds inward over Hero portrait) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-0 rounded-full"
          style={{
            left: `${defaultAperture.left - 4}%`,
            top: `${defaultAperture.top - 4}%`,
            width: `${defaultAperture.width + 8}%`,
            height: `${defaultAperture.height + 8}%`,
            boxShadow: ringGlowShadow,
          }}
        />

        {/* Clipped Live Hero Portrait Inside Frame Aperture */}
        <div
          className="absolute z-0 rounded-full overflow-hidden bg-[#090b10]"
          style={{
            left: `${defaultAperture.left}%`,
            top: `${defaultAperture.top}%`,
            width: `${defaultAperture.width}%`,
            height: `${defaultAperture.height}%`,
          }}
        >
          {hidePortraitForBreakout && showBreakoutLocation && locationBgUrl && (
            <img
              src={locationBgUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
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
                !isSpent
                  ? 'animate-card-breathe object-cover object-top brightness-105 contrast-[1.04]'
                  : 'object-cover object-top brightness-105 contrast-[1.04]'
              }
              artScale={card.artScale}
              artPanX={card.artPanX}
              artPanY={card.artPanY}
            />
          </div>

          {hitActive && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full animate-hit-flash bg-gradient-to-b from-white/70 via-rose-500/60 to-red-700/70"
            />
          )}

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

        {/* Sculpted Transparent Hollow Frame Bezel Overlay (object-fill keeps portrait locked 1:1 to aperture at any W/H) */}
        <img
          src={frameOverlayUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 z-10 w-full h-full object-fill"
        />

        {/* Top-Left Element Socket (Rounded-Square Bronze for Player, Orb for Enemy) */}
        <div
          className={`pointer-events-none absolute z-20 flex items-center justify-center p-0.5 shadow-[0_3px_10px_rgba(0,0,0,0.92)] ${
            isEnemy
              ? 'rounded-full border-2 border-[#4f6d82] bg-gradient-to-b from-[#172821] to-[#0d1412]'
              : 'rounded-[6px] border-2 border-[#b48342] bg-gradient-to-b from-[#2b2015] to-[#120e0b]'
          }`}
          style={
            typeAutoMagnet
              ? {
                  left: `${magnetTypeAnchor.leftPct}%`,
                  top: `${magnetTypeAnchor.topPct}%`,
                  width: `${emblemSize + 4}px`,
                  height: `${emblemSize + 4}px`,
                  transform: `translate(-50%, -50%) translate(${Math.round(typeOffsetX * scaleFactor)}px, ${Math.round(typeOffsetY * scaleFactor)}px)`,
                }
              : {
                  top: `${Math.round(8 * scaleFactor)}px`,
                  left: `${Math.round(6 * scaleFactor)}px`,
                  width: `${emblemSize + 4}px`,
                  height: `${emblemSize + 4}px`,
                  transform: `translate(${Math.round(typeOffsetX * scaleFactor)}px, ${Math.round(typeOffsetY * scaleFactor)}px)`,
                }
          }
        >
          <ElementEmblem
            element={card.element}
            secondaryElement={card.secondaryElement}
            shape={card.typeShape}
            sizePx={Math.max(10, emblemSize - 3)}
          />
        </div>

        {/* Top-Right Power Medallion Orb */}
        <div
          className="pointer-events-none absolute z-20 rounded-full flex items-center justify-center border-2"
          style={
            powerAutoMagnet
              ? {
                  left: `${magnetPowerAnchor.leftPct}%`,
                  top: `${magnetPowerAnchor.topPct}%`,
                  width: `${orbSize}px`,
                  height: `${orbSize}px`,
                  transform: `translate(-50%, -50%) translate(${Math.round(powerOffsetX * scaleFactor)}px, ${Math.round(powerOffsetY * scaleFactor)}px)`,
                  borderColor: isEnemy ? '#60a5fa' : '#fde68a',
                  background: isEnemy
                    ? 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1e40af 62%, #0f172a 100%)'
                    : 'radial-gradient(circle at 35% 30%, #fde68a 0%, #b45309 62%, #451a03 100%)',
                  boxShadow: isEnemy
                    ? '0 0 12px rgba(59,130,246,0.55), 0 4px 12px rgba(0,0,0,0.92)'
                    : '0 0 14px rgba(251,191,36,0.68), 0 4px 12px rgba(0,0,0,0.92)',
                }
              : {
                  top: `${Math.round(5 * scaleFactor)}px`,
                  right: `${Math.round(5 * scaleFactor)}px`,
                  width: `${orbSize}px`,
                  height: `${orbSize}px`,
                  transform: `translate(${Math.round(powerOffsetX * scaleFactor)}px, ${Math.round(powerOffsetY * scaleFactor)}px)`,
                  borderColor: isEnemy ? '#60a5fa' : '#fde68a',
                  background: isEnemy
                    ? 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1e40af 62%, #0f172a 100%)'
                    : 'radial-gradient(circle at 35% 30%, #fde68a 0%, #b45309 62%, #451a03 100%)',
                  boxShadow: isEnemy
                    ? '0 0 12px rgba(59,130,246,0.55), 0 4px 12px rgba(0,0,0,0.92)'
                    : '0 0 14px rgba(251,191,36,0.68), 0 4px 12px rgba(0,0,0,0.92)',
                }
          }
        >
          <span
            className="font-display font-extrabold text-white tabular-nums leading-none drop-shadow"
            style={{ fontSize: `${Math.max(10, Math.round(12.5 * scaleFactor * powerSizeMultiplier))}px` }}
          >
            {formatStatDisplay(displayPower)}
          </span>
        </div>

        {/* Bottom-Left Slate Wing Plaque: Attack (hidden cleanly when Hero has no attack / unarmed) */}
        {showHeroAttack && (
          <div
            data-hero-plaque="attack"
            className="pointer-events-none absolute z-20 flex items-center justify-center gap-1"
            style={{
              left: `${wingInsetPct}%`,
              width: `${wingWidthPct}%`,
              bottom: `${wingBottomPct}%`,
              height: '10.5%',
              transform: `translate(${Math.round(atkOffsetX * scaleFactor)}px, ${Math.round(atkOffsetY * scaleFactor)}px)`,
            }}
          >
            <AttackStatIcon
              icon={card.attackIcon}
              color={card.attackIconColor || '#fcd34d'}
              sizePx={statIconPx}
            />
            <span
              className={`font-display font-extrabold tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                isEnemy ? 'text-emerald-300' : 'text-[#fef3c7]'
              }`}
              style={{ fontSize: `${statFontPx}px` }}
            >
              {formatStatDisplay(displayAtk)}
            </span>
          </div>
        )}

        {/* Bottom-Center Diamond / Hex Clasp: Rarity Crystal */}
        <div
          className="absolute z-20 left-1/2 flex items-center justify-center"
          style={{
            bottom: `${claspBottomPct}%`,
            transform: `translate(-50%, ${Math.round(claspOffsetY * scaleFactor)}px)`,
          }}
        >
          {onToggleEffect && !rarityEffectDisabled ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleEffect();
              }}
              aria-label={`Toggle ${card.name} Hero effect`}
              className="rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
              style={{
                width: `${Math.round(20 * scaleFactor)}px`,
                height: `${Math.round(20 * scaleFactor)}px`,
              }}
            >
              <div className="origin-center" style={{ transform: `scale(${(0.5 * scaleFactor).toFixed(2)})` }}>
                <RarityGemIcon rarity={card.rarity} />
              </div>
            </button>
          ) : (
            <div className="pointer-events-none origin-center" style={{ transform: `scale(${(0.44 * scaleFactor).toFixed(2)})` }}>
              <RarityGemIcon rarity={card.rarity} />
            </div>
          )}
        </div>

        {/* Bottom-Right Slate Wing Plaque: Health */}
        <div
          data-hero-plaque="health"
          className="pointer-events-none absolute z-20 flex items-center justify-center gap-1"
          style={{
            right: `${wingInsetPct}%`,
            width: `${wingWidthPct}%`,
            bottom: `${wingBottomPct}%`,
            height: '10.5%',
            transform: `translate(${Math.round(hpOffsetX * scaleFactor)}px, ${Math.round(hpOffsetY * scaleFactor)}px)`,
          }}
        >
          <span
            className={`font-display font-extrabold tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
              isCritical ? 'text-red-400' : isDamaged ? 'text-amber-300' : 'text-[#fef3c7]'
            }`}
            style={{ fontSize: `${statFontPx}px` }}
          >
            {formatStatDisplay(displayHp)}
          </span>
          <HealthStatIcon
            icon={card.healthIcon}
            color={card.healthIconColor || '#f87171'}
            sizePx={statIconPx}
            isCritical={isCritical}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{
        width: `${resolvedW}px`,
        height: `${resolvedH}px`,
      }}
    >
      {/* Perimeter Spikes for Spiked Iron / Solar Crown */}
      {frameMeta.hasSpikes && (
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          preserveAspectRatio="none"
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
          preserveAspectRatio="none"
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
              referrerPolicy="no-referrer"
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
        style={
          typeAutoMagnet
            ? {
                left: '16.5%',
                top: '16.5%',
                width: `${emblemSize + 4}px`,
                height: `${emblemSize + 4}px`,
                transform: `translate(-50%, -50%) translate(${Math.round(typeOffsetX * scaleFactor)}px, ${Math.round(typeOffsetY * scaleFactor)}px)`,
              }
            : {
                top: `${Math.round(4 * scaleFactor)}px`,
                left: `${Math.round(4 * scaleFactor)}px`,
                width: `${emblemSize + 4}px`,
                height: `${emblemSize + 4}px`,
                transform: `translate(${Math.round(typeOffsetX * scaleFactor)}px, ${Math.round(typeOffsetY * scaleFactor)}px)`,
              }
        }
      >
        <ElementEmblem
          element={card.element}
          secondaryElement={card.secondaryElement}
          shape={card.typeShape}
          sizePx={Math.max(10, emblemSize - 3)}
        />
      </div>

      {/* Top-Right Power Medallion Orb */}
      <div
        className="pointer-events-none absolute z-30 rounded-full flex items-center justify-center border-2 shadow-[0_4px_12px_rgba(0,0,0,0.92)]"
        style={
          powerAutoMagnet
            ? {
                left: '83.5%',
                top: '16.5%',
                width: `${orbSize}px`,
                height: `${orbSize}px`,
                transform: `translate(-50%, -50%) translate(${Math.round(powerOffsetX * scaleFactor)}px, ${Math.round(powerOffsetY * scaleFactor)}px)`,
                borderColor: isEnemy ? '#60a5fa' : '#fde68a',
                background: isEnemy
                  ? 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1e40af 62%, #0f172a 100%)'
                  : 'radial-gradient(circle at 35% 30%, #fde68a 0%, #b45309 62%, #451a03 100%)',
              }
            : {
                top: `${Math.round(2 * scaleFactor)}px`,
                right: `${Math.round(2 * scaleFactor)}px`,
                width: `${orbSize}px`,
                height: `${orbSize}px`,
                transform: `translate(${Math.round(powerOffsetX * scaleFactor)}px, ${Math.round(powerOffsetY * scaleFactor)}px)`,
                borderColor: isEnemy ? '#60a5fa' : '#fde68a',
                background: isEnemy
                  ? 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1e40af 62%, #0f172a 100%)'
                  : 'radial-gradient(circle at 35% 30%, #fde68a 0%, #b45309 62%, #451a03 100%)',
              }
        }
      >
        <span
          className="font-display font-extrabold text-white tabular-nums leading-none drop-shadow"
          style={{ fontSize: `${Math.max(10, Math.round(12 * scaleFactor * powerSizeMultiplier))}px` }}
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
        {showHeroAttack && (
          <span
            data-hero-plaque="attack"
            className="inline-flex items-center gap-1"
            style={{
              transform: `translate(${Math.round(atkOffsetX * scaleFactor)}px, ${Math.round(atkOffsetY * scaleFactor)}px)`,
            }}
          >
            <AttackStatIcon
              icon={card.attackIcon}
              color={card.attackIconColor || '#fcd34d'}
              sizePx={statIconPx}
            />
            <span
              className="font-display font-extrabold tabular-nums text-[#fef3c7] leading-none"
              style={{ fontSize: `${statFontPx}px` }}
            >
              {formatStatDisplay(displayAtk)}
            </span>
          </span>
        )}

        {onToggleEffect && !rarityEffectDisabled ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleEffect();
            }}
            aria-label={`Toggle ${card.name} Hero effect`}
            className="w-4 h-4 rounded-full bg-[#1a1322] border border-purple-400/70 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
            style={{ transform: `translateY(${Math.round(claspOffsetY * scaleFactor)}px)` }}
          >
            <div className="scale-[0.42] origin-center">
              <RarityGemIcon rarity={card.rarity} />
            </div>
          </button>
        ) : (
          <span
            className="w-1.5 h-1.5 rounded-full bg-amber-300/75"
            aria-hidden="true"
            style={{ transform: `translateY(${Math.round(claspOffsetY * scaleFactor)}px)` }}
          />
        )}

        <span
          data-hero-plaque="health"
          className="inline-flex items-center gap-1"
          style={{
            transform: `translate(${Math.round(hpOffsetX * scaleFactor)}px, ${Math.round(hpOffsetY * scaleFactor)}px)`,
          }}
        >
          <span
            className={`font-display font-extrabold tabular-nums leading-none ${
              isCritical ? 'text-red-400' : isDamaged ? 'text-amber-300' : 'text-[#fef3c7]'
            }`}
            style={{ fontSize: `${statFontPx}px` }}
          >
            {formatStatDisplay(displayHp)}
          </span>
          <HealthStatIcon
            icon={card.healthIcon}
            color={card.healthIconColor || '#f87171'}
            sizePx={statIconPx}
            isCritical={isCritical}
          />
        </span>
      </div>
    </div>
  );
};
