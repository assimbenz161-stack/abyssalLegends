import React, { useEffect, useState } from 'react';
import type {
  BattlefieldVfxCategoryId,
  BattlefieldVfxConfigMap,
  BattlefieldVfxSlotConfig,
  CardData,
} from '../types/game';
import {
  BATTLEFIELD_VFX_EVENT,
  EXTRACT_Y_TEXTURE_URLS,
  loadPersistedBattlefieldVfx,
} from '../game/battlefieldVfxExtractY';
import { FantasyArt } from './FantasyArt';
import { TransformationWebGLOverlay } from './TransformationWebGLOverlay';

export function useBattlefieldVfxConfig(): BattlefieldVfxConfigMap {
  const [config, setConfig] = useState<BattlefieldVfxConfigMap>(() =>
    loadPersistedBattlefieldVfx()
  );

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const custom = e as CustomEvent<BattlefieldVfxConfigMap>;
      if (custom.detail) {
        setConfig(custom.detail);
      } else {
        setConfig(loadPersistedBattlefieldVfx());
      }
    };
    const onStorage = () => {
      setConfig(loadPersistedBattlefieldVfx());
    };
    window.addEventListener(BATTLEFIELD_VFX_EVENT, onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BATTLEFIELD_VFX_EVENT, onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return config;
}

interface CommonVfxProps {
  primaryColor?: string;
  secondaryColor?: string;
  intensity?: number;
  speed?: number;
  compact?: boolean;
  mode?: 'oneshot' | 'loop';
  paused?: boolean;
}

/** Convert hex (#rrggbb) to hue angle [0..360) for preset palette shifting. */
function hexToHueDeg(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return 24;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return Math.round(((h * 60) + 360) % 360);
}

/**
 * Returns crisp CSS filter preserving 100% original Extract Y artwork colors
 * when default preset is selected, or shifting cleanly to alternate presets.
 */
function buildTextureFilter(
  primaryColor: string,
  baseHex: string
): string | undefined {
  const baseHue = hexToHueDeg(baseHex);
  const targetHue = hexToHueDeg(primaryColor);
  const delta = ((targetHue - baseHue + 540) % 360) - 180;
  if (Math.abs(delta) <= 8) return undefined;
  return `hue-rotate(${delta}deg)`;
}

/**
 * Center-normalized 380x340 overlay frame relative to a 144x190 card center.
 * Aligns extracted HD artwork pixel-for-pixel around any BattleCardTile scale.
 */
const CENTERED_VFX_BOX: React.CSSProperties = {
  width: '264%',
  height: '179%',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
};

/**
 * 1. SUMMONING EFFECT (Extract Y):
 * Extracted HD perspective runic magic circle + vertical golden light pillar
 * + swirling flame vortex & embers rendered with smooth fade-in/out 3D video-scene depth.
 */
