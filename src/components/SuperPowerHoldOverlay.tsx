import React, { useEffect, useRef, useState } from 'react';
import { Flame, Lock, Snowflake, Zap } from 'lucide-react';
import {
  ensureExtractZ3SuperAssets,
  getCachedExtractZ3SuperAssets,
  type ExtractZ3HeroSprite,
  type ExtractZ3RockSprite,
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
  /** Optional Extract Auto multi-frame strike strip: plays intro frames at charge start then holds climax casting pose. */
  introStripUrl?: string | null;
  introFrameCount?: number;
  introHoldFrameIndex?: number;
  /** Optional pre-cut horizontal transparent projectile strip replacing Terrabane's smoky panel rock crops. */
  rocksStripUrl?: string | null;
  rocksFrameCount?: number;
  themeVariant?: 'caldera' | 'hellfire' | 'venom' | 'frost';
  chargeStyle?: 'rock-barrage' | 'palm-vortex-circle' | 'hydra-venom' | 'mouth-cryo-beam';
}

const customHeroSpriteCache = new Map<string, ExtractZ3HeroSprite>();
const customHeroLoadPromises = new Map<string, Promise<ExtractZ3HeroSprite | null>>();

const customIntroFramesCache = new Map<string, HTMLCanvasElement[]>();
const customIntroLoadPromises = new Map<string, Promise<HTMLCanvasElement[] | null>>();

const customRocksCache = new Map<string, ExtractZ3RockSprite[]>();
const customRocksLoadPromises = new Map<string, Promise<ExtractZ3RockSprite[] | null>>();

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

function loadCustomStripFrames(url: string, frameCount = 6): Promise<HTMLCanvasElement[] | null> {
  const key = `${url}#${frameCount}`;
  const cached = customIntroFramesCache.get(key);
  if (cached) return Promise.resolve(cached);
  const pending = customIntroLoadPromises.get(key);
  if (pending) return pending;
  const promise = new Promise<HTMLCanvasElement[] | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const finish = (frames: HTMLCanvasElement[] | null) => {
      customIntroLoadPromises.delete(key);
      if (frames) customIntroFramesCache.set(key, frames);
      resolve(frames);
    };
    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width || 2400;
        const natH = img.naturalHeight || img.height || 400;
        const count = Math.max(1, frameCount);
        const fw = Math.max(1, Math.floor(natW / count));
        const out: HTMLCanvasElement[] = [];
        for (let i = 0; i < count; i++) {
          const c = document.createElement('canvas');
          c.width = fw;
          c.height = natH;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, i * fw, 0, fw, natH, 0, 0, fw, natH);
          }
          out.push(c);
        }
        finish(out);
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
  customIntroLoadPromises.set(key, promise);
  return promise;
}

