import React, { useCallback, useEffect, useRef } from 'react';

export interface Tilt3DOptions {
  maxRotateX?: number;
  maxRotateY?: number;
  liftPx?: number;
  perspectivePx?: number;
  damping?: number;
  shadowShiftPx?: number;
}

/**
 * Hardware-accelerated CSS 3D perspective tilt with smooth requestAnimationFrame damping.
 * Works cleanly on both desktop hover pointers and Android touch press/drag without blocking vertical scroll.
 * NOTE: The element receiving containerRef MUST NOT have `overflow: hidden`, otherwise CSS flattens `preserve-3d`.
 */
export function useTilt3D<T extends HTMLElement = HTMLDivElement>({
  maxRotateX = 5.5,
  maxRotateY = 7,
  liftPx = 4,
  perspectivePx = 1150,
  damping = 0.16,
  shadowShiftPx = 14,
}: Tilt3DOptions = {}) {
  const containerRef = useRef<T | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const isTouchActiveRef = useRef(false);

  const currentRef = useRef({ rx: 0, ry: 0, lift: 0, sx: 50, sy: 50, sheen: 0, shx: 0, shy: 0 });
  const targetRef = useRef({ rx: 0, ry: 0, lift: 0, sx: 50, sy: 50, sheen: 0, shx: 0, shy: 0 });

  const prefersReduced = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      stopLoop();
      return;
    }

    const cur = currentRef.current;
    const tgt = targetRef.current;

    cur.rx += (tgt.rx - cur.rx) * damping;
    cur.ry += (tgt.ry - cur.ry) * damping;
    cur.lift += (tgt.lift - cur.lift) * damping;
    cur.sx += (tgt.sx - cur.sx) * damping;
    cur.sy += (tgt.sy - cur.sy) * damping;
    cur.sheen += (tgt.sheen - cur.sheen) * damping;
    cur.shx += (tgt.shx - cur.shx) * damping;
    cur.shy += (tgt.shy - cur.shy) * damping;

    el.style.transform = `perspective(${perspectivePx}px) rotateX(${cur.rx.toFixed(3)}deg) rotateY(${cur.ry.toFixed(3)}deg) translate3d(0, ${(-cur.lift).toFixed(2)}px, 0)`;

    if (sheenRef.current) {
      sheenRef.current.style.opacity = cur.sheen.toFixed(3);
      sheenRef.current.style.background = `radial-gradient(circle at ${cur.sx.toFixed(1)}% ${cur.sy.toFixed(1)}%, rgba(255, 250, 240, 0.34) 0%, rgba(255, 250, 240, 0.08) 34%, rgba(255, 250, 240, 0) 68%)`;
    }

    if (shadowRef.current) {
      shadowRef.current.style.transform = `translate3d(${cur.shx.toFixed(2)}px, ${(cur.shy + cur.lift * 1.4).toFixed(2)}px, -28px) scale(${(0.96 + cur.lift * 0.008).toFixed(3)})`;
      shadowRef.current.style.opacity = (0.14 + cur.sheen * 0.14).toFixed(3);
    }

    const settled =
      Math.abs(tgt.rx - cur.rx) < 0.015 &&
      Math.abs(tgt.ry - cur.ry) < 0.015 &&
      Math.abs(tgt.lift - cur.lift) < 0.02 &&
      Math.abs(tgt.sheen - cur.sheen) < 0.005;

    if (settled) {
      if (tgt.rx === 0 && tgt.ry === 0 && tgt.lift === 0) {
        el.style.transform = `perspective(${perspectivePx}px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)`;
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translate3d(0, 6px, -28px) scale(0.96)`;
          shadowRef.current.style.opacity = '0.12';
        }
      }
      stopLoop();
      return;
    }

    frameRef.current = requestAnimationFrame(tick);
  }, [damping, perspectivePx, stopLoop]);

  const startLoop = useCallback(() => {
    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const applyTargetFromEvent = useCallback(
    (clientX: number, clientY: number, scaleFactor = 1) => {
      const el = containerRef.current;
      if (!el || prefersReduced()) return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      const rx = (0.5 - ny) * (maxRotateX * 2) * scaleFactor;
      const ry = (nx - 0.5) * (maxRotateY * 2) * scaleFactor;

      targetRef.current = {
        rx,
        ry,
        lift: liftPx * scaleFactor,
        sx: nx * 100,
        sy: ny * 100,
        sheen: scaleFactor,
        shx: -(nx - 0.5) * shadowShiftPx * scaleFactor,
        shy: -(ny - 0.5) * shadowShiftPx * 0.7 * scaleFactor + 8,
      };
      startLoop();
    },
    [liftPx, maxRotateX, maxRotateY, shadowShiftPx, startLoop]
  );

  const resetTilt = useCallback(() => {
    isTouchActiveRef.current = false;
    targetRef.current = {
      rx: 0,
      ry: 0,
      lift: 0,
      sx: 50,
      sy: 50,
      sheen: 0,
      shx: 0,
      shy: 6,
    };
    startLoop();
  }, [startLoop]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<T>) => {
      if (e.pointerType === 'touch') {
        isTouchActiveRef.current = true;
        applyTargetFromEvent(e.clientX, e.clientY, 0.72);
      }
    },
    [applyTargetFromEvent]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      if (e.pointerType === 'touch') {
        if (!isTouchActiveRef.current) return;
        applyTargetFromEvent(e.clientX, e.clientY, 0.72);
        return;
      }
      applyTargetFromEvent(e.clientX, e.clientY, 1);
    },
    [applyTargetFromEvent]
  );

  return {
    containerRef,
    sheenRef,
    shadowRef,
    bindTilt: {
      onPointerDown,
      onPointerMove,
      onPointerUp: resetTilt,
      onPointerCancel: resetTilt,
      onPointerLeave: resetTilt,
    },
  };
}