export const SummoningVfxOverlay: React.FC<CommonVfxProps> = ({
  primaryColor = '#f97316',
  secondaryColor = '#fde047',
  intensity = 100,
  speed = 1,
  mode = 'loop',
  paused = false,
}) => {
  const opacity = Math.min(1, Math.max(0.38, intensity / 100));
  const dur = `${((mode === 'oneshot' ? 2.1 : 3.2) / Math.max(0.4, speed)).toFixed(2)}s`;
  const spinDur = `${(4.8 / Math.max(0.4, speed)).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#f97316');
  const isOneshot = mode === 'oneshot';

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-summoning-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${paused ? 'vfx-paused' : ''}`}
      style={{ opacity, perspective: '920px', transformStyle: 'preserve-3d' }}
    >
      {/* Rear 3D Vertical Volumetric Light Pillar (no expensive CSS blur filter) */}
      <div
        className="absolute left-1/2 -top-12 -bottom-6 w-[138%] -translate-x-1/2 pointer-events-none"
        style={{
          transform: 'translateZ(-24px)',
          background: `radial-gradient(ellipse at 50% 62%, ${primaryColor}4a 0%, ${secondaryColor}1e 36%, transparent 72%)`,
        }}
      />

      {/* 3D Perspective Runic Magic Circle on Floor (Pitched 54° in Z-space) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.summoningFloorCircle}
        alt=""
        draggable={false}
        className={`${
          isOneshot ? 'animate-extract-y-floor-oneshot' : 'animate-extract-y-floor-3d'
        } absolute pointer-events-none select-none`}
        style={
          {
            bottom: '-28%',
            left: '50%',
            width: '266%',
            maxWidth: 'none',
            height: 'auto',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* 3D Tilted Summoning Portal Shock-Ring */}
      <div
        className="animate-extract-y-3d-shockwave absolute left-1/2 top-[76%] w-[195%] aspect-square rounded-full border-2 pointer-events-none"
        style={
          {
            borderColor: secondaryColor,
            boxShadow: `0 0 22px ${primaryColor}, inset 0 0 18px ${primaryColor}88`,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Forward 3D Swirling Flame Vortex Around Card */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.summoningVortexPillar}
        alt=""
        draggable={false}
        className={`${
          isOneshot ? 'animate-extract-y-vortex-oneshot' : 'animate-extract-y-vortex-3d'
        } absolute pointer-events-none select-none`}
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
            '--vfx-spin-dur': spinDur,
          } as React.CSSProperties
        }
      />

      {/* Foreground 3D Rising Ember Wisps */}
      {[16, 36, 62, 84].map((leftPct, i) => (
        <span
          key={leftPct}
          className="animate-ember-rise absolute bottom-2 w-[2px] h-3 rounded-[1px] opacity-75 z-20"
          style={{
            left: `${leftPct}%`,
            transform: `translateZ(${22 + (i % 2) * 16}px)`,
            background: `linear-gradient(to top, ${primaryColor}, ${secondaryColor}, transparent)`,
            animationDelay: `${(i * 0.3) / Math.max(0.5, speed)}s`,
          }}
        />
      ))}
    </div>
  );
};

/**
 * 2. ABILITY TRIGGER EFFECT (Extract Y):
 * Extracted HD jagged elemental lightning arcs + 3D tilted energy shockwave
 * + floating GLOW ACTIVATION BANNER popped forward along the Z-axis.
 */
export const AbilityTriggerVfxOverlay: React.FC<
  CommonVfxProps & {
    bannerTitle?: string;
    subtitleLabel?: string;
    showBanner?: boolean;
  }
> = ({
  primaryColor = '#f97316',
  secondaryColor = '#fde047',
  intensity = 100,
  speed = 1,
  bannerTitle = 'MAGMA BURST!',
  showBanner = true,
  compact = false,
  mode = 'loop',
  paused = false,
}) => {
  const opacity = Math.min(1, Math.max(0.42, intensity / 100));
  const isOneshot = mode === 'oneshot';
  const dur = `${((isOneshot ? 1.95 : 1.15) / Math.max(0.4, speed)).toFixed(2)}s`;
  const ringDur = `${(1.8 / Math.max(0.4, speed)).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#f97316');

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-ability-trigger-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${paused ? 'vfx-paused' : ''}`}
      style={{ opacity, perspective: '920px', transformStyle: 'preserve-3d' }}
    >
      {/* 3D Tilted Expanding Energy Shockwave Ring */}
      <div
        className="animate-extract-y-3d-shockwave absolute left-1/2 top-1/2 w-[185%] aspect-square rounded-full border-2 pointer-events-none"
        style={
          {
            borderColor: secondaryColor,
            boxShadow: `0 0 24px ${primaryColor}, inset 0 0 16px ${primaryColor}99`,
            '--vfx-dur': ringDur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Radiating Jagged Elemental Lightning Bolts (3D Depth) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.abilityLightningBurst}
        alt=""
        draggable={false}
        className={`${
          isOneshot ? 'animate-extract-y-lightning-oneshot' : 'animate-extract-y-lightning'
        } absolute pointer-events-none select-none`}
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Luminous Card Rim Aura (Elevated Z-Plane) */}
      <div
        className={`absolute -inset-1 rounded-xl border-2 ${
          isOneshot ? 'animate-extract-y-scene-oneshot' : 'animate-extract-y-soft-in'
        }`}
        style={
          {
            transform: 'translateZ(14px)',
            borderColor: secondaryColor,
            boxShadow: `0 0 22px ${primaryColor}, inset 0 0 14px ${primaryColor}77`,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Glow Activation Banner Crest + Dynamic Ability Title (Z-Popped Forward) */}
      {showBanner && (
        <div
          className={`${
            isOneshot ? 'animate-extract-y-banner-oneshot' : 'animate-extract-y-banner'
          } absolute left-1/2 flex flex-col items-center z-30`}
          style={
            {
              top: compact ? '-44%' : '-41%',
              width: compact ? '148%' : '152%',
              '--vfx-dur': dur,
            } as React.CSSProperties
          }
        >
          <span
            className={`font-display font-extrabold tracking-wider whitespace-nowrap uppercase leading-none mb-0.5 ${
              compact ? 'text-[11px]' : 'text-sm sm:text-base'
            }`}
            style={{
              color: secondaryColor,
              textShadow: `0 0 12px ${primaryColor}, 0 2px 6px rgba(0,0,0,0.98)`,
            }}
          >
            {bannerTitle}
          </span>
          <img
            src={EXTRACT_Y_TEXTURE_URLS.abilityBannerCrest}
            alt=""
            draggable={false}
            className="w-full h-auto pointer-events-none select-none"
            style={textureFilter ? { filter: textureFilter } : undefined}
          />
        </div>
      )}
    </div>
  );
};

