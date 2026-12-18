import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export interface UseDragToSlideOptions {
  enabled?: boolean;
  translateWheel?: boolean;
  shouldTranslateWheel?: (e: React.WheelEvent<HTMLDivElement>) => boolean;
  onDragStart?: () => void;
}

export interface UseDragToSlideResult {
  containerRef: React.RefObject<HTMLDivElement | null>;
  setContainerRef: (node: HTMLDivElement | null) => void;
  isSliding: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
  slideBy: (deltaX: number) => void;
  refreshScrollBounds: () => void;
  containerProps: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onClickCapture: (e: React.MouseEvent<HTMLDivElement>) => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
    onDragStart: (e: React.DragEvent<HTMLDivElement>) => void;
  };
}

/**
 * Provides smooth mouse click-and-drag horizontal slide scrolling with momentum inertia,
 * wheel translation, and accidental-click suppression after drag.
 */
export function useDragToSlide(
  options: UseDragToSlideOptions = {}
): UseDragToSlideResult {
  const { enabled = true, translateWheel = true, shouldTranslateWheel, onDragStart } = options;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerNode, setContainerNode] = useState<HTMLDivElement | null>(null);
  const [isSliding, setIsSliding] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const momentumRafRef = useRef<number | null>(null);
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;
  const shouldTranslateWheelRef = useRef(shouldTranslateWheel);
  shouldTranslateWheelRef.current = shouldTranslateWheel;

  const setContainerRef = useCallback((node: HTMLDivElement | null) => {
    containerRef.current = node;
    setContainerNode((prev) => (prev === node ? prev : node));
  }, []);

  const stopMomentum = useCallback(() => {
    if (momentumRafRef.current !== null) {
      window.cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = null;
    }
  }, []);

  const refreshScrollBounds = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = containerNode;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }

    refreshScrollBounds();
    const onScroll = () => refreshScrollBounds();
    el.addEventListener('scroll', onScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => refreshScrollBounds());
      ro.observe(el);
    }

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => refreshScrollBounds());
      mo.observe(el, { childList: true, subtree: false });
    }

    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [containerNode, refreshScrollBounds]);

  useEffect(() => {
    return () => {
      stopMomentum();
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, [stopMomentum]);

  const slideBy = useCallback(
    (deltaX: number) => {
      const el = containerRef.current;
      if (!el) return;
      stopMomentum();
      el.scrollBy({ left: deltaX, behavior: 'smooth' });
    },
    [stopMomentum]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled) return;
      // Only trigger drag-to-slide on primary mouse button (leave middle-click & right-click untouched)
      if (e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, select, textarea, [data-no-slide="true"]')) {
        return;
      }

      const el = containerRef.current;
      if (!el) return;

      stopMomentum();

      const startX = e.clientX;
      const startY = e.clientY;
      const startScrollLeft = el.scrollLeft;
      let started = false;
      let lastX = startX;
      let lastTime = performance.now();
      let velocity = 0;

      const onPointerMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        if (!started) {
          if (Math.hypot(dx, dy) < 6) return;
          const hasHorizontalOverflow = el.scrollWidth > el.clientWidth + 2;
          if (!hasHorizontalOverflow) return;
          if (Math.abs(dy) > Math.abs(dx) * 1.4) return;

          started = true;
          suppressClickRef.current = true;
          setIsSliding(true);
          onDragStartRef.current?.();
        }

        const now = performance.now();
        const dt = Math.max(1, now - lastTime);
        const stepDx = ev.clientX - lastX;
        velocity = stepDx / dt;
        lastX = ev.clientX;
        lastTime = now;

        el.scrollLeft = startScrollLeft - dx;
      };

      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        window.removeEventListener('blur', finish);

        if (started) {
          setIsSliding(false);
          if (suppressTimerRef.current !== null) {
            window.clearTimeout(suppressTimerRef.current);
          }
          suppressTimerRef.current = window.setTimeout(() => {
            suppressClickRef.current = false;
            suppressTimerRef.current = null;
          }, 60);

          let glideVel = velocity * 16;
          if (Math.abs(glideVel) > 1.2) {
            const step = () => {
              const cur = containerRef.current;
              if (!cur) return;
              cur.scrollLeft -= glideVel;
              glideVel *= 0.92;
              if (Math.abs(glideVel) > 0.35) {
                momentumRafRef.current = window.requestAnimationFrame(step);
              } else {
                momentumRafRef.current = null;
                refreshScrollBounds();
              }
            };
            momentumRafRef.current = window.requestAnimationFrame(step);
          } else {
            refreshScrollBounds();
          }
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      window.addEventListener('blur', finish);
    },
    [enabled, refreshScrollBounds, stopMomentum]
  );

  const handleClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!translateWheel) return;
      if (shouldTranslateWheelRef.current && !shouldTranslateWheelRef.current(e)) return;
      const el = containerRef.current;
      if (!el) return;
      if (el.scrollWidth <= el.clientWidth + 2) return;
      if (e.defaultPrevented) return;

      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 0) {
        el.scrollLeft += e.deltaY;
      }
    },
    [translateWheel]
  );

  const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  return {
    containerRef,
    setContainerRef,
    isSliding,
    canScrollLeft,
    canScrollRight,
    slideBy,
    refreshScrollBounds,
    containerProps: {
      onPointerDown: handlePointerDown,
      onClickCapture: handleClickCapture,
      onWheel: handleWheel,
      onDragStart: handleDragStart,
    },
  };
}
