import React, { useEffect, useRef } from 'react';
import type { TargetImpactArtworkId } from '../types/game';
import {
  targetImpactArtworkById,
  type TargetImpactArtworkOption,
} from '../game/targetImpactVisuals';

interface TargetImpactOverlayProps {
  artworkId: TargetImpactArtworkId;
  speed?: number;
  transparency?: number;
  variant?: 'board' | 'hero' | 'preview';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'flame' | 'ember' | 'smoke' | 'spark' | 'wisp';
  hueShift: number;
}

export const TargetImpactOverlay: React.FC<TargetImpactOverlayProps> = ({
  artworkId,
  speed = 1.25,
  transparency = 85,
  variant = 'board',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const art = targetImpactArtworkById(artworkId);

  useEffect(() => {
    if (artworkId === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(80, parent.clientWidth);
      const h = Math.max(80, parent.clientHeight);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();

    const spawnPerimeterParticle = (w: number, h: number): Particle => {
      const padX = w * 0.14;
      const padY = h * 0.14;
      const innerW = w - padX * 2;
      const innerH = h - padY * 2;

      // Bias spawn around card perimeter edges (top, left, right, bottom)
      const edgeRoll = Math.random();
      let x = padX + Math.random() * innerW;
      let y = padY + Math.random() * innerH;
      if (edgeRoll < 0.34) {
        // Top rim + corners
        x = padX + Math.random() * innerW;
        y = padY + (Math.random() - 0.5) * 14;
      } else if (edgeRoll < 0.6) {
        // Left rim
        x = padX + (Math.random() - 0.5) * 12;
        y = padY + Math.random() * innerH;
      } else if (edgeRoll < 0.86) {
        // Right rim
        x = padX + innerW + (Math.random() - 0.5) * 12;
        y = padY + Math.random() * innerH;
      } else {
        // Bottom rim
        x = padX + Math.random() * innerW;
        y = padY + innerH + (Math.random() - 0.5) * 10;
      }

      const style = art.styleKind;
      const roll = Math.random();
      if (style === 'smoke') {
        const isSmoke = roll < 0.65;
        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 18,
          vy: -(16 + Math.random() * 28),
          size: isSmoke ? 9 + Math.random() * 14 : 1.5 + Math.random() * 2.5,
          alpha: isSmoke ? 0.42 : 0.9,
          life: 0,
          maxLife: isSmoke ? 1.2 + Math.random() * 0.8 : 0.7 + Math.random() * 0.5,
          kind: isSmoke ? 'smoke' : 'ember',
          hueShift: Math.random(),
        };
      }

      if (style === 'lightning') {
        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 65,
          vy: (Math.random() - 0.5) * 65,
          size: 1.5 + Math.random() * 2.4,
          alpha: 0.95,
          life: 0,
          maxLife: 0.25 + Math.random() * 0.3,
          kind: 'spark',
          hueShift: Math.random(),
        };
      }

      if (style === 'radiance' || style === 'aegis') {
        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 14,
          vy: -(18 + Math.random() * 26),
          size: 2 + Math.random() * 3.5,
          alpha: 0.85,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.6,
          kind: 'wisp',
          hueShift: Math.random(),
        };
      }

      if (style === 'acid-corrosion') {
        const isMist = roll < 0.28;
        const isDrip = !isMist && roll < 0.65;
        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 12,
          vy: isDrip ? 8 + Math.random() * 20 : -(6 + Math.random() * 14),
          size: isMist ? 6 + Math.random() * 9 : isDrip ? 1.6 + Math.random() * 2.2 : 2 + Math.random() * 3.2,
          alpha: isMist ? 0.34 : 0.92,
          life: 0,
          maxLife: isMist ? 0.9 + Math.random() * 0.6 : 0.55 + Math.random() * 0.5,
          kind: isMist ? 'smoke' : 'ember',
          hueShift: Math.random(),
        };
      }

      // Flame, hellfire, volcanic, slash, hex, venom, void
      const isSmoke = roll < (style === 'hellfire' ? 0.34 : 0.18);
      const isEmber = !isSmoke && roll < 0.52;
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * (style === 'hellfire' ? 32 : 22),
        vy: -(24 + Math.random() * (style === 'flame' || style === 'hellfire' ? 52 : 36)),
        size: isSmoke
          ? 8 + Math.random() * 11
          : isEmber
          ? 1.5 + Math.random() * 2.4
          : 5 + Math.random() * 8.5,
        alpha: isSmoke ? 0.38 : 0.92,
        life: 0,
        maxLife: isSmoke ? 0.9 + Math.random() * 0.6 : isEmber ? 0.75 + Math.random() * 0.55 : 0.42 + Math.random() * 0.38,
        kind: isSmoke ? 'smoke' : isEmber ? 'ember' : 'flame',
        hueShift: Math.random(),
      };
    };

    // Seed initial particles
    for (let i = 0; i < 38; i++) {
      const p = spawnPerimeterParticle(canvas.width, canvas.height);
      p.life = Math.random() * p.maxLife * 0.8;
      particles.push(p);
    }

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt = rawDt * Math.max(0.5, Math.min(2.0, speed));
      resize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const targetCount =
        variant === 'preview' ? 68 : variant === 'hero' ? 52 : 44;
      while (particles.length < targetCount) {
        particles.push(spawnPerimeterParticle(w, h));
      }

      const timeSec = (now / 1000) * speed;

      // Draw blazing flame edge aura tongues for fire/hellfire/volcanic/slash
      if (
        art.styleKind === 'flame' ||
        art.styleKind === 'hellfire' ||
        art.styleKind === 'volcanic' ||
        art.styleKind === 'slash'
      ) {
        const padX = w * 0.14;
        const padY = h * 0.14;
        const innerW = w - padX * 2;
        const innerH = h - padY * 2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tongueCount = 12;
        for (let i = 0; i < tongueCount; i++) {
          const frac = i / (tongueCount - 1);
          const tx = padX + frac * innerW;
          const wave = Math.sin(timeSec * 6.4 + i * 1.35) * 4;
          const tHeight = (10 + Math.abs(Math.cos(timeSec * 4.8 + i * 2.1)) * 13) * (variant === 'preview' ? 1.18 : 1);
          const grad = ctx.createRadialGradient(
            tx + wave * 0.4,
            padY - tHeight * 0.35,
            1,
            tx,
            padY + 4,
            tHeight
          );
          grad.addColorStop(0, art.secondaryColor);
          grad.addColorStop(0.45, art.primaryColor);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(tx + wave * 0.3, padY - tHeight * 0.2, 8, tHeight, wave * 0.03, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle side rim flames
        for (let i = 0; i < 6; i++) {
          const ty = padY + ((i + 0.5) / 6) * innerH;
          const wobble = Math.sin(timeSec * 7 + i * 1.9) * 3.5;
          for (const sideX of [padX - 2, padX + innerW + 2]) {
            const grad = ctx.createRadialGradient(sideX, ty, 1, sideX, ty, 12 + Math.abs(wobble));
            grad.addColorStop(0, art.secondaryColor);
            grad.addColorStop(0.5, art.primaryColor);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sideX + wobble * 0.25, ty - 2, 10 + Math.abs(wobble), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Draw lightning arcs around border for storm-surge-arc
      if (art.styleKind === 'lightning') {
        const padX = w * 0.14;
        const padY = h * 0.14;
        const innerW = w - padX * 2;
        const innerH = h - padY * 2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = art.secondaryColor;
        ctx.shadowColor = art.primaryColor;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.6;
        for (let b = 0; b < 3; b++) {
          const phase = Math.floor(timeSec * 12 + b * 7);
          const startTop = (phase * 37) % 2 === 0;
          ctx.beginPath();
          let cx = padX + (((phase * 53) % 100) / 100) * innerW;
          let cy = startTop ? padY : padY + innerH * 0.35;
          ctx.moveTo(cx, cy);
          for (let s = 0; s < 4; s++) {
            cx += (Math.sin(phase + s * 3.1 + b) * 14);
            cy += (startTop ? 1 : -1) * (6 + Math.abs(Math.cos(phase + s)) * 10);
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles[i] = spawnPerimeterParticle(w, h);
          continue;
        }
        const prog = p.life / p.maxLife;
        p.x += p.vx * dt + Math.sin(timeSec * 5 + p.hueShift * 6.28) * 10 * dt;
        p.y += p.vy * dt;

        const fade = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);

        ctx.save();
        if (p.kind === 'smoke') {
          ctx.globalAlpha = fade * p.alpha;
          ctx.fillStyle = art.smokeColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.8 + prog * 0.6), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = fade * p.alpha;
          if (p.kind === 'flame') {
            const rad = p.size * (1 - prog * 0.35);
            const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, rad);
            g.addColorStop(0, art.secondaryColor);
            g.addColorStop(0.55, art.primaryColor);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, rad * 0.72, rad * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = p.hueShift > 0.45 ? art.secondaryColor : art.emberColor;
            ctx.shadowColor = art.primaryColor;
            ctx.shadowBlur = 7;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [artworkId, art, speed, variant]);

  if (artworkId === 'none') return null;

  const opacityFrac = Math.min(1, Math.max(0.2, transparency / 100));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30"
      style={{
        opacity: opacityFrac,
        perspective: '880px',
        transformStyle: 'preserve-3d',
      }}
    >
      {/* 3D Tilted Continuous Energy Ring (hidden for clean border-layer mode like Acidic Corrosion) */}
      {art.styleKind !== 'acid-corrosion' && (
        <div
          className="animate-extract-y-3d-ring pointer-events-none absolute left-1/2 top-1/2 w-[168%] aspect-square rounded-full border"
          style={{
            borderColor: art.secondaryColor,
            boxShadow: `0 0 18px ${art.primaryColor}`,
          }}
        />
      )}

      {/* Blazing perimeter frame glow right on the card edge (soft outer aura only for organic extracted acid-corrosion) */}
      <div
        className={`absolute -inset-[3px] ${variant === 'hero' ? 'rounded-full' : 'rounded-[11px]'}`}
        style={
          art.styleKind === 'acid-corrosion'
            ? {
                transform: 'translateZ(12px)',
                boxShadow:
                  '0 0 18px rgba(132, 204, 22, 0.48), inset 0 0 14px rgba(21, 128, 61, 0.46)',
              }
            : {
                transform: 'translateZ(12px)',
                border: `2px solid ${art.secondaryColor}`,
                boxShadow: `0 0 18px ${art.primaryColor}, inset 0 0 14px ${art.primaryColor}`,
              }
        }
      />

      {/* Acidic Corrosion — General reusable extracted toxic-lime border layer (transparent center for any card) */}
      {art.styleKind === 'acid-corrosion' && (
        <picture
          className={`pointer-events-none absolute -inset-[6px] w-[calc(100%+12px)] h-[calc(100%+12px)] ${
            variant === 'hero' ? 'rounded-full overflow-hidden' : ''
          }`}
          style={{ transform: 'translateZ(18px)' }}
        >
          <source srcSet="/assets/vfx/extract_y/acidic_corrosion_frame.webp" type="image/webp" />
          <img
            src="/assets/vfx/extract_y/acidic_corrosion_frame.png"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-fill select-none"
            style={{
              filter:
                'drop-shadow(0 0 8px rgba(132, 204, 22, 0.94)) drop-shadow(0 0 18px rgba(21, 128, 61, 0.65))',
            }}
          />
        </picture>
      )}

      {/* Volcanic molten magma fissures accent when volcanic-rupture is active */}
      {art.styleKind === 'volcanic' && (
        <svg
          viewBox="0 0 100 140"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-65 mix-blend-screen"
          style={{ transform: 'translateZ(16px)' }}
        >
          <path
            d="M8 122 L28 106 L34 114 L52 94 L66 105 L90 88 M16 135 L46 118 L60 128 L88 112"
            fill="none"
            stroke="#facc15"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M8 122 L28 106 L34 114 L52 94 L66 105 L90 88"
            fill="none"
            stroke="#ef4444"
            strokeWidth="5"
            opacity="0.45"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Particle & Flame Canvas extending beyond card rim */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute -inset-5 w-[calc(100%+40px)] h-[calc(100%+40px)]"
        style={{ transform: 'translateZ(24px)' }}
      />
    </div>
  );
};

export const TargetImpactArtworkThumb: React.FC<{
  artwork: TargetImpactArtworkOption;
  className?: string;
}> = ({ artwork, className = 'w-14 h-14' }) => {
  if (artwork.styleKind === 'none') {
    return (
      <div
        className={`${className} rounded-lg border border-[#4a3a26] bg-[#141110] flex items-center justify-center text-[10px] font-display font-bold text-[#8a7d6a] shrink-0`}
      >
        NONE
      </div>
    );
  }

  return (
    <div
      className={`${className} relative rounded-lg overflow-hidden border shrink-0 shadow-[inset_0_0_12px_rgba(0,0,0,0.85)]`}
      style={{
        borderColor: `${artwork.primaryColor}88`,
        background: `radial-gradient(circle at 50% 62%, ${artwork.primaryColor}35 0%, ${artwork.smokeColor} 58%, #0c0a0d 100%)`,
      }}
    >
      {artwork.styleKind === 'flame' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="ti-fire-bg" cx="50%" cy="60%" r="55%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#ea580c" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#140c09" stopOpacity="0.95" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" fill="url(#ti-fire-bg)" />
          <rect x="14" y="13" width="36" height="38" rx="4" fill="#171110" stroke="#fb923c" strokeWidth="1.8" />
          <path d="M18 15 C22 7 29 5 32 11 C36 4 44 7 46 15 C51 22 52 38 46 49 C38 55 26 55 18 49 C12 38 13 22 18 15 Z" fill="none" stroke="#fde047" strokeWidth="2.5" opacity="0.88" />
          <path d="M22 48 C20 38 24 27 32 19 C40 27 44 38 42 48 Z" fill="#f97316" opacity="0.55" />
          <path d="M26 48 C25 40 28 33 32 27 C36 33 39 40 38 48 Z" fill="#fde047" opacity="0.72" />
          <circle cx="19" cy="20" r="1.5" fill="#fef08a" />
          <circle cx="46" cy="23" r="1.3" fill="#fb923c" />
          <circle cx="33" cy="9" r="1.4" fill="#fde047" />
        </svg>
      )}
      {artwork.styleKind === 'hellfire' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#160a09" />
          <ellipse cx="32" cy="48" rx="26" ry="12" fill="#dc2626" opacity="0.45" />
          <path d="M10 56 C12 34 22 18 32 8 C42 18 52 34 54 56 Z" fill="#b91c1c" opacity="0.72" />
          <path d="M18 56 C20 38 26 24 32 14 C38 24 44 38 46 56 Z" fill="#f97316" opacity="0.82" />
          <path d="M25 56 C26 44 29 34 32 24 C35 34 38 44 39 56 Z" fill="#fde047" opacity="0.9" />
          <circle cx="18" cy="18" r="7" fill="#1c1917" opacity="0.6" />
          <circle cx="47" cy="20" r="8" fill="#1c1917" opacity="0.58" />
        </svg>
      )}
      {artwork.styleKind === 'smoke' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#18181b" />
          <ellipse cx="32" cy="52" rx="18" ry="5" fill="#7c2d12" opacity="0.8" />
          <ellipse cx="32" cy="51" rx="10" ry="3" fill="#fb923c" opacity="0.9" />
          <circle cx="30" cy="39" r="10" fill="#52525b" opacity="0.62" />
          <circle cx="35" cy="27" r="12" fill="#71717a" opacity="0.5" />
          <circle cx="31" cy="15" r="9" fill="#a1a1aa" opacity="0.35" />
          <circle cx="24" cy="42" r="1.5" fill="#fde047" />
          <circle cx="40" cy="34" r="1.4" fill="#fb923c" />
          <circle cx="29" cy="22" r="1.2" fill="#fed7aa" />
        </svg>
      )}
      {artwork.styleKind === 'volcanic' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#1a0b09" />
          <path d="M12 56 L26 28 L38 28 L52 56 Z" fill="#291512" stroke="#7f1d1d" strokeWidth="1.2" />
          <path d="M24 30 L32 10 L40 30 Z" fill="#f97316" opacity="0.85" />
          <path d="M28 30 L32 15 L36 30 Z" fill="#fde047" />
          <path d="M14 54 L26 42 L32 48 L44 38 L52 52" fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="22" cy="14" r="1.6" fill="#fde047" />
          <circle cx="43" cy="16" r="1.5" fill="#fb923c" />
        </svg>
      )}
      {artwork.styleKind === 'slash' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#170b0d" />
          <path d="M10 50 Q32 28 54 14" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M12 48 Q32 28 52 16" stroke="#fde047" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="38" cy="24" r="2" fill="#fef08a" />
          <circle cx="24" cy="38" r="1.6" fill="#fb7185" />
        </svg>
      )}
      {artwork.styleKind === 'radiance' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#081a12" />
          <circle cx="32" cy="34" r="18" fill="#22c55e" opacity="0.28" />
          <path d="M32 16 V48 M16 32 H48" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" />
          <path d="M32 16 V48 M16 32 H48" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="18" r="1.5" fill="#fef08a" />
          <circle cx="46" cy="20" r="1.5" fill="#bbf7d0" />
        </svg>
      )}
      {artwork.styleKind === 'aegis' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#091529" />
          <path d="M32 10 L50 18 V32 C50 44 41 51 32 55 C23 51 14 44 14 32 V18 Z" fill="#1d4ed8" fillOpacity="0.48" stroke="#93c5fd" strokeWidth="2" />
          <path d="M32 18 L43 23 V32 C43 39 38 44 32 47 C26 44 21 39 21 32 V23 Z" fill="none" stroke="#e0f2fe" strokeWidth="1.5" />
        </svg>
      )}
      {artwork.styleKind === 'hex' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#170924" />
          <circle cx="32" cy="32" r="19" fill="none" stroke="#a855f7" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="32" cy="32" r="9" fill="#c084fc" opacity="0.45" />
          <circle cx="17" cy="22" r="3" fill="#f0abfc" />
          <circle cx="47" cy="42" r="3" fill="#f0abfc" />
        </svg>
      )}
      {artwork.styleKind === 'lightning' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#0b1622" />
          <path d="M36 10 L20 34 H32 L26 54 L46 28 H34 Z" fill="#facc15" stroke="#7dd3fc" strokeWidth="1.5" />
        </svg>
      )}
      {artwork.styleKind === 'venom' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#071a12" />
          <circle cx="24" cy="40" r="11" fill="#10b981" opacity="0.45" />
          <circle cx="40" cy="36" r="12" fill="#34d399" opacity="0.35" />
          <circle cx="31" cy="24" r="9" fill="#a3e635" opacity="0.35" />
          <circle cx="26" cy="22" r="2.2" fill="#bef264" />
          <circle cx="42" cy="26" r="1.8" fill="#6ee7b7" />
        </svg>
      )}
      {artwork.styleKind === 'acid-corrosion' && (
        <div className="relative w-full h-full flex items-center justify-center bg-[#0d1712] p-1">
          <div className="relative w-[74%] h-[88%] rounded-[4px] border border-[#5b6659]/80 bg-[#14201b]">
            <picture className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)]">
              <source srcSet="/assets/vfx/extract_y/acidic_corrosion_frame.webp" type="image/webp" />
              <img
                src="/assets/vfx/extract_y/acidic_corrosion_frame.png"
                alt={artwork.shortName}
                className="w-full h-full object-fill"
                style={{ filter: 'drop-shadow(0 0 4px rgba(132, 204, 22, 0.9))' }}
              />
            </picture>
          </div>
        </div>
      )}
      {artwork.styleKind === 'void' && (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#12071d" />
          <circle cx="32" cy="32" r="16" fill="#581c87" opacity="0.45" />
          <circle cx="32" cy="32" r="8" fill="#09030f" stroke="#d946ef" strokeWidth="2" />
          <path d="M12 18 Q24 28 32 32 M52 46 Q40 36 32 32" stroke="#f0abfc" strokeWidth="1.6" fill="none" />
        </svg>
      )}
    </div>
  );
};