/**
 * 3. DEATH EFFECT (Extract Y):
 * Tall fiery demonic skull & smoke spirit ascending cleanly out of a dissolving
 * card in 3D Z-space with tilted soul-vortex ring & glowing ash embers.
 */
export const DeathEffectVfxOverlay: React.FC<
  CommonVfxProps & {
    loop?: boolean;
  }
> = ({
  primaryColor = '#ea580c',
  secondaryColor = '#fde047',
  intensity = 100,
  speed = 1,
  loop = false,
  mode,
  paused = false,
}) => {
  const isLoop = mode ? mode === 'loop' : loop;
  const opacity = Math.min(1, Math.max(0.45, intensity / 100));
  const dur = `${((isLoop ? 3.2 : 2.6) / Math.max(0.4, speed)).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#ea580c');

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-death-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${paused ? 'vfx-paused' : ''}`}
      style={{ opacity, perspective: '920px', transformStyle: 'preserve-3d' }}
    >
      {/* Scorched 3D Dissolution Glow Across Card */}
      <div
        className="absolute inset-0 rounded-xl animate-extract-y-death-fade"
        style={{
          background: `radial-gradient(circle at 60% 35%, ${primaryColor}55 0%, rgba(12, 8, 8, 0.72) 72%, rgba(0, 0, 0, 0.9) 100%)`,
          boxShadow: `inset 0 0 22px ${primaryColor}aa, 0 0 18px ${primaryColor}66`,
        }}
      />

      {/* 3D Tilted Soul-Drain Shockwave Ring */}
      <div
        className="animate-extract-y-3d-shockwave absolute left-1/2 top-1/2 w-[170%] aspect-square rounded-full border-2 pointer-events-none"
        style={
          {
            borderColor: primaryColor,
            boxShadow: `0 0 22px ${primaryColor}, inset 0 0 14px ${secondaryColor}66`,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Ash Shards & Glowing Embers (Mid-Z Plane) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.deathShatterEmbers}
        alt=""
        draggable={false}
        className={`${
          isLoop ? 'animate-extract-y-death-embers-loop' : 'animate-extract-y-death-embers'
        } absolute pointer-events-none select-none`}
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Ascending Blazing Skull Spirit (Front Z-Axis Toward Camera) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.deathSkullSpirit}
        alt=""
        draggable={false}
        className={`absolute pointer-events-none select-none z-20 ${
          isLoop ? 'animate-extract-y-skull-loop' : 'animate-extract-y-skull'
        }`}
        style={
          {
            top: '-64%',
            right: '-52%',
            width: '172%',
            maxWidth: 'none',
            height: 'auto',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Foreground 3D Rising Dissolution Wisps */}
      {[18, 42, 66, 84].map((leftPct, i) => (
        <span
          key={leftPct}
          className="animate-ember-rise absolute bottom-4 w-[2px] h-3 rounded-[1px] opacity-75 z-20"
          style={{
            left: `${leftPct}%`,
            transform: `translateZ(${28 + (i % 2) * 14}px)`,
            background: `linear-gradient(to top, ${primaryColor}, ${secondaryColor}, transparent)`,
            animationDelay: `${(i * 0.32) / Math.max(0.5, speed)}s`,
          }}
        />
      ))}
    </div>
  );
};

/**
 * 4. TOUCHED BY EFFECT (Extract Y):
 * Extracted HD golden hexagonal geodesic barrier sphere + dual tilted 3D
 * gyroscope orbital energy rings + sweeping foreground ribbons.
 */
