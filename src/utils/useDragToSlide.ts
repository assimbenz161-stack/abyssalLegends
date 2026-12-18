import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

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
  slideBy: (deltaX: number) => void;
  refreshScrollBounds: () => void;
  containerProps: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onClickCapture: (e: React.MouseEvent<HTMLDivElement>) => void;
    onScroll: () => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
  };
}

export function useDragToSlide(options: UseDragToSlideOptions = {}): UseDragToSlideResult {
  const { enabled = true, shouldTranslateWheel, onDragStart } = options;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const [isSliding, setIsSliding] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const shouldTranslateWheelRef = useRef(shouldTranslateWheel);
  shouldTranslateWheelRef.current = shouldTranslateWheel;
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
    suppressNextClick: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
    suppressNextClick: false,
  });

  const refreshScrollBounds = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScroll - 2);
  }, []);

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      setContainerEl(node);
    },
    []
  );

  useEffect(() => {
    refreshScrollBounds();
    if (!containerEl) return;

    const handleResize = () => refreshScrollBounds();
    window.addEventListener('resize', handleResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => refreshScrollBounds());
      ro.observe(containerEl);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [containerEl, refreshScrollBounds]);

  const onWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!enabled) return;
      const el = containerRef.current;
      if (!el) return;
      if (Math.abs(e.deltaY) < 1) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const allow = shouldTranslateWheelRef.current ? shouldTranslateWheelRef.current(e) : true;
      if (!allow) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 1) return;

      el.scrollLeft += e.deltaY;
      refreshScrollBounds();
    },
    [enabled, refreshScrollBounds]
  );

  const slideBy = useCallback(
    (deltaX: number) => {
      const el = containerRef.current;
      if (!el) return;
      el.scrollBy({ left: deltaX, behavior: 'smooth' });
      window.setTimeout(refreshScrollBounds, 220);
    },
    [refreshScrollBounds]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled) return;
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, select, textarea, a, [data-no-drag-slide="true"]')) {
        return;
      }
      const el = containerRef.current;
      if (!el) return;

      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startScrollLeft: el.scrollLeft,
        moved: false,
        suppressNextClick: false,
      };
    },
    [enabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = dragStateRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;
      const el = containerRef.current;
      if (!el) return;

      const dx = e.clientX - state.startX;
      if (!state.moved && Math.abs(dx) > 6) {
        state.moved = true;
        state.suppressNextClick = true;
        setIsSliding(true);
        onDragStartRef.current?.();
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      }
      if (state.moved) {
        el.scrollLeft = state.startScrollLeft - dx;
        refreshScrollBounds();
      }
    },
    [refreshScrollBounds]
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active) return;
    if (state.pointerId !== null && e.pointerId !== state.pointerId) return;

    const el = containerRef.current;
    if (el && state.moved) {
      try {
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    state.active = false;
    state.pointerId = null;
    if (state.moved) {
      setIsSliding(false);
      window.setTimeout(() => {
        dragStateRef.current.suppressNextClick = false;
      }, 60);
    }
  }, []);

  const onClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.suppressNextClick) {
      dragStateRef.current.suppressNextClick = false;
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const onScroll = useCallback(() => {
    refreshScrollBounds();
  }, [refreshScrollBounds]);

  return {
    containerRef,
    setContainerRef,
    isSliding,
    canScrollLeft,
    canScrollRight,
    slideBy,
    refreshScrollBounds,
    containerProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture,
      onScroll,
      onWheel,
    },
  };
}
