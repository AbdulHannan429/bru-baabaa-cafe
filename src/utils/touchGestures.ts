import React, { useCallback, useRef, useState } from 'react';

export interface HorizontalSwipeOptions {
  thresholdPx?: number;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

/**
 * Touch-friendly horizontal swipe handler tuned for Android Chrome & mobile touch screens.
 * Ignores taps on interactive buttons/links and supports smooth live drag feedback.
 */
export function useHorizontalSwipe({
  thresholdPx = 48,
  onSwipeLeft,
  onSwipeRight,
}: HorizontalSwipeOptions) {
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const axisLockedRef = useRef<'x' | 'y' | null>(null);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, select')) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    axisLockedRef.current = null;
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (axisLockedRef.current === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      axisLockedRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }

    if (axisLockedRef.current === 'x') {
      setDragOffsetPx(dx);
    }
  }, []);

  const finishSwipe = useCallback(() => {
    if (axisLockedRef.current === 'x') {
      if (dragOffsetPx <= -thresholdPx) {
        onSwipeLeft();
      } else if (dragOffsetPx >= thresholdPx) {
        onSwipeRight();
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    axisLockedRef.current = null;
    setDragOffsetPx(0);
  }, [dragOffsetPx, thresholdPx, onSwipeLeft, onSwipeRight]);

  return {
    dragOffsetPx,
    bindSwipe: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishSwipe,
      onPointerCancel: finishSwipe,
    },
  };
}