export const TouchedByEffectVfxOverlay: React.FC<CommonVfxProps> = ({
  primaryColor = '#eab308',
  secondaryColor = '#4ade80',
  intensity = 100,
  speed = 1,
  mode = 'loop',
  paused = false,
}) => {
  const opacity = Math.min(0.95, Math.max(0.32, (intensity / 100) * 0.85));
  const dur = `${(3.6 / Math.max(0.4, speed)).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#eab308');
  const isOneshot = mode === 'oneshot';

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-touched-by-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${
        isOneshot ? 'animate-extract-y-scene-oneshot' : 'animate-extract-y-soft-in'
      } ${paused ? 'vfx-paused' : ''}`}
      style={
        {
          opacity,
          perspective: '920px',
          transformStyle: 'preserve-3d',
          '--vfx-dur': dur,
        } as React.CSSProperties
      }
    >
      {/* Extracted HD Hexagonal Geodesic Barrier Sphere */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.touchedHexSphere}
        alt=""
        draggable={false}
        className="animate-extract-y-soft-in absolute pointer-events-none select-none"
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            ...(textureFilter ? { filter: textureFilter } : {}),
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Dual-Tone Swirling Orbital Energy Ribbons */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.touchedFrontRibbons}
        alt=""
        draggable={false}
        className="animate-extract-y-orbital-3d absolute pointer-events-none select-none z-20"
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            ...(textureFilter ? { filter: textureFilter } : {}),
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Crisp Metallic Edge Sheen */}
      <div
        className="absolute -inset-0.5 rounded-xl border transition-colors duration-200"
        style={{
          borderColor: `${primaryColor}cc`,
          boxShadow: `0 0 12px ${primaryColor}55, inset 0 0 10px ${secondaryColor}22`,
        }}
      />
    </div>
  );
};

/**
 * 5. SCROLL WHEEL INTERACTION (Extract Y):
 * Rotating Extract Y circular arcane rune glyph ring + violet socket lightning
 * tendrils arcing toward the active scroll wheel hex socket.
 */
export const ScrollWheelInteractionVfxOverlay: React.FC<
  CommonVfxProps & {
    alignLeft?: boolean;
    selectedIndex?: number;
  }