function loadCustomRockSprites(url: string, frameCount = 4): Promise<ExtractZ3RockSprite[] | null> {
  const key = `${url}#${frameCount}`;
  const cached = customRocksCache.get(key);
  if (cached) return Promise.resolve(cached);
  const pending = customRocksLoadPromises.get(key);
  if (pending) return pending;
  const promise = loadCustomStripFrames(url, frameCount)
    .then((frames) => {
      customRocksLoadPromises.delete(key);
      if (!frames || frames.length === 0) return null;
      const sprites: ExtractZ3RockSprite[] = frames.map((canvas) => ({
        canvas,
        headXPct: 0.72,
        headYPct: 0.5,
        naturalAngleRad: 0,
      }));
      customRocksCache.set(key, sprites);
      return sprites;
    })
    .catch(() => {
      customRocksLoadPromises.delete(key);
      return null;
    });
  customRocksLoadPromises.set(key, promise);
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
  introStripUrl = null,
  introFrameCount = 6,
  introHoldFrameIndex = 3,
  rocksStripUrl = null,
  rocksFrameCount = 4,
  themeVariant = 'caldera',
  chargeStyle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<ExtractZ3SuperAssets | null>(getCachedExtractZ3SuperAssets());
  const [assetsReady, setAssetsReady] = useState(Boolean(assetsRef.current));
  const [customHeroSprite, setCustomHeroSprite] = useState<ExtractZ3HeroSprite | null>(() =>
    heroUrl ? customHeroSpriteCache.get(heroUrl) ?? null : null
  );
  const customHeroRef = useRef<ExtractZ3HeroSprite | null>(customHeroSprite);
  customHeroRef.current = customHeroSprite;

  const [introFrames, setIntroFrames] = useState<HTMLCanvasElement[] | null>(() =>
    introStripUrl ? customIntroFramesCache.get(`${introStripUrl}#${introFrameCount}`) ?? null : null
  );
  const introFramesRef = useRef<HTMLCanvasElement[] | null>(introFrames);
  introFramesRef.current = introFrames;

  const [customRockSprites, setCustomRockSprites] = useState<ExtractZ3RockSprite[] | null>(() =>
    rocksStripUrl ? customRocksCache.get(`${rocksStripUrl}#${rocksFrameCount}`) ?? null : null
  );
  const customRocksRef = useRef<ExtractZ3RockSprite[] | null>(customRockSprites);
  customRocksRef.current = customRockSprites;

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

  useEffect(() => {
    if (!introStripUrl) {
      setIntroFrames(null);
      return;
    }
    const key = `${introStripUrl}#${introFrameCount}`;
    const cached = customIntroFramesCache.get(key);
    if (cached) {
      setIntroFrames(cached);
      return;
    }
    let cancelled = false;
    void loadCustomStripFrames(introStripUrl, introFrameCount).then((frames) => {
      if (!cancelled && frames) setIntroFrames(frames);
    });
    return () => {
      cancelled = true;
    };
  }, [introStripUrl, introFrameCount]);

  const [customBeamFrames, setCustomBeamFrames] = useState<HTMLCanvasElement[] | null>(() =>
    rocksStripUrl && chargeStyle === 'mouth-cryo-beam'
      ? customIntroFramesCache.get(`${rocksStripUrl}#${rocksFrameCount}`) ?? null
      : null
  );
  const customBeamFramesRef = useRef<HTMLCanvasElement[] | null>(customBeamFrames);
  customBeamFramesRef.current = customBeamFrames;

  useEffect(() => {
    if (!rocksStripUrl) {
      setCustomRockSprites(null);
      setCustomBeamFrames(null);
      return;
    }
    const key = `${rocksStripUrl}#${rocksFrameCount}`;
    if (chargeStyle === 'mouth-cryo-beam') {
      setCustomRockSprites(null);
      const cachedFrames = customIntroFramesCache.get(key);
      if (cachedFrames) {
        setCustomBeamFrames(cachedFrames);
        return;
      }
      let cancelled = false;
      void loadCustomStripFrames(rocksStripUrl, rocksFrameCount).then((frames) => {
        if (!cancelled && frames) setCustomBeamFrames(frames);
      });
      return () => {
        cancelled = true;
      };
    }
    setCustomBeamFrames(null);
    const cached = customRocksCache.get(key);
    if (cached) {
      setCustomRockSprites(cached);
      return;
    }
    let cancelled = false;
    void loadCustomRockSprites(rocksStripUrl, rocksFrameCount).then((sprites) => {
      if (!cancelled && sprites) setCustomRockSprites(sprites);
    });
    return () => {
      cancelled = true;
    };
  }, [rocksStripUrl, rocksFrameCount, chargeStyle]);

  const latestPropsRef = useRef({
    active,
    holdMs,
    unitCapMs,
    effectiveMaxHoldMs,
    launching,
    launchProgress,
    fromPos,
    toPos,
    introHoldFrameIndex,
    themeVariant,
    chargeStyle,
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
    introHoldFrameIndex,
    themeVariant,
    chargeStyle,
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
        introHoldFrameIndex: holdFrameIdx,
        themeVariant: activeTheme,
        chargeStyle: explicitStyle,
      } = latestPropsRef.current;

      const resolvedStyle =
        explicitStyle ??
        (activeTheme === 'hellfire'
          ? 'palm-vortex-circle'
          : activeTheme === 'venom'
            ? 'hydra-venom'
            : activeTheme === 'frost'
              ? 'mouth-cryo-beam'
              : 'rock-barrage');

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
      const isHellfire = activeTheme === 'hellfire';
      const isVenom = activeTheme === 'venom';
      const isFrost = activeTheme === 'frost';

      // 1. Subtle ambient elemental vignette (keeps battlefield clearly visible behind transparent sprites)
      const vignetteAlpha = (0.14 + tier * 0.06 + totalRatio * 0.12) * tierFade;
      const bgGrad = ctx.createRadialGradient(
        vw * 0.5,
        vh * 0.45,
        vw * 0.16,
        vw * 0.5,
        vh * 0.5,
        Math.max(vw, vh) * 0.8
      );
      bgGrad.addColorStop(
        0,
        isFrost
          ? `rgba(56, 189, 248, ${vignetteAlpha * 0.24})`
          : isVenom
            ? `rgba(16, 185, 129, ${vignetteAlpha * 0.22})`
            : isHellfire
              ? `rgba(239, 68, 68, ${vignetteAlpha * 0.22})`
              : `rgba(249, 115, 22, ${vignetteAlpha * 0.2})`
      );
      bgGrad.addColorStop(
        0.65,
        isFrost
          ? `rgba(12, 74, 110, ${vignetteAlpha * 0.42})`
          : isVenom
            ? `rgba(88, 28, 135, ${vignetteAlpha * 0.36})`
            : isHellfire
              ? `rgba(127, 29, 29, ${vignetteAlpha * 0.42})`
              : `rgba(124, 45, 18, ${vignetteAlpha * 0.36})`
      );
      bgGrad.addColorStop(
        1,
        isFrost
          ? `rgba(3, 12, 24, ${vignetteAlpha * 0.8})`
          : isVenom
            ? `rgba(4, 14, 10, ${vignetteAlpha * 0.78})`
            : `rgba(10, 3, 2, ${vignetteAlpha * 0.74})`
      );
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
      const customRocks = customRocksRef.current;
      const activeIntroFrames = introFramesRef.current;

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
        const heroTilt = isHellfire ? -0.025 : -0.06;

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

        // Ambient elemental aura behind Hero
        const auraR = heroH * (0.48 + tier * 0.1);
        const auraGrad = ctx.createRadialGradient(
          heroAnchorX,
          heroAnchorY - heroH * 0.06,
          heroW * 0.1,
          heroAnchorX,
          heroAnchorY - heroH * 0.06,
          auraR
        );
        auraGrad.addColorStop(
          0,
          isFrost
            ? `rgba(125, 211, 252, ${(0.48 + tier * 0.14) * tierFade})`
            : isVenom
              ? `rgba(52, 211, 153, ${(0.42 + tier * 0.14) * tierFade})`
              : isHellfire
                ? `rgba(251, 113, 36, ${(0.46 + tier * 0.14) * tierFade})`
                : `rgba(251, 146, 60, ${(0.4 + tier * 0.14) * tierFade})`
        );
        auraGrad.addColorStop(
          0.5,
          isFrost
            ? `rgba(14, 165, 233, ${(0.28 + tier * 0.1) * tierFade})`
            : isVenom
              ? `rgba(124, 58, 237, ${(0.24 + tier * 0.09) * tierFade})`
              : isHellfire
                ? `rgba(220, 38, 38, ${(0.24 + tier * 0.1) * tierFade})`
                : `rgba(234, 88, 12, ${(0.2 + tier * 0.08) * tierFade})`
        );
        auraGrad.addColorStop(1, 'rgba(10, 10, 18, 0)');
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

      // 3. Per-character Signature Manifestation (behind Hero silhouette OR channeling to target):
      if (resolvedStyle === 'palm-vortex-circle') {
        // MALAKOR LVL 6: Subtle target lock tether during hold; full concentrated inferno nova beam ONLY on release!
        if (isLaunching) {
          ctx.save();
          ctx.translate(handX + sxShake * 0.3, handY + syShake * 0.3);
          ctx.rotate(rayAngle);
          ctx.globalCompositeOperation = 'screen';
          const beamLen = rayDist * (1.06 + lp * 0.25);
          const halfW = tier === 3 ? 68 : tier === 2 ? 48 : 30;
          const releaseGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
          releaseGrad.addColorStop(0, `rgba(255, 250, 210, ${0.95 * tierFade})`);
          releaseGrad.addColorStop(0.35, `rgba(251, 146, 60, ${0.85 * tierFade})`);
          releaseGrad.addColorStop(0.8, `rgba(220, 38, 38, ${0.6 * tierFade})`);
          releaseGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
          ctx.fillStyle = releaseGrad;
          ctx.beginPath();
          ctx.moveTo(0, -halfW * 0.45);
          ctx.lineTo(beamLen, -halfW * 1.45);
          ctx.lineTo(beamLen, halfW * 1.45);
          ctx.lineTo(0, halfW * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = `rgba(251, 113, 36, ${(0.18 + tier * 0.08) * tierFade})`;
          ctx.setLineDash([10, 10]);
          ctx.lineDashOffset = -now * 0.08;
          ctx.lineWidth = tier === 3 ? 2.4 : 1.5;
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.restore();
        }
      } else if (resolvedStyle === 'hydra-venom') {
        // BLIGHTFANG LVL 6: Tri-Hydra Serpentine Venom Streams & Pale-Violet Storm Lightning!
        const reachFactor = isLaunching
          ? 1.06 + lp * 0.3
          : tier === 1
            ? 0.56 + (curHold / 2000) * 0.32
            : tier === 2
              ? 0.92 + ((curHold - 2000) / 2000) * 0.18
              : 1.08 + ((curHold - 4000) / 2000) * 0.14;
        const beamLen = rayDist * reachFactor;
        const serpentCount = tier === 3 ? 3 : tier === 2 ? 2 : 1;

        ctx.save();
        ctx.translate(handX + sxShake * 0.35, handY + syShake * 0.35);
        ctx.rotate(rayAngle);
        ctx.globalCompositeOperation = 'screen';

        const corridorGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
        corridorGrad.addColorStop(0, `rgba(110, 231, 183, ${(0.46 + tier * 0.12) * tierFade})`);
        corridorGrad.addColorStop(0.55, `rgba(16, 185, 129, ${(0.28 + tier * 0.08) * tierFade})`);
        corridorGrad.addColorStop(0.85, `rgba(139, 92, 246, ${(0.2 + tier * 0.06) * tierFade})`);
        corridorGrad.addColorStop(1, 'rgba(76, 29, 149, 0)');
        ctx.fillStyle = corridorGrad;
        const coneH = tier === 3 ? 95 : tier === 2 ? 64 : 38;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(beamLen, -coneH);
        ctx.lineTo(beamLen, coneH);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();

        for (let s = 0; s < serpentCount; s++) {
          const laneSign = serpentCount === 1 ? 0 : s === 0 ? -1 : s === 1 ? 1 : 0;
          const phase = now * 0.0085 + s * 2.1;
          const waveAmp = (12 + tier * 9) * (s === 2 ? 0.55 : 1);
          const steps = 22;

          ctx.strokeStyle =
            s === 2
              ? `rgba(167, 243, 208, ${(0.7 + tier * 0.1) * tierFade})`
              : `rgba(34, 197, 94, ${(0.68 + tier * 0.1) * tierFade})`;
          ctx.lineWidth = tier === 3 ? 11 : tier === 2 ? 8 : 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const frac = i / steps;
            const px = frac * beamLen;
            const py =
              laneSign * (18 + frac * (tier === 3 ? 38 : 22)) +
              Math.sin(frac * 9.5 - phase) * waveAmp * (0.25 + frac * 0.75);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          const endY =
            laneSign * (tier === 3 ? 56 : 40) + Math.sin(9.5 - phase) * waveAmp;
          ctx.fillStyle = `rgba(220, 252, 231, ${0.95 * tierFade})`;
          ctx.beginPath();
          ctx.moveTo(beamLen + 14, endY);
          ctx.lineTo(beamLen - 16, endY - 10);
          ctx.lineTo(beamLen - 8, endY);
          ctx.lineTo(beamLen - 16, endY + 10);
          ctx.closePath();
          ctx.fill();
        }

        const boltCount = tier === 3 ? 3 : tier === 2 ? 2 : 1;
        for (let b = 0; b < boltCount; b++) {
          ctx.strokeStyle = `rgba(221, 214, 254, ${(0.62 + tier * 0.12) * tierFade})`;
          ctx.lineWidth = tier === 3 ? 2.6 : 1.7;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          const segs = 10;
          for (let k = 1; k <= segs; k++) {
            const frac = k / segs;
            const jitter =
              k === segs
                ? 0
                : Math.sin(now * 0.045 + k * 3.7 + b * 5.3) * (16 + tier * 10);
            ctx.lineTo(frac * beamLen, jitter);
          }
          ctx.stroke();
        }

        ctx.restore();
      } else if (resolvedStyle === 'mouth-cryo-beam') {
        // GLACIERMAW LVL 6: Real painted blue dragon fire jet streaming straight out of the roaring jaws!
        const beamFrames = customBeamFramesRef.current;
        const beamLen =
          rayDist *
          (isLaunching
            ? 1.0 + lp * 0.14
            : tier === 1
              ? 0.44 + (curHold / 2000) * 0.2
              : tier === 2
                ? 0.72 + ((curHold - 2000) / 2000) * 0.18
                : 0.96 + ((curHold - 4000) / 2000) * 0.1);

        ctx.save();
        ctx.translate(handX + sxShake * 0.24, handY + syShake * 0.24);
        ctx.rotate(rayAngle);
        // Keep flames curling naturally upright even when aimed leftward
        if (Math.cos(rayAngle) < 0) {
          ctx.scale(1, -1);
        }
        ctx.globalCompositeOperation = 'screen';

        if (beamFrames && beamFrames.length >= 6) {
          // Use strictly directional streaming plumes (0, 1, 2, 3, 5) — reserve Frame 4 for target blast!
          const tierPool = isLaunching
            ? [3, 2, 5]
            : tier === 1
              ? [0, 1]
              : tier === 2
                ? [1, 3, 2]
                : [3, 2, 3, 1];
          const fps = isLaunching ? 13 : 8 + tier * 2;
          const phase = now * 0.001 * fps;
          const idxA = tierPool[Math.floor(phase) % tierPool.length];
          const idxB = tierPool[(Math.floor(phase) + 1) % tierPool.length];
          const frac = phase - Math.floor(phase);

          // Realistic focused jet thickness (never a stretched bloated 500px rectangle!)
          const jetBaseH = (isLaunching
            ? 110 + tier * 38
            : 66 + tier * 34) * Math.min(1.18, Math.max(0.72, beamLen / 460));

          const drawPlume = (
            frame: HTMLCanvasElement,
            lengthPx: number,
            heightPx: number,
            alpha: number,
            yOffsetPx = 0
          ) => {
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            // Anchor left nozzle tightly inside the roaring dragon mouth
            ctx.drawImage(frame, -14, -heightPx * 0.5 + yOffsetPx, lengthPx + 14, heightPx);
          };

          const flutter = Math.sin(now * 0.019) * 5;
          // Deep cobalt outer licking flame body
          drawPlume(beamFrames[idxB], beamLen * 1.02, jetBaseH * 1.32, 0.48 * tierFade, -flutter * 0.4);
          // Primary crossfaded roaring blue dragon fire stream
          drawPlume(beamFrames[idxA], beamLen, jetBaseH, (1 - frac * 0.42) * 0.96 * tierFade, 0);
          drawPlume(beamFrames[idxB], beamLen * 0.96, jetBaseH * 0.92, (0.36 + frac * 0.6) * tierFade, flutter * 0.35);
          // Tight incandescent white-cyan throat jet at the dragon jaws
          drawPlume(beamFrames[0], beamLen * 0.52, jetBaseH * 0.58, (isLaunching ? 0.96 : 0.78) * tierFade, 0);
        } else {
          // Soft white-blue throat flame fallback while sprites finish loading (zero geometric shapes)
          const softGrad = ctx.createLinearGradient(0, 0, beamLen * 0.65, 0);
          softGrad.addColorStop(0, `rgba(224, 242, 254, ${0.82 * tierFade})`);
          softGrad.addColorStop(0.45, `rgba(56, 189, 248, ${0.42 * tierFade})`);
          softGrad.addColorStop(1, 'rgba(3, 105, 161, 0)');
          ctx.fillStyle = softGrad;
          ctx.fillRect(0, -18, beamLen * 0.65, 36);
        }
        ctx.restore();

        // Stamp localized billowing blue dragon-fire impact blast right ON the enemy target (tx, ty)
        if (beamFrames && beamFrames.length >= 6 && (isLaunching || tier === 3)) {
          ctx.save();
          ctx.translate(tx + sxShake * 0.4, ty + syShake * 0.4);
          ctx.globalCompositeOperation = 'screen';
          const blastFrame = beamFrames[4];
          const bScale = isLaunching
            ? (195 + lp * 175) * (0.72 + tier * 0.14)
            : 155 + Math.sin(now * 0.022) * 16;
          const bH = bScale * (blastFrame.height / Math.max(1, blastFrame.width));
          ctx.globalAlpha = (isLaunching ? Math.sin(Math.min(1, lp) * Math.PI * 0.85) : 0.62) * tierFade;
          ctx.drawImage(blastFrame, -bScale * 0.58, -bH * 0.5, bScale, bH);
          ctx.restore();
        }
      } else if (assets && assets.frames.length >= 6) {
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

      // 4. Whole upright armored Hero drawn cleanly IN FRONT so you always see him casting by his hand.
      // When an Extract Auto intro strip is provided (Malakor LVL 6), animate frames 0 -> holdFrameIdx during the
      // opening 460ms wind-up, then lock smoothly onto the ultra-crisp full-res held casting pose for the rest of hold!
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

        const INTRO_DURATION_MS = 460;
        const FADE_START_MS = 320;
        const inIntroWindow =
          !isLaunching &&
          Boolean(activeIntroFrames && activeIntroFrames.length >= 2) &&
          curHold < INTRO_DURATION_MS;

        const heldHeroAlpha =
          inIntroWindow && curHold < FADE_START_MS
            ? 0
            : inIntroWindow
              ? Math.max(0, Math.min(1, (curHold - FADE_START_MS) / (INTRO_DURATION_MS - FADE_START_MS)))
              : 1;

        if (inIntroWindow && activeIntroFrames && heldHeroAlpha < 0.99) {
          const clampedMaxIdx = Math.max(
            0,
            Math.min(activeIntroFrames.length - 1, holdFrameIdx ?? 3)
          );
          const fFloat = Math.min(
            clampedMaxIdx,
            (curHold / INTRO_DURATION_MS) * (clampedMaxIdx + 0.65)
          );
          const fIdxA = Math.min(clampedMaxIdx, Math.floor(fFloat));
          const fIdxB = Math.min(clampedMaxIdx, fIdxA + 1);
          const frac = fFloat - fIdxA;
          const introSize = heroH * 1.06;

          ctx.save();
          ctx.translate(heroAnchorX, heroAnchorY);
          ctx.scale(dirSign, 1);
          ctx.rotate(heroTilt);
          ctx.globalAlpha = Math.max(0, (1 - heldHeroAlpha) * tierFade);
          if (fIdxA !== fIdxB && frac > 0.25) {
            const blend = (frac - 0.25) / 0.75;
            ctx.save();
            ctx.globalAlpha = Math.max(0, (1 - heldHeroAlpha) * (1 - blend) * tierFade);
            ctx.drawImage(activeIntroFrames[fIdxA], -introSize * 0.5, -introSize * 0.5, introSize, introSize);
            ctx.restore();
            ctx.save();
            ctx.globalAlpha = Math.max(0, (1 - heldHeroAlpha) * blend * tierFade);
            ctx.drawImage(activeIntroFrames[fIdxB], -introSize * 0.5, -introSize * 0.5, introSize, introSize);
            ctx.restore();
          } else {
            ctx.drawImage(activeIntroFrames[fIdxA], -introSize * 0.5, -introSize * 0.5, introSize, introSize);
          }
          ctx.restore();
        }

        if (heldHeroAlpha > 0.01) {
          ctx.save();
          ctx.translate(heroAnchorX, heroAnchorY);
          ctx.scale(dirSign, 1);
          ctx.rotate(heroTilt);
          ctx.globalAlpha = Math.min(1, 0.99 * heldHeroAlpha * tierFade + (isLaunching ? 0.04 : 0));
          ctx.drawImage(
            sprite.canvas,
            -heroW * 0.5 - chestLocalX,
            -heroH * 0.5 - chestLocalY,
            heroW,
            heroH
          );
          ctx.restore();
        }
      }

      // 5 & 6. Signature Palm Charge Focus & Projectiles (unique per character style!):
      const palmPulse = 0.9 + Math.sin(now * 0.022) * 0.12;
      if (resolvedStyle === 'palm-vortex-circle') {
        // MALAKOR LVL 6 SIGNATURE: Expanding multi-ring rotating Hellfire Vortex Circle right around his palm!
        const baseCircleR =
          tier === 1
            ? 52 + (curHold / 2000) * 26
            : tier === 2
              ? 82 + ((curHold - 2000) / 2000) * 38
              : 124 + ((curHold - 4000) / 2000) * 44;
        const circleR = baseCircleR * palmPulse * (isLaunching ? 1 + lp * 0.35 : 1);

        ctx.save();
        ctx.translate(handX, handY);
        ctx.globalCompositeOperation = 'screen';

        // Soft luminous radial hellfire sphere filling the hand circle
        const vortexGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, circleR * 1.15);
        vortexGlow.addColorStop(0, `rgba(255, 252, 224, ${0.98 * tierFade})`);
        vortexGlow.addColorStop(0.26, `rgba(251, 146, 60, ${0.88 * tierFade})`);
        vortexGlow.addColorStop(0.58, `rgba(220, 38, 38, ${(0.55 + tier * 0.08) * tierFade})`);
        vortexGlow.addColorStop(0.86, `rgba(153, 27, 27, ${0.28 * tierFade})`);
        vortexGlow.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = vortexGlow;
        ctx.beginPath();
        ctx.arc(0, 0, circleR * 1.15, 0, Math.PI * 2);
        ctx.fill();

        // Swirling logarithmic flame vortex arms spiraling around the palm circle (matches Frame 4 vortex!)
        const swirlArms = tier === 3 ? 6 : tier === 2 ? 5 : 4;
        const spinA = now * (tier === 3 ? 0.0052 : 0.0038);
        for (let a = 0; a < swirlArms; a++) {
          const baseAng = spinA + (a * Math.PI * 2) / swirlArms;
          ctx.strokeStyle =
            a % 2 === 0
              ? `rgba(254, 240, 138, ${(0.66 + tier * 0.08) * tierFade})`
              : `rgba(249, 115, 22, ${(0.6 + tier * 0.08) * tierFade})`;
          ctx.lineWidth = tier === 3 ? 5.2 : tier === 2 ? 4.0 : 3.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const f = s / 18;
            const r = circleR * (0.18 + f * 0.84);
            const ang = baseAng + f * 2.15;
            const sx = Math.cos(ang) * r;
            const sy = Math.sin(ang) * r;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }

        // Primary outer spinning Abyssal Rune Ring + 12 engraved sigil ticks
        ctx.save();
        ctx.rotate(-spinA * 0.7);
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.72 + tier * 0.08) * tierFade})`;
        ctx.lineWidth = tier === 3 ? 3.2 : 2.2;
        ctx.setLineDash([14, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, circleR * 0.94, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const tickCount = 12;
        for (let t = 0; t < tickCount; t++) {
          const ang = (t * Math.PI * 2) / tickCount;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * circleR * 0.86, Math.sin(ang) * circleR * 0.86);
          ctx.lineTo(Math.cos(ang) * circleR * 1.04, Math.sin(ang) * circleR * 1.04);
          ctx.stroke();
        }
        ctx.restore();

        // Tier 2 & Tier 3 counter-rotating Crimson Halo Ring + inward-converging ember pull
        if (tier >= 2) {
          ctx.save();
          ctx.rotate(spinA * 0.95);
          ctx.strokeStyle = `rgba(248, 113, 113, ${(0.65 + tier * 0.1) * tierFade})`;
          ctx.lineWidth = tier === 3 ? 3.6 : 2.5;
          ctx.setLineDash([20, 10]);
          ctx.beginPath();
          ctx.arc(0, 0, circleR * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          const pullCount = tier === 3 ? 10 : 6;
          for (let p = 0; p < pullCount; p++) {
            const pCycle = 1 - ((now * 0.0014 + p / pullCount) % 1); // inward spiral toward palm
            const ang = spinA * 1.2 + (p * Math.PI * 2) / pullCount + pCycle * 1.1;
            const rOuter = circleR * (0.3 + pCycle * 1.05);
            const rInner = Math.max(8, rOuter - 22);
            ctx.strokeStyle = `rgba(254, 215, 170, ${(1 - pCycle * 0.6) * 0.72 * tierFade})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
            ctx.lineTo(Math.cos(ang + 0.18) * rInner, Math.sin(ang + 0.18) * rInner);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (resolvedStyle === 'hydra-venom') {
        // BLIGHTFANG LVL 6 SIGNATURE: Compact Venom Core + Triple Hydra Spectral Crown Seals around Claw
        const orbR = (tier === 3 ? 42 : tier === 2 ? 29 : 20) * palmPulse;
        const orbGrad = ctx.createRadialGradient(handX, handY, 2, handX, handY, orbR * 2.1);
        orbGrad.addColorStop(0, `rgba(236, 253, 245, ${0.98 * tierFade})`);
        orbGrad.addColorStop(0.32, `rgba(34, 197, 94, ${0.9 * tierFade})`);
        orbGrad.addColorStop(0.68, `rgba(124, 58, 237, ${0.52 * tierFade})`);
        orbGrad.addColorStop(1, 'rgba(6, 78, 59, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(handX, handY, orbR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Three orbiting venomous Hydra orbital fangs circling her outstretched claw
        const fangOrbit = now * 0.0045;
        const fangs = tier === 3 ? 3 : tier === 2 ? 2 : 1;
        for (let f = 0; f < fangs; f++) {
          const ang = fangOrbit + (f * Math.PI * 2) / fangs;
          const fx = handX + Math.cos(ang) * (orbR * 1.35);
          const fy = handY + Math.sin(ang) * (orbR * 1.35);
          ctx.fillStyle = `rgba(167, 243, 208, ${0.88 * tierFade})`;
          ctx.beginPath();
          ctx.arc(fx, fy, tier === 3 ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (resolvedStyle === 'mouth-cryo-beam') {
        // GLACIERMAW LVL 6: Pure glowing white-blue dragon-fire throat ignition (ZERO fake geometric hexagons!)
        const mawR = (tier === 3 ? 52 : tier === 2 ? 38 : 26) * palmPulse;
        ctx.save();
        ctx.translate(handX, handY);
        ctx.globalCompositeOperation = 'screen';

        // Core incandescent white-cyan heat deep inside the open jaws
        const throatGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, mawR * 1.9);
        throatGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * tierFade})`);
        throatGrad.addColorStop(0.24, `rgba(125, 211, 252, ${0.9 * tierFade})`);
        throatGrad.addColorStop(0.58, `rgba(29, 78, 216, ${0.46 * tierFade})`);
        throatGrad.addColorStop(1, 'rgba(30, 58, 138, 0)');
        ctx.fillStyle = throatGrad;
        ctx.beginPath();
        ctx.arc(0, 0, mawR * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Subtle flying blue-fire ember sparks whipping outward from the roaring mouth
        const sparkCount = tier === 3 ? 16 : tier === 2 ? 10 : 6;
        for (let i = 0; i < sparkCount; i++) {
          const cycle = (now * 0.0022 + i / sparkCount) % 1;
          const spread = Math.sin(i * 4.3 + now * 0.003) * 0.72;
          const ang = rayAngle + spread;
          const dist = 8 + cycle * (mawR * 2.2);
          const sx = Math.cos(ang) * dist;
          const sy = Math.sin(ang) * dist;
          const r = (1 - cycle) * (tier === 3 ? 4.2 : 3.0);
          ctx.fillStyle = i % 2 === 0
            ? `rgba(224, 242, 254, ${(1 - cycle) * 0.92 * tierFade})`
            : `rgba(56, 189, 248, ${(1 - cycle) * 0.85 * tierFade})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.8, r), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      } else {
        // TERRABANE LVL 6 ORIGINAL: Blazing molten palm orb + Fiery Boulders (ROCK_PARTICLES)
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

        const spreadScale =
          tier === 1 ? 0.38 + (curHold / 2000) * 0.24 : tier === 2 ? 0.92 : 1.42;
        const streamLength =
          rayDist * (isLaunching ? 1.25 : tier === 1 ? 0.76 : tier === 2 ? 1.02 : 1.26);
        const cosA = Math.cos(rayAngle);
        const sinA = Math.sin(rayAngle);
        const activeRockPool =
          customRocks && customRocks.length > 0 ? customRocks : assets?.rockSprites ?? null;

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

          const flightAngle = Math.atan2(py - handY, px - handX);
          const rSize = p.size * (0.76 + tier * 0.22) * (0.68 + travel * 0.54);

          const sprite =
            activeRockPool && activeRockPool.length > 0
              ? activeRockPool[p.spriteIndex % activeRockPool.length]
              : undefined;
          if (sprite) {
            const drawH = rSize * (customRocks ? 2.4 : 2.18);
            const drawW = drawH * (sprite.canvas.width / Math.max(1, sprite.canvas.height));
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(flightAngle - sprite.naturalAngleRad);
            ctx.globalAlpha = Math.min(1, rockAlpha * 1.15);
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
      }

      // 7. Tier-up pulse rings at the Hero's hand & Launch detonation shockwave at the Enemy
      if (isLaunching) {
        const ringRadius = 40 + lp * Math.max(vw, vh) * 0.45;
        const ringAlpha = Math.max(0, 1 - lp) * 0.92;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle =
          isFrost
            ? `rgba(125, 211, 252, ${ringAlpha})`
            : isVenom
              ? `rgba(74, 222, 128, ${ringAlpha})`
              : tier === 3
                ? `rgba(254, 240, 138, ${ringAlpha})`
                : isHellfire
                  ? `rgba(239, 68, 68, ${ringAlpha})`
                  : `rgba(251, 146, 60, ${ringAlpha})`;
        ctx.lineWidth = (1 - lp) * (tier === 3 ? 16 : 10);
        ctx.beginPath();
        ctx.arc(tx, ty, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        if (isFrost) {
          ctx.strokeStyle = `rgba(224, 242, 254, ${ringAlpha * 0.85})`;
          ctx.lineWidth = (1 - lp) * 7;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3 + lp * 0.7;
            const px = tx + Math.cos(ang) * ringRadius * 0.78;
            const py = ty + Math.sin(ang) * ringRadius * 0.78;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (isVenom) {
          ctx.strokeStyle = `rgba(196, 181, 253, ${ringAlpha * 0.8})`;
          ctx.lineWidth = (1 - lp) * 6;
          ctx.beginPath();
          ctx.arc(tx, ty, ringRadius * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        const nearTier2 = curHold >= 2000 && curHold < 2380;
        const nearTier3 = curHold >= 4000 && curHold < 4420;
        if (nearTier2 || nearTier3) {
          const pulseP = nearTier3 ? (curHold - 4000) / 420 : (curHold - 2000) / 380;
          const pulseR = 26 + pulseP * Math.min(vw, vh) * 0.32;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = isFrost
            ? `rgba(186, 230, 253, ${(1 - pulseP) * 0.92})`
            : isVenom
              ? `rgba(167, 243, 208, ${(1 - pulseP) * 0.9})`
              : `rgba(254, 240, 138, ${(1 - pulseP) * 0.9})`;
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
  }, [active, launching, assetsReady, customHeroSprite, introFrames, customRockSprites, customBeamFrames]);

  if (!active && !launching) return null;

  const tier = getSuperPowerTierFromHoldMs(holdMs);
  const metrics = computeSuperPowerStrikeMetrics(casterAttack, baseDamage, holdMs, 1);
  const isHellfireVariant = themeVariant === 'hellfire';
  const isVenomVariant = themeVariant === 'venom';
  const isFrostVariant = themeVariant === 'frost';
  const tierTitle = isFrostVariant
    ? tier === 3
      ? 'TIER 3 · ABSOLUTE ZERO MAW UNLEASHED!'
      : tier === 2
        ? 'TIER 2 · CRYO-LANCE HELIX SURGE!'
        : 'TIER 1 · FROST INHALE (MOUTH)'
    : isVenomVariant
      ? tier === 3
        ? 'TIER 3 · TRI-HYDRA SOVEREIGN UNLEASHED!'
        : tier === 2
          ? 'TIER 2 · TWIN SERPENT VENOM SURGE!'
          : 'TIER 1 · TOXIC FANG ARC'
      : isHellfireVariant
        ? tier === 3
          ? 'TIER 3 · OVERLORD SINGULARITY UNLEASHED!'
          : tier === 2
            ? 'TIER 2 · ABYSSAL HAND VORTEX SEAL!'
            : 'TIER 1 · HELLFIRE CIRCLE CHARGE'
        : tier === 3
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
      data-theme={themeVariant}
      className="fixed inset-0 z-[120] pointer-events-none select-none"
      aria-live="polite"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Charge Meter HUD anchored cleanly near bottom-center */}
      <div
        className={`absolute bottom-24 left-1/2 -translate-x-1/2 w-[min(92vw,470px)] rounded-xl border bg-gradient-to-b px-4 py-3 ${
          isFrostVariant
            ? 'from-[#071a29]/95 via-[#05121e]/95 to-[#030a12]/95 border-sky-400/75 shadow-[0_12px_36px_rgba(0,0,0,0.92),0_0_28px_rgba(56,189,248,0.45)]'
            : isVenomVariant
              ? 'from-[#0b1f16]/95 via-[#07140e]/95 to-[#040a08]/95 border-emerald-400/75 shadow-[0_12px_36px_rgba(0,0,0,0.92),0_0_28px_rgba(16,185,129,0.45)]'
              : isHellfireVariant
                ? 'from-[#1e120c]/95 via-[#130b08]/95 to-[#0b0604]/95 border-red-500/75 shadow-[0_12px_36px_rgba(0,0,0,0.92),0_0_28px_rgba(239,68,68,0.45)]'
                : 'from-[#1e120c]/95 via-[#130b08]/95 to-[#0b0604]/95 border-amber-400/70 shadow-[0_12px_36px_rgba(0,0,0,0.92),0_0_28px_rgba(249,115,22,0.45)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            {isFrostVariant ? (
              <Snowflake className="w-4 h-4 animate-spin shrink-0 text-sky-300" style={{ animationDuration: '5s' }} />
            ) : isVenomVariant ? (
              <Zap className="w-4 h-4 animate-pulse shrink-0 text-emerald-400" />
            ) : (
              <Flame
                className={`w-4 h-4 animate-pulse shrink-0 ${
                  isHellfireVariant ? 'text-red-400' : 'text-orange-400'
                }`}
              />
            )}
            <span
              className={`font-display text-xs font-bold tracking-wider ${
                isFrostVariant
                  ? 'text-sky-200'
                  : isVenomVariant
                    ? 'text-emerald-200'
                    : 'text-amber-200'
              }`}
            >
              {casterName} · EXTRACT Z3 SUPER POWER
            </span>
          </div>
          <span
            className={`font-mono-nums text-xs font-bold ${
              isFrostVariant
                ? 'text-sky-300'
                : isVenomVariant
                  ? 'text-emerald-300'
                  : 'text-orange-300'
            }`}
          >
            {launching ? 'LAUNCHED!' : `${clampedHoldSec}s / ${maxHoldSec}s`}
          </span>
        </div>

        <div className="flex items-center justify-between text-[10.5px] font-display font-bold tracking-wider mb-2">
          <span
            className={
              isFrostVariant
                ? tier === 3
                  ? 'text-white'
                  : tier === 2
                    ? 'text-sky-200'
                    : 'text-sky-300/90'
                : isVenomVariant
                  ? tier === 3
                    ? 'text-emerald-200'
                    : tier === 2
                      ? 'text-violet-300'
                      : 'text-emerald-300/90'
                  : tier === 3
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
              ? isFrostVariant
                ? ` + ${metrics.splashDamage} ADJ FROST`
                : isVenomVariant
                  ? ` + ${metrics.splashDamage} ADJ VENOM`
                  : isHellfireVariant
                    ? ` + ${metrics.splashDamage} ADJ NOVA`
                    : ` + ${metrics.splashDamage} ADJ ROCKS`
              : metrics.splashScope === 'all'
                ? ` + ${metrics.splashDamage} ALL ENEMIES`
                : ''}
          </span>
        </div>

        {/* 3 Segmented 2-Second Tier Bars (0-2s, 2-4s, 4-6s) */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            {
              tierNum: 1,
              minMs: 0,
              maxMs: 2000,
              label: isFrostVariant
                ? '0–2s · Frost Inhale'
                : isVenomVariant
                  ? '0–2s · Venom Arc'
                  : isHellfireVariant
                    ? '0–2s · Hand Circle'
                    : '0–2s · Small',
            },
            {
              tierNum: 2,
              minMs: 2000,
              maxMs: 4000,
              label: isFrostVariant
                ? '2–4s · Cryo Helix'
                : isVenomVariant
                  ? '2–4s · Twin Fang'
                  : isHellfireVariant
                    ? '2–4s · Vortex Seal'
                    : '2–4s · Upgrade',
            },
            {
              tierNum: 3,
              minMs: 4000,
              maxMs: 6000,
              label: isFrostVariant
                ? '4–6s · Absolute Zero'
                : isVenomVariant
                  ? '4–6s · Tri-Hydra'
                  : isHellfireVariant
                    ? '4–6s · Singularity'
                    : '4–6s · Full',
            },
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
                <div
                  className={`relative h-2.5 rounded-full bg-black/75 overflow-hidden border ${
                    isFrostVariant
                      ? 'border-sky-400/45'
                      : isVenomVariant
                        ? 'border-emerald-500/40'
                        : 'border-amber-500/35'
                  }`}
                >
                  {unlocked ? (
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${fillPct}%`,
                        background: isFrostVariant
                          ? seg.tierNum === 3
                            ? 'linear-gradient(90deg, #0ea5e9, #f0f9ff)'
                            : seg.tierNum === 2
                              ? 'linear-gradient(90deg, #0284c7, #7dd3fc)'
                              : 'linear-gradient(90deg, #0c4a6e, #38bdf8)'
                          : isVenomVariant
                            ? seg.tierNum === 3
                              ? 'linear-gradient(90deg, #22c55e, #c4b5fd)'
                              : seg.tierNum === 2
                                ? 'linear-gradient(90deg, #10b981, #8b5cf6)'
                                : 'linear-gradient(90deg, #065f46, #10b981)'
                            : isHellfireVariant
                              ? seg.tierNum === 3
                                ? 'linear-gradient(90deg, #ef4444, #fde047)'
                                : seg.tierNum === 2
                                  ? 'linear-gradient(90deg, #b91c1c, #f97316)'
                                  : 'linear-gradient(90deg, #7f1d1d, #dc2626)'
                              : seg.tierNum === 3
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

        <div
          className={`mt-2 flex items-center justify-between text-[9.5px] ${
            isFrostVariant
              ? 'text-sky-200/85'
              : isVenomVariant
                ? 'text-emerald-200/85'
                : 'text-amber-200/80'
          }`}
        >
          <span>
            {launching
              ? 'Impact unleashed across enemy lines!'
              : isFrostVariant
                ? 'Inhaling sub-zero cryo beam from jaws · Release Left-Click to fire'
                : isVenomVariant
                  ? 'Channeling Tri-Hydra venom · Release Left-Click to strike'
                  : isHellfireVariant
                    ? 'Charging hand vortex circle · Release Left-Click to unleash inferno nova'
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
