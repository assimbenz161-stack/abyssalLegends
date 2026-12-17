import React, { useEffect, useRef, useState } from 'react';
import { Flame, Lock, Zap } from 'lucide-react';
import {
  ensureExtractZ3SuperAssets,
  getCachedExtractZ3SuperAssets,
  type ExtractZ3HeroSprite,
  type ExtractZ3SuperAssets,
} from '../game/extractZ3SuperSheet';
import {
  computeSuperPowerStrikeMetrics,
  getSuperPowerTierFromHoldMs,
} from '../game/battleGridLogic';

export interface SuperPowerHoldOverlayProps {
  active: boolean;
  holdMs: number;
  unitCapMs: number;
  effectiveMaxHoldMs: number;
  launching?: boolean;
  launchProgress?: number;
  fromPos?: { x: number; y: number } | null;
  toPos?: { x: number; y: number } | null;
  casterName?: string;
  baseDamage?: number;
  casterAttack?: number;
  /** Per-character Extract Z3 full-body hero sprite (transparent WebP) overriding the global official hero. */
  heroUrl?: string | null;
  heroCenterXPct?: number | null;
  heroHandXPct?: number | null;
  heroHandYPct?: number | null;
}

const customHeroSpriteCache = new Map<string, ExtractZ3HeroSprite>();
const customHeroLoadPromises = new Map<string, Promise<ExtractZ3HeroSprite | null>>();