> = ({
  primaryColor = '#a855f7',
  secondaryColor = '#f0abfc',
  intensity = 100,
  speed = 1,
  alignLeft = false,
  selectedIndex = 0,
  paused = false,
}) => {
  const opacity = Math.min(0.95, Math.max(0.38, (intensity / 100) * 0.88));
  const spinDur = `${(11 / Math.max(0.4, speed)).toFixed(2)}s`;
  const dur = `${(1.25 / Math.max(0.4, speed)).toFixed(2)}s`;
  const focusY = Math.max(18, Math.min(82, 18 + selectedIndex * 16));
  const textureFilter = buildTextureFilter(primaryColor, '#a855f7');

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-scroll-wheel-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${paused ? 'vfx-paused' : ''}`}
      style={{ opacity }}
    >
      {/* Extracted HD Rotating Circular Arcane Rune Glyph Ring */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.scrollRuneRing}
        alt=""
        draggable={false}
        className="animate-extract-y-spin absolute pointer-events-none select-none"
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            ...(textureFilter ? { filter: textureFilter } : {}),
            '--vfx-spin-dur': spinDur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Violet Lightning Tendrils Arcing Toward Active Wheel Socket */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.scrollVioletTendrils}
        alt=""
        draggable={false}
        className="animate-extract-y-lightning absolute pointer-events-none select-none z-20"
        style={
          {
            width: '210%',
            height: '145%',
            left: '50%',
            top: `${focusY}%`,
            transform: alignLeft
              ? 'translate(-55%, -50%) scaleX(-1)'
              : 'translate(-45%, -50%)',
            maxWidth: 'none',
            mixBlendMode: 'screen',
            ...(textureFilter ? { filter: textureFilter } : {}),
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Crisp Rim Highlight */}
      <div
        className="absolute -inset-[2px] rounded-[11px] border transition-colors duration-150"
        style={{
          borderColor: `${primaryColor}cc`,
          boxShadow: `0 0 12px ${primaryColor}66, inset 0 0 8px ${secondaryColor}22`,
        }}
      />

      {/* Directional Metallic Glint Pointing Toward Active Slot */}
      <div
        className={`absolute ${alignLeft ? '-left-[3px]' : '-right-[3px]'} w-[3px] h-7 -translate-y-1/2 rounded-full transition-all duration-150`}
        style={{
          top: `${focusY}%`,
          background: `linear-gradient(180deg, transparent, ${secondaryColor}, ${primaryColor}, transparent)`,
          boxShadow: `0 0 10px ${primaryColor}bb`,
        }}
      />
    </div>
  );
};

/**
 * 6. EFFECT IMPACT (Extract Y):
 * Extracted HD crimson-orange impact sparks + subtle steel shockwave
 * paired with the blazing 3D foreground diagonal plasma slash across the card front.
 */
export const EffectImpactVfxOverlay: React.FC<CommonVfxProps> = ({
  primaryColor = '#f97316',
  intensity = 100,
  speed = 1,
  mode = 'loop',
  paused = false,
}) => {
  const opacity = Math.min(1, Math.max(0.45, intensity / 100));
  const isOneshot = mode === 'oneshot';
  const dur = `${((isOneshot ? 1.4 : 1.45) / Math.max(0.4, speed)).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#f97316');

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-effect-impact-vfx"
      className={`pointer-events-none absolute inset-0 overflow-visible ${paused ? 'vfx-paused' : ''}`}
      style={{ opacity, perspective: '920px', transformStyle: 'preserve-3d' }}
    >
      {/* Extracted HD Rim Glow & Radial Flying Sparks (Mid-Z Plane) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.impactSparksRim}
        alt=""
        draggable={false}
        className={`${
          isOneshot ? 'animate-extract-y-center-oneshot' : 'animate-extract-y-soft-in'
        } absolute pointer-events-none select-none`}
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />

      {/* Extracted HD Blazing Diagonal Plasma Slash Across Card Front (Front Z-Plane) */}
      <img
        src={EXTRACT_Y_TEXTURE_URLS.impactPlasmaSlash}
        alt=""
        draggable={false}
        className={`${
          isOneshot ? 'animate-extract-y-slash-oneshot' : 'animate-extract-y-slash'
        } absolute pointer-events-none select-none z-20`}
        style={
          {
            ...CENTERED_VFX_BOX,
            maxWidth: 'none',
            mixBlendMode: 'screen',
            filter: textureFilter,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />
    </div>
  );
};

export function renderBattlefieldVfxOverlay(
  categoryId: BattlefieldVfxCategoryId,
  config?: Partial<BattlefieldVfxSlotConfig>,
  options?: {
    compact?: boolean;
    bannerTitle?: string;
    loopDeath?: boolean;
    selectedSlotIdx?: number;
    mode?: 'oneshot' | 'loop';
    paused?: boolean;
  }
) {
  const common: CommonVfxProps = {
    primaryColor: config?.primaryColor,
    secondaryColor: config?.secondaryColor,
    intensity: config?.intensity,
    speed: config?.speed,
    compact: options?.compact,
    mode: options?.mode,
    paused: options?.paused,
  };

  switch (categoryId) {
    case 'summoning-effect':
      return <SummoningVfxOverlay {...common} />;
    case 'ability-trigger-effect':
      return (
        <AbilityTriggerVfxOverlay
          {...common}
          bannerTitle={options?.bannerTitle ?? 'MAGMA BURST!'}
        />
      );
    case 'death-effect':
      return <DeathEffectVfxOverlay {...common} loop={options?.loopDeath} />;
    case 'touched-by-effect':
      return <TouchedByEffectVfxOverlay {...common} />;
    case 'scroll-wheel-interaction':
      return (
        <ScrollWheelInteractionVfxOverlay
          {...common}
          selectedIndex={options?.selectedSlotIdx ?? 4}
        />
      );
    case 'effect-impact':
      return <EffectImpactVfxOverlay {...common} />;
  }
}

/**
 * 7. EXTRACT Y PREPARE / THINKING MICRO-EFFECT (Active Scroll Only):
 * Calm dark-fantasy forged rim pulse + subtle interior shimmer ONLY while actively scrolling.
 * Zero yellow spinning circles, zero floating bubbles, zero field text labels.
 */
export const ExtractYPrepareIdleOverlay: React.FC<
  CommonVfxProps & {
    label?: string;
    showPrepareSprite?: boolean;
  }
> = ({
  primaryColor = '#94a3b8',
  secondaryColor = '#d97706',
  intensity = 78,
  speed = 1,
  showPrepareSprite = false,
  paused = false,
}) => {
  const opacity = Math.min(0.85, Math.max(0.28, (intensity / 100) * 0.72));
  const dur = `${(1.8 / Math.max(0.4, speed)).toFixed(2)}s`;

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-prepare-vfx"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[10px] ${
        paused ? 'vfx-paused' : ''
      }`}
      style={{ opacity }}
    >
      {/* Subtle Dark-Fantasy Steel / Ember Rim Breath */}
      <div
        className="animate-extract-y-prepare-breath absolute inset-0 rounded-[10px] border"
        style={
          {
            borderColor: `${secondaryColor}aa`,
            boxShadow: `inset 0 0 14px ${primaryColor}55, 0 0 10px ${secondaryColor}44`,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />
      {showPrepareSprite && (
        <div
          className="animate-extract-y-prepare-breath absolute inset-0 bg-gradient-to-tr from-transparent via-amber-200/10 to-slate-200/15"
          style={{ '--vfx-dur': dur } as React.CSSProperties}
        />
      )}
    </div>
  );
};

/**
 * 8. IN-PLACE EVOLUTION MORPH OVERLAY:
 * Plays directly over the single evolving card slot as LVL 1 morphs into LVL 2
 * (obsidian-forge fracture glow + crisp vertical surge, zero dual-card popup or field text).
 */
export const InPlaceEvolutionVfxOverlay: React.FC<{
  primaryColor?: string;
  secondaryColor?: string;
  durationMs?: number;
}> = ({
  primaryColor = '#f59e0b',
  secondaryColor = '#38bdf8',
  durationMs = 1050,
}) => {
  const dur = `${Math.max(0.55, durationMs / 1000).toFixed(2)}s`;

  return (
    <div
      aria-hidden="true"
      data-testid="extract-y-in-place-transform"
      className="pointer-events-none absolute inset-0 overflow-visible z-40"
      style={{ perspective: '860px', transformStyle: 'preserve-3d' }}
    >
      <div
        className="animate-extract-y-scene-oneshot absolute -inset-1.5 rounded-xl border-2"
        style={
          {
            borderColor: secondaryColor,
            boxShadow: `0 0 26px ${primaryColor}aa`,
            '--vfx-dur': dur,
          } as React.CSSProperties
        }
      />
      <TransformationWebGLOverlay
        primaryColor={primaryColor}
        secondaryColor={secondaryColor}
        durationMs={durationMs}
      />
    </div>
  );
};

/**
 * 8. EXTRACT Y DUAL-CARD TRANSFORMATION OVERLAY:
 * Bridges `fromCard` (e.g., Terrabane LVL 1) -> `toCard` (Terrabane LVL 2)
 * with Extract Y floor sigil, vertical vortex pillar, lightning surge,
 * swirling ribbons, and an energy bridge arc connecting the two cards.
 */
export const ExtractYTransformOverlay: React.FC<{
  fromCard: CardData;
  toCard: CardData;
  cachedArtMap?: Record<string, string>;
  primaryColor?: string;
  secondaryColor?: string;
  durationMs?: number;
  compact?: boolean;
}> = ({
  fromCard,
  toCard,
  cachedArtMap,
  primaryColor = '#38bdf8',
  secondaryColor = '#fde047',
  durationMs = 2300,
  compact = false,
}) => {
  const dur = `${Math.max(1.2, durationMs / 1000).toFixed(2)}s`;
  const textureFilter = buildTextureFilter(primaryColor, '#f97316');
  const cardW = compact ? 104 : 152;
  const cardH = compact ? 142 : 206;

  return (
    <div
      data-testid="extract-y-transform-overlay"
      aria-live="polite"
      className="pointer-events-none flex flex-col items-center justify-center select-none"
      style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
    >
      {/* Top Banner */}
      <div
        className="mb-3 px-4 py-1 rounded-full bg-[#0d111a]/95 border border-amber-300/80 shadow-[0_0_26px_rgba(56,189,248,0.55)] flex items-center gap-2"
        style={{ transform: 'translateZ(40px)' }}
      >
        <span className="font-display text-[11px] sm:text-xs font-extrabold tracking-[0.18em] text-amber-200 uppercase">
          ✦ EVOLUTION TRANSFORM · {fromCard.name} → {toCard.name} ✦
        </span>
      </div>

      {/* Dual-Card Stage */}
      <div className="relative flex items-center justify-center gap-5 sm:gap-10 px-6 py-4">
        {/* Radial WebGL2 Floor Aura (clip-free, zero square edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -bottom-6 -translate-x-1/2 w-[88%] h-14 rounded-full blur-xl opacity-75"
          style={{
            background: `radial-gradient(ellipse at center, ${primaryColor}88 0%, ${secondaryColor}33 52%, transparent 78%)`,
          }}
        />

        {/* Source Card (Ascending & Dissolving Into Light) */}
        <div
          className="animate-extract-y-from-ascend relative rounded-xl p-1 border-2 border-amber-400/80 bg-[#1a1410] shadow-[0_0_28px_rgba(249,115,22,0.55)] overflow-hidden shrink-0"
          style={
            {
              width: `${cardW}px`,
              height: `${cardH}px`,
              '--vfx-dur': dur,
            } as React.CSSProperties
          }
        >
          <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#0c0d12]">
            <FantasyArt
              artKey={fromCard.artKey}
              customArtUrl={fromCard.customArtUrl}
              cachedArtMap={cachedArtMap}
              alt={fromCard.name}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-2 text-center">
              <div className="font-display text-[10px] font-extrabold text-amber-200 truncate">
                {fromCard.name}
              </div>
              <div className="font-mono-nums text-[9px] text-amber-100/80">
                ATK {fromCard.attack} · HP {fromCard.health}
              </div>
            </div>
          </div>
        </div>

        {/* Center WebGL2 Energy Bridge & Metamorphosis Vortex */}
        <div className="relative flex items-center justify-center w-14 sm:w-20 h-28 shrink-0 overflow-visible">
          <div
            className="animate-extract-y-bridge-beam absolute inset-x-[-28px] top-1/2 -translate-y-1/2 h-4 rounded-full blur-sm"
            style={
              {
                background: `linear-gradient(90deg, ${secondaryColor}, ${primaryColor}, ${secondaryColor}, ${primaryColor}, ${secondaryColor})`,
                boxShadow: `0 0 24px ${primaryColor}`,
                '--vfx-dur': dur,
              } as React.CSSProperties
            }
          />
          <TransformationWebGLOverlay
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            durationMs={durationMs}
            loop
            className="-inset-10"
          />
          <div className="relative z-30 w-9 h-9 rounded-full bg-[#0f172a] border-2 border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.9)] flex items-center justify-center font-display text-sm font-black text-amber-200">
            &raquo;
          </div>
        </div>

        {/* Evolved Target Card (Descending From WebGL2 Vortex & Materializing) */}
        <div
          className="animate-extract-y-to-emerge relative rounded-xl p-1 border-2 border-sky-300 bg-[#111927] shadow-[0_0_40px_rgba(56,189,248,0.85)] overflow-visible shrink-0"
          style={
            {
              width: `${cardW}px`,
              height: `${cardH}px`,
              '--vfx-dur': dur,
            } as React.CSSProperties
          }
        >
          <TransformationWebGLOverlay
            primaryColor={secondaryColor}
            secondaryColor={primaryColor}
            durationMs={durationMs}
            loop
            className="-inset-8 z-20"
          />
          <img
            src={EXTRACT_Y_TEXTURE_URLS.touchedFrontRibbons}
            alt=""
            draggable={false}
            className="animate-extract-y-orbital-3d absolute left-1/2 top-1/2 w-[165%] max-w-none pointer-events-none select-none z-30"
            style={
              {
                mixBlendMode: 'screen',
                filter: textureFilter,
                '--vfx-dur': dur,
              } as React.CSSProperties
            }
          />
          <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#0c0d12] z-10">
            <FantasyArt
              artKey={toCard.artKey}
              customArtUrl={toCard.customArtUrl}
              cachedArtMap={cachedArtMap}
              alt={toCard.name}
            />
            <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-300/80 font-display text-[8px] font-bold text-sky-200 shadow">
              EVOLVED
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-2 text-center">
              <div className="font-display text-[10px] font-extrabold text-sky-200 truncate">
                {toCard.name}
              </div>
              <div className="font-mono-nums text-[9px] text-amber-200 font-bold">
                ATK {toCard.attack} · HP {toCard.health}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

