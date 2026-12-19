import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface UseDragToSlideOptions {
  enabled?: boolean;
  shouldTranslateWheel?: (e: React.WheelEvent<HTMLDivElement>) => boolean;
  onDragStart?: () => void;
}

export interface UseDragToSlideResult {
  containerRef: React.RefObject<HTMLDivElement | null>;
  setContainerRef: (node: HTMLDivElement | null) => void;
  isSliding: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
  refreshScrollBounds: () => void;
  slideBy: (deltaPx: number) => void;
  containerProps: {
    ref: (node: HTMLDivElement | null) => void;
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onScroll: () => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
  };
}

export function useDragToSlide(options: UseDragToSlideOptions = {}): UseDragToSlideResult {
  const { enabled = true, shouldTranslateWheel, onDragStart } = options;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ active: boolean; startX: number; startScrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const [isSliding, setIsSliding] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const refreshScrollBounds = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (node) {
        window.requestAnimationFrame(refreshScrollBounds);
      }
    },
    [refreshScrollBounds]
  );

  useEffect(() => {
    const onResize = () => refreshScrollBounds();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [refreshScrollBounds]);

  const slideBy = useCallback(
    (deltaPx: number) => {
      const el = containerRef.current;
      if (!el) return;
      el.scrollBy({ left: deltaPx, behavior: 'smooth' });
      window.setTimeout(refreshScrollBounds, 250);
    },
    [refreshScrollBounds]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || e.button !== 0) return;
      const el = containerRef.current;
      if (!el) return;
      draggingRef.current = {
        active: true,
        startX: e.clientX,
        startScrollLeft: el.scrollLeft,
        moved: false,
      };
    },
    [enabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current.active) return;
      const el = containerRef.current;
      if (!el) return;
      const dx = e.clientX - draggingRef.current.startX;
      if (!draggingRef.current.moved && Math.abs(dx) > 6) {
        draggingRef.current.moved = true;
        setIsSliding(true);
        onDragStart?.();
      }
      if (draggingRef.current.moved) {
        el.scrollLeft = draggingRef.current.startScrollLeft - dx;
        refreshScrollBounds();
      }
    },
    [onDragStart, refreshScrollBounds]
  );

  const endDrag = useCallback(() => {
    draggingRef.current.active = false;
    if (draggingRef.current.moved) {
      draggingRef.current.moved = false;
      window.setTimeout(() => setIsSliding(false), 60);
    } else {
      setIsSliding(false);
    }
    refreshScrollBounds();
  }, [refreshScrollBounds]);

  const onWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!enabled) return;
      const el = containerRef.current;
      if (!el) return;
      if (shouldTranslateWheel && !shouldTranslateWheel(e)) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        el.scrollLeft += e.deltaY;
        refreshScrollBounds();
      }
    },
    [enabled, refreshScrollBounds, shouldTranslateWheel]
  );

  return {
    containerRef,
    setContainerRef,
    isSliding,
    canScrollLeft,
    canScrollRight,
    refreshScrollBounds,
    slideBy,
    containerProps: {
      ref: setContainerRef,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onScroll: refreshScrollBounds,
      onWheel,
    },
  };
}