function loadCustomHeroSprite(
  url: string,
  centerXPct?: number | null,
  handXPct?: number | null,
  handYPct?: number | null
): Promise<ExtractZ3HeroSprite | null> {
  const cached = customHeroSpriteCache.get(url);
  if (cached) return Promise.resolve(cached);
  const pending = customHeroLoadPromises.get(url);
  if (pending) return pending;
  const promise = new Promise<ExtractZ3HeroSprite | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const finish = (sprite: ExtractZ3HeroSprite | null) => {
      customHeroLoadPromises.delete(url);
      if (sprite) customHeroSpriteCache.set(url, sprite);
      resolve(sprite);
    };
    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || img.width || 1024;
        const naturalH = img.naturalHeight || img.height || 1024;
        const scale = Math.min(1, 1024 / Math.max(1, naturalW, naturalH));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(naturalW * scale));
        canvas.height = Math.max(1, Math.round(naturalH * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        finish({
          canvas,
          centerXPct:
            typeof centerXPct === 'number' && Number.isFinite(centerXPct) ? centerXPct : 0.5,
          handXPct: typeof handXPct === 'number' && Number.isFinite(handXPct) ? handXPct : 0.807,
          handYPct: typeof handYPct === 'number' && Number.isFinite(handYPct) ? handYPct : 0.386,
        });
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
  customHeroLoadPromises.set(url, promise);
  return promise;
}

interface FlyingRockParticle {
  id: number;
  laneOffset: number;
  speed: number;
  size: number;
  phase: number;
  tierMin: 1 | 2 | 3;
  spriteIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

const ROCK_PARTICLES: FlyingRockParticle[] = Array.from({ length: 64 }, (_, i) => {
  const tierMin: 1 | 2 | 3 = i < 16 ? 1 : i < 38 ? 2 : 3;
  const pseudo = Math.sin(i * 12.9898) * 43758.5453;
  const r1 = pseudo - Math.floor(pseudo);
  const pseudo2 = Math.sin((i + 17) * 78.233) * 19432.123;
  const r2 = pseudo2 - Math.floor(pseudo2);
  const pseudo3 = Math.sin((i + 41) * 39.11) * 9182.77;
  const r3 = pseudo3 - Math.floor(pseudo3);
  const spriteIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6 =
    tierMin === 1
      ? ((i % 3 === 0 ? 3 : i % 2 === 0 ? 1 : 2) as 1 | 2 | 3)
      : tierMin === 2
        ? ((i % 4 === 0 ? 4 : i % 3) as 0 | 1 | 2 | 4)
        : (((4 + (i % 3)) as 4 | 5 | 6));
  return {
    id: i,
    laneOffset: (r1 - 0.5) * 2,
    speed: 0.68 + r2 * 0.85,
    size: tierMin === 1 ? 15 + r3 * 12 : tierMin === 2 ? 23 + r3 * 19 : 30 + r3 * 27,
    phase: r2,
    tierMin,
    spriteIndex,
  };
});

export const SuperPowerHoldOverlay: React.FC<SuperPowerHoldOverlayProps> = ({
  active,
  holdMs,
  unitCapMs,
  effectiveMaxHoldMs,
  launching = false,
  launchProgress = 0,
  fromPos,
  toPos,
  casterName = 'TERRABANE LVL 6',
  baseDamage = 85,
  casterAttack = 62,
  heroUrl = null,
  heroCenterXPct,
  heroHandXPct,
  heroHandYPct,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<ExtractZ3SuperAssets | null>(getCachedExtractZ3SuperAssets());
  const [assetsReady, setAssetsReady] = useState(Boolean(assetsRef.current));
  const [customHeroSprite, setCustomHeroSprite] = useState<ExtractZ3HeroSprite | null>(() =>
    heroUrl ? customHeroSpriteCache.get(heroUrl) ?? null : null
  );
  const customHeroRef = useRef<ExtractZ3HeroSprite | null>(customHeroSprite);
  customHeroRef.current = customHeroSprite;

  useEffect(() => {
    if (!heroUrl) {
      setCustomHeroSprite(null);
      return;
    }
    const cached = customHeroSpriteCache.get(heroUrl);
    if (cached) {
      setCustomHeroSprite(cached);
      return;
    }
    let cancelled = false;
    void loadCustomHeroSprite(heroUrl, heroCenterXPct, heroHandXPct, heroHandYPct).then(
      (sprite) => {
        if (!cancelled && sprite) setCustomHeroSprite(sprite);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [heroUrl, heroCenterXPct, heroHandXPct, heroHandYPct]);

  const latestPropsRef = useRef({
    active,
    holdMs,
    unitCapMs,
    effectiveMaxHoldMs,
    launching,
    launchProgress,
    fromPos,
    toPos,
  });
  latestPropsRef.current = {
    active,
    holdMs,
    unitCapMs,
    effectiveMaxHoldMs,
    launching,
    launchProgress,
    fromPos,
    toPos,
  };

  useEffect(() => {
    let cancelled = false;
    if (assetsRef.current) return;
    void ensureExtractZ3SuperAssets().then((assets) => {
      if (cancelled || !assets) return;
      assetsRef.current = assets;
      setAssetsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active && !launching) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = (now: number) => {
      const {
        holdMs: curHold,
        launching: isLaunching,
        launchProgress: lp,
        fromPos: src,
        toPos: dst,
      } = latestPropsRef.current;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const tier = getSuperPowerTierFromHoldMs(curHold);
      const totalRatio = Math.max(0, Math.min(1, curHold / 6000));
      const tierFade = isLaunching ? Math.max(0, 1 - lp * 0.92) : 1;

      // 1. Subtle ambient molten vignette (keeps battlefield clearly visible behind transparent rocks)
      const vignetteAlpha = (0.14 + tier * 0.06 + totalRatio * 0.12) * tierFade;
      const bgGrad = ctx.createRadialGradient(
        vw * 0.5,
        vh * 0.45,
        vw * 0.16,
        vw * 0.5,
        vh * 0.5,
        Math.max(vw, vh) * 0.8
      );
      bgGrad.addColorStop(0, `rgba(249, 115, 22, ${vignetteAlpha * 0.2})`);
      bgGrad.addColorStop(0.65, `rgba(124, 45, 18, ${vignetteAlpha * 0.36})`);
      bgGrad.addColorStop(1, `rgba(12, 4, 2, ${vignetteAlpha * 0.72})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, vw, vh);

      const ox = src?.x ?? vw * 0.5;
      const oy = src?.y ?? vh * 0.72;
      const tx = dst?.x ?? vw * 0.5;
      const ty = dst?.y ?? vh * 0.22;

      // Subtle heat tremor as Super Power charges higher
      const shakeAmp = isLaunching ? 9 * (1 - lp) : tier === 3 ? 3.5 : tier === 2 ? 1.8 : 0.7;
      const sxShake = Math.sin(now * 0.045) * shakeAmp;
      const syShake = Math.cos(now * 0.062) * shakeAmp;

      const assets = assetsRef.current;

      // 2. Compute whole upright Hero transform & exact casting palm coordinates first
      const dirSign = tx < ox - 36 ? -1 : 1;
      let handX = ox + 42 * dirSign;
      let handY = oy - 48;

      let heroRenderParams: {
        sprite: ExtractZ3SuperAssets['hero'];
        heroW: number;
        heroH: number;
        heroAnchorX: number;
        heroAnchorY: number;
        heroTilt: number;
        chestLocalX: number;
        chestLocalY: number;
      } | null = null;

      const activeHeroSprite = customHeroRef.current ?? assets?.hero ?? null;
      if (activeHeroSprite) {
        const heroSprite = activeHeroSprite;
        const heroScalePulse = tier === 3 ? 1.07 : tier === 2 ? 1.03 : 1.0;
        const heroH = Math.max(245, Math.min(395, vh * 0.42)) * heroScalePulse;
        const heroW = heroH * (heroSprite.canvas.width / Math.max(1, heroSprite.canvas.height));

        // Anchor cleanly above bottom HUD meter so full horned helm, twin flame wings, both hands & boots remain visible
        const heroAnchorX = ox - 14 * dirSign + sxShake * 0.35;
        const heroAnchorY = Math.min(vh - heroH * 0.5 - 122, oy - 16) + syShake * 0.35;
        const heroTilt = -0.06;

        const bodyCenterXPct = heroSprite.centerXPct || 0.506;
        const bodyCenterYPct = 0.52;
        const chestLocalX = (bodyCenterXPct - 0.5) * heroW;
        const chestLocalY = (bodyCenterYPct - 0.5) * heroH;
        const handRelX = (heroSprite.handXPct - bodyCenterXPct) * heroW;
        const handRelY = (heroSprite.handYPct - bodyCenterYPct) * heroH;
        const cosT = Math.cos(heroTilt);
        const sinT = Math.sin(heroTilt);

        handX = heroAnchorX + dirSign * (handRelX * cosT - handRelY * sinT);
        handY = heroAnchorY + (handRelX * sinT + handRelY * cosT);

        heroRenderParams = {
          sprite: heroSprite,
          heroW,
          heroH,
          heroAnchorX,
          heroAnchorY,
          heroTilt,
          chestLocalX,
          chestLocalY,
        };

        // Warm magma aura behind the Hero
        const auraR = heroH * (0.48 + tier * 0.1);
        const auraGrad = ctx.createRadialGradient(
          heroAnchorX,
          heroAnchorY - heroH * 0.06,
          heroW * 0.1,
          heroAnchorX,
          heroAnchorY - heroH * 0.06,
          auraR
        );
        auraGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.4 + tier * 0.14) * tierFade})`);
        auraGrad.addColorStop(0.5, `rgba(234, 88, 12, ${(0.2 + tier * 0.08) * tierFade})`);
        auraGrad.addColorStop(1, 'rgba(124, 45, 18, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(heroAnchorX, heroAnchorY - heroH * 0.06, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const dx = tx - handX;
      const dy = ty - handY;
      const rayDist = Math.max(220, Math.hypot(dx, dy));
      const rayAngle = Math.atan2(dy, dx);

      // 3. Pure 'screen' energy portal & flame streams erupting from the Hero's hand (ZERO 'source-over' box)
      if (assets && assets.frames.length >= 6) {
        const frames = assets.frames;
        let texA: HTMLCanvasElement = assets.tier1Stream;
        let texB: HTMLCanvasElement = assets.tier1Stream;
        let blend = 0;
        let originA = 0.04;
        let originB = 0.04;

        if (curHold <= 2000) {
          texA = assets.tier1Stream;
          texB = assets.tier1Stream;
          blend = 0;
          originA = 0.04;
          originB = 0.04;
        } else if (curHold <= 4000) {
          const p = Math.max(0, Math.min(1, (curHold - 2000) / 2000));
          if (p < 0.25) {
            texA = assets.tier1Stream;
            texB = frames[2];
            blend = p / 0.25;
            originA = 0.04;
            originB = 0.17;
          } else {
            texA = frames[2];
            texB = frames[3];
            blend = (p - 0.25) / 0.75;
            originA = 0.17;
            originB = 0.17;
          }
        } else {
          const p = Math.max(0, Math.min(1, (curHold - 4000) / 2000));
          if (p < 0.45) {
            texA = frames[3];
            texB = frames[4];
            blend = p / 0.45;
            originA = 0.17;
            originB = 0.19;
          } else {
            texA = frames[4];
            texB = frames[5];
            blend = (p - 0.45) / 0.55;
            originA = 0.19;
            originB = 0.2;
          }
        }

        const reachFactor = isLaunching
          ? 1.05 + lp * 0.48
          : tier === 1
            ? 0.55 + (curHold / 2000) * 0.26
            : tier === 2
              ? 0.88 + ((curHold - 2000) / 2000) * 0.26
              : 1.15 + ((curHold - 4000) / 2000) * 0.32;

        const sheetW = Math.min(vw * 0.92, Math.max(420, rayDist * 1.12)) * reachFactor;
        const sheetH = sheetW * 0.6;
        const forwardShift = isLaunching ? lp * rayDist * 0.36 : 0;

        ctx.save();
        ctx.translate(handX + sxShake * 0.45, handY + syShake * 0.45);
        ctx.rotate(rayAngle);
        ctx.translate(forwardShift, 0);

        const drawScreenVortex = (
          tex: HTMLCanvasElement,
          originXPct: number,
          alpha: number
        ) => {
          if (alpha <= 0.01) return;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.min(1, alpha * tierFade);
          const drawW = tex === assets.tier1Stream ? sheetW * 0.84 : sheetW;
          ctx.drawImage(tex, -drawW * originXPct, -sheetH * 0.5, drawW, sheetH);
          ctx.restore();
        };

        // Screen-only blending dissolves all dark ash/backdrop into 100% transparent air—zero square photo!
        const energyIntensity = tier === 1 ? 0.45 : tier === 2 ? 0.72 : 0.88;
        drawScreenVortex(texA, originA, energyIntensity * (1 - blend * 0.72));
        drawScreenVortex(texB, originB, energyIntensity * (0.28 + blend * 0.72));
        ctx.restore();
      }

      // 4. Whole upright armored Hero drawn cleanly IN FRONT so you always see him casting by his hand
      if (heroRenderParams) {
        const {
          sprite,
          heroW,
          heroH,
          heroAnchorX,
          heroAnchorY,
          heroTilt,
          chestLocalX,
          chestLocalY,
        } = heroRenderParams;
        ctx.save();
        ctx.translate(heroAnchorX, heroAnchorY);
        ctx.scale(dirSign, 1);
        ctx.rotate(heroTilt);
        ctx.globalAlpha = Math.min(1, 0.98 * tierFade + (isLaunching ? 0.04 : 0));
        ctx.drawImage(
          sprite.canvas,
          -heroW * 0.5 - chestLocalX,
          -heroH * 0.5 - chestLocalY,
          heroW,
          heroH
        );
        ctx.restore();
      }

      // 5. Blazing molten palm channel orb right on the Hero's hand
      const palmPulse = 0.88 + Math.sin(now * 0.022) * 0.14;
      const palmRadius = (tier === 3 ? 44 : tier === 2 ? 29 : 18) * palmPulse;
      const palmGrad = ctx.createRadialGradient(handX, handY, 2, handX, handY, palmRadius * 1.9);
      palmGrad.addColorStop(0, `rgba(255, 251, 220, ${0.98 * tierFade})`);
      palmGrad.addColorStop(0.32, `rgba(251, 146, 60, ${0.88 * tierFade})`);
      palmGrad.addColorStop(0.7, `rgba(234, 88, 12, ${0.44 * tierFade})`);
      palmGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = palmGrad;
      ctx.beginPath();
      ctx.arc(handX, handY, palmRadius * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6. Real painted molten rock+tail projectiles (100% transparent backgrounds) spreading from his hand
      const spreadScale =
        tier === 1 ? 0.38 + (curHold / 2000) * 0.24 : tier === 2 ? 0.92 : 1.42;
      const streamLength =
        rayDist * (isLaunching ? 1.25 : tier === 1 ? 0.76 : tier === 2 ? 1.02 : 1.26);
      const cosA = Math.cos(rayAngle);
      const sinA = Math.sin(rayAngle);

      for (const p of ROCK_PARTICLES) {
        if (p.tierMin > tier) continue;
        const tierLocalRatio =
          p.tierMin === 1
            ? Math.min(1, curHold / 1400)
            : p.tierMin === 2
              ? Math.min(1, Math.max(0, (curHold - 2000) / 1400))
              : Math.min(1, Math.max(0, (curHold - 4000) / 1400));
        if (tierLocalRatio <= 0.05) continue;

        const cycle = (now * 0.00085 * p.speed + p.phase) % 1;
        const travel = isLaunching ? Math.min(1.15, cycle * 0.45 + lp * 0.9) : cycle;
        const coneSpread = (95 + vw * 0.24 * spreadScale) * (0.08 + travel * 0.96);

        const along = travel * streamLength;
        const perp = p.laneOffset * coneSpread;
        const px = handX + cosA * along - sinA * perp + sxShake * 0.35;
        const py = handY + sinA * along + cosA * perp + syShake * 0.35;

        const rockAlpha =
          Math.sin(Math.min(1, travel) * Math.PI) * tierLocalRatio * tierFade;
        if (rockAlpha <= 0.02) continue;

        // Point rock head along its actual radial trajectory away from the Hero's hand
        const flightAngle = Math.atan2(py - handY, px - handX);
        const rSize = p.size * (0.76 + tier * 0.22) * (0.68 + travel * 0.54);

        const sprite = assets?.rockSprites[p.spriteIndex] ?? assets?.rockSprites[p.spriteIndex % (assets?.rockSprites.length || 1)];
        if (sprite) {
          const drawH = rSize * 2.18;
          const drawW = drawH * (sprite.canvas.width / Math.max(1, sprite.canvas.height));
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(flightAngle - sprite.naturalAngleRad);
          ctx.globalAlpha = Math.min(1, rockAlpha * 1.12);
          ctx.drawImage(
            sprite.canvas,
            -drawW * sprite.headXPct,
            -drawH * sprite.headYPct,
            drawW,
            drawH
          );
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = `rgba(251, 146, 60, ${rockAlpha * 0.85})`;
          ctx.beginPath();
          ctx.arc(px, py, rSize * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 6. Tier-up pulse rings at the Hero's hand & Launch detonation shockwave at the Enemy
      if (isLaunching) {
        const ringRadius = 40 + lp * Math.max(vw, vh) * 0.45;
        const ringAlpha = Math.max(0, 1 - lp) * 0.92;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle =
          tier === 3
            ? `rgba(254, 240, 138, ${ringAlpha})`
            : `rgba(251, 146, 60, ${ringAlpha})`;
        ctx.lineWidth = (1 - lp) * (tier === 3 ? 16 : 10);
        ctx.beginPath();
        ctx.arc(tx, ty, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        const nearTier2 = curHold >= 2000 && curHold < 2380;
        const nearTier3 = curHold >= 4000 && curHold < 4420;
        if (nearTier2 || nearTier3) {
          const pulseP = nearTier3 ? (curHold - 4000) / 420 : (curHold - 2000) / 380;
          const pulseR = 26 + pulseP * Math.min(vw, vh) * 0.32;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - pulseP) * 0.9})`;
          ctx.lineWidth = 8 * (1 - pulseP);
          ctx.beginPath();
          ctx.arc(handX, handY, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active, launching, assetsReady, customHeroSprite]);

  if (!active && !launching) return null;

  const tier = getSuperPowerTierFromHoldMs(holdMs);
  const metrics = computeSuperPowerStrikeMetrics(casterAttack, baseDamage, holdMs, 1);
  const tierTitle =
    tier === 3
      ? 'TIER 3 · FULL SUPER POWER LAUNCHED!'
      : tier === 2
        ? 'TIER 2 · ROCK FIRE UPGRADED!'
        : 'TIER 1 · SMALL ROCK SPREAD';
  const clampedHoldSec = (holdMs / 1000).toFixed(1);
  const maxHoldSec = (effectiveMaxHoldMs / 1000).toFixed(1);
  const unitCapSec = (unitCapMs / 1000).toFixed(0);

  return (
    <div
      data-testid="super-power-hold-overlay"
      data-tier={tier}
      className="fixed inset-0 z-[120] pointer-events-none select-none"
      aria-live="polite"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Charge Meter HUD anchored cleanly near bottom-center so Hero & rock barrage stay unobstructed */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[min(92vw,470px)] rounded-xl border border-amber-400/70 bg-gradient-to-b from-[#1e120c]/95 via-[#130b08]/95 to-[#0b0604]/95 px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.92),0_0_28px_rgba(249,115,22,0.45)]">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-400 animate-pulse shrink-0" />
            <span className="font-display text-xs font-bold tracking-wider text-amber-200">
              {casterName} · EXTRACT Z3 SUPER POWER
            </span>
          </div>
          <span className="font-mono-nums text-xs font-bold text-orange-300">
            {launching ? 'LAUNCHED!' : `${clampedHoldSec}s / ${maxHoldSec}s`}
          </span>
        </div>

        <div className="flex items-center justify-between text-[10.5px] font-display font-bold tracking-wider mb-2">
          <span
            className={
              tier === 3
                ? 'text-yellow-300'
                : tier === 2
                  ? 'text-orange-300'
                  : 'text-amber-200/90'
            }
          >
            {tierTitle}
          </span>
          <span className="font-mono-nums text-amber-100">
            {metrics.primaryDamage} DMG
            {metrics.splashScope === 'adjacent'
              ? ` + ${metrics.splashDamage} ADJ ROCKS`
              : metrics.splashScope === 'all'
                ? ` + ${metrics.splashDamage} ALL ENEMIES`
                : ''}
          </span>
        </div>

        {/* 3 Segmented 2-Second Tier Bars (0-2s, 2-4s, 4-6s) */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { tierNum: 1, minMs: 0, maxMs: 2000, label: '0–2s · Small' },
            { tierNum: 2, minMs: 2000, maxMs: 4000, label: '2–4s · Upgrade' },
            { tierNum: 3, minMs: 4000, maxMs: 6000, label: '4–6s · Full' },
          ].map((seg) => {
            const unlocked = effectiveMaxHoldMs > seg.minMs;
            const fillPct = unlocked
              ? Math.max(
                  0,
                  Math.min(100, ((holdMs - seg.minMs) / (seg.maxMs - seg.minMs)) * 100)
                )
              : 0;
            return (
              <div key={seg.tierNum} className="space-y-1">
                <div className="relative h-2.5 rounded-full bg-black/75 border border-amber-500/35 overflow-hidden">
                  {unlocked ? (
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${fillPct}%`,
                        background:
                          seg.tierNum === 3
                            ? 'linear-gradient(90deg, #f97316, #fef08a)'
                            : seg.tierNum === 2
                              ? 'linear-gradient(90deg, #ea580c, #fb923c)'
                              : 'linear-gradient(90deg, #b45309, #f59e0b)',
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-stone-900/80">
                      <Lock className="w-2.5 h-2.5 text-stone-500" />
                    </div>
                  )}
                </div>
                <div className="text-[9px] font-display font-bold tracking-wider text-center text-[#c9b69a]">
                  {seg.label}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between text-[9.5px] text-amber-200/80">
          <span>
            {launching
              ? 'Impact unleashed across enemy lines!'
              : 'Keep holding Left-Click to grow fiery rocks · Release to launch'}
          </span>
          {unitCapMs < 6000 && (
            <span className="inline-flex items-center gap-1 text-amber-300 font-display font-bold">
              <Zap className="w-3 h-3" />
              Cap {unitCapSec}s (Use Upgrade +2s)
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
