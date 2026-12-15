import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import type { SkillVfxType } from '../types/game';

export interface BeamTriggerPayload {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  beamColor: string;
  beamSecondary: string;
  vfxType: SkillVfxType;
  damageText?: string;
  healText?: string;
  reflectText?: string;
  shieldText?: string;
  isCrit?: boolean;
  spawnSkulls?: boolean;
  spawnBurn?: boolean;
  spawnPoison?: boolean;
}

export interface BattleVfxHandle {
  triggerBeam: (payload: BeamTriggerPayload) => void;
  spawnShockwave: (x: number, y: number, color?: string) => void;
  spawnDrawTrail: (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    color?: string,
    secondary?: string
  ) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: string, isCrit?: boolean) => void;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  isCrit: boolean;
}

export interface BattleVfxCanvasProps {
  /** When true, sizes and positions inside its parent container instead of fixed viewport. */
  contained?: boolean;
  className?: string;
}

export const BattleVfxCanvas = forwardRef<BattleVfxHandle, BattleVfxCanvasProps>(
  ({ contained = false, className }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const textsRef = useRef<FloatingText[]>([]);
    const startLoopRef = useRef<(() => void) | null>(null);

    const pushText = (x: number, y: number, text: string, color: string, isCrit = false) => {
      textsRef.current.push({
        x,
        y,
        vy: isCrit ? -68 : -52,
        text,
        color,
        age: 0,
        maxAge: isCrit ? 1.4 : 1.2,
        isCrit,
      });
      startLoopRef.current?.();
    };

    useImperativeHandle(ref, () => ({
      triggerBeam(payload) {
        if (payload.damageText) {
          pushText(
            payload.toX,
            payload.toY - 46,
            payload.damageText,
            payload.isCrit ? '#fbbf24' : '#ff5c5c',
            Boolean(payload.isCrit)
          );
        }
        if (payload.healText) {
          pushText(payload.fromX, payload.fromY - 34, payload.healText, '#4ade80', false);
        }
        if (payload.shieldText) {
          pushText(payload.fromX, payload.fromY - 62, payload.shieldText, '#7dd3fc', false);
        }
        if (payload.reflectText) {
          pushText(payload.fromX, payload.fromY - 40, payload.reflectText, '#93c5fd', false);
        }
      },

      spawnShockwave() {
        // Legacy particle shockwaves removed; animated WebP visuals handle combat sequences.
      },

      spawnDrawTrail() {
        // Legacy particle draw trails removed.
      },

      spawnFloatingText(x, y, text, color, isCrit = false) {
        pushText(x, y, text, color, isCrit);
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animId = 0;
      let running = false;
      let width = contained ? canvas.parentElement?.clientWidth || 480 : window.innerWidth;
      let height = contained ? canvas.parentElement?.clientHeight || 380 : window.innerHeight;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const nextWidth = contained ? canvas.parentElement?.clientWidth || 480 : window.innerWidth;
        const nextHeight = contained ? canvas.parentElement?.clientHeight || 380 : window.innerHeight;
        if (
          nextWidth === width &&
          nextHeight === height &&
          canvas.width === Math.max(1, Math.floor(nextWidth * dpr)) &&
          canvas.height === Math.max(1, Math.floor(nextHeight * dpr))
        ) {
          return;
        }
        width = nextWidth;
        height = nextHeight;
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);
      const ro =
        contained && canvas.parentElement && typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => resize())
          : null;
      if (ro && canvas.parentElement) {
        ro.observe(canvas.parentElement);
      }

      let lastTime = performance.now();

      const tick = (now: number) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        ctx.clearRect(0, 0, width, height);

        const texts = textsRef.current;
        for (let i = texts.length - 1; i >= 0; i--) {
          const ft = texts[i];
          ft.age += dt;
          ft.y += ft.vy * dt;
          ft.vy *= 0.94;
          const lifeRatio = ft.age / ft.maxAge;
          const alpha = lifeRatio > 0.72 ? Math.max(0, (1 - lifeRatio) / 0.28) : 1;

          const popT = Math.min(1, ft.age / 0.22);
          const springScale =
            popT < 1
              ? 0.55 + Math.sin(popT * Math.PI * 0.85) * (ft.isCrit ? 0.85 : 0.65)
              : 1.0;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(ft.x, ft.y);
          ctx.scale(springScale, springScale);
          ctx.font = ft.isCrit
            ? '900 36px Cinzel, Georgia, serif'
            : '800 29px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#0c0807';
          ctx.strokeText(ft.text, 0, 0);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, 0, 0);
          ctx.restore();

          if (ft.age >= ft.maxAge) {
            texts.splice(i, 1);
          }
        }

        if (texts.length > 0) {
          animId = requestAnimationFrame(tick);
        } else {
          running = false;
          ctx.clearRect(0, 0, width, height);
        }
      };

      startLoopRef.current = () => {
        if (!running) {
          running = true;
          lastTime = performance.now();
          animId = requestAnimationFrame(tick);
        }
      };

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
        ro?.disconnect();
      };
    }, [contained]);

    return (
      <canvas
        ref={canvasRef}
        data-testid={contained ? 'attack-preview-vfx-canvas' : 'battle-vfx-canvas'}
        className={
          className ??
          (contained
            ? 'absolute inset-0 w-full h-full pointer-events-none z-30'
            : 'fixed inset-0 w-full h-full pointer-events-none z-40')
        }
      />
    );
  }
);

BattleVfxCanvas.displayName = 'BattleVfxCanvas';
