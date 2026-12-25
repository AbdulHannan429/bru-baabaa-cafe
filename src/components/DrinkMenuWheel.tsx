import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { WheelCategory } from '../data/wheelDrinkMenu';
import { WHEEL_META } from '../data/wheelDrinkMenu';
import { getOptimizedImageUrl } from '../lib/imageOptimizer';
import { OptimizedImage } from './OptimizedImage';

export interface GenericWheelItem {
  name: string;
  price: string;
  description?: string;
  image?: string | null;
  imageAlt?: string;
  imageFit?: 'cover' | 'contain';
}

export interface GenericWheelCategory {
  id: string;
  title: string;
  description: string;
  image: string | null;
  imageAlt: string;
  items: GenericWheelItem[];
}

interface DrinkMenuWheelProps {
  categories: (WheelCategory | GenericWheelCategory)[];
  activeIndex: number;
  onSelect: (index: number, fromActiveTap?: boolean, fromAutoRotate?: boolean) => void;
  pausedByModal?: boolean;
  hint?: string;
  ariaLabel?: string;
  mediaFit?: 'contain' | 'cover';
  wheelId?: string;
  pauseSignal?: number;
}

// Auto-rotation speed: 1 category card every 2200ms (was 4500ms stepped — ~2x faster, continuous & smooth)
const AUTO_ROTATE_CARD_MS = 2200;
// Short pause after manual swipe, drag, or tap before auto-rotation resumes
const INTERACTION_PAUSE_MS = 2000;

interface WheelGeometry {
  cardWidth: number;
  cardHeight: number;
  radius: number;
  wheelHeight: number;
  sceneHeight: number;
  picHeight: number;
}

function computeGeometry(viewportWidth: number, count: number): WheelGeometry {
  // Dedicated comfortable spacing for smaller rings (e.g. 7-section Food wheel)
  if (count <= 8) {
    if (viewportWidth >= 1024) {
      const cardWidth = 168;
      const gap = 52;
      const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
      return {
        cardWidth,
        cardHeight: 228,
        radius,
        wheelHeight: 278,
        sceneHeight: 266,
        picHeight: 122,
      };
    }
    if (viewportWidth >= 640) {
      const cardWidth = 154;
      const gap = 38;
      const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
      return {
        cardWidth,
        cardHeight: 214,
        radius,
        wheelHeight: 266,
        sceneHeight: 252,
        picHeight: 112,
      };
    }
    const cardWidth = 118;
    const gap = 22;
    const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
    return {
      cardWidth,
      cardHeight: 152,
      radius,
      wheelHeight: 168,
      sceneHeight: 164,
      picHeight: 82,
    };
  }

  // Matches exact proportions on tablet/desktop viewports and uses a compact
  // sticky-bottom height on mobile so plenty of menu items remain visible.
  if (viewportWidth >= 1024) {
    const cardWidth = 144;
    const gap = 12;
    const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
    return {
      cardWidth,
      cardHeight: 222,
      radius,
      wheelHeight: 274,
      sceneHeight: 262,
      picHeight: 132,
    };
  }
  if (viewportWidth >= 640) {
    const cardWidth = 132;
    const gap = 6;
    const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
    return {
      cardWidth,
      cardHeight: 206,
      radius,
      wheelHeight: 262,
      sceneHeight: 248,
      picHeight: 120,
    };
  }
  const cardWidth = 108;
  const radius = Math.round(cardWidth / 2 / Math.tan(Math.PI / count));
  return {
    cardWidth,
    cardHeight: 148,
    radius,
    wheelHeight: 164,
    sceneHeight: 160,
    picHeight: 80,
  };
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DrinkMenuWheelComponent: React.FC<DrinkMenuWheelProps> = ({
  categories,
  activeIndex,
  onSelect,
  pausedByModal = false,
  hint = WHEEL_META.hint,
  ariaLabel = 'Drink categories. Use the arrow keys or swipe to turn the wheel.',
  mediaFit = 'contain',
  wheelId = 'wheel',
  pauseSignal = 0,
}) => {
  const count = categories.length;
  const step = 360 / Math.max(count, 1);

  const [geometry, setGeometry] = useState<WheelGeometry>(() =>
    computeGeometry(typeof window !== 'undefined' ? window.innerWidth : 390, count)
  );
  const [angle, setAngle] = useState<number>(activeIndex * step);
  const [frontIndex, setFrontIndex] = useState<number>(activeIndex);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getPrefersReducedMotion);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const ringRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef<number>(angle);
  const radiusRef = useRef<number>(geometry.radius);
  const frontIndexRef = useRef<number>(activeIndex);
  const isDraggingRef = useRef<boolean>(false);
  const isAutoRotatingRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const prevActiveIndexRef = useRef<number>(activeIndex);
  const selectedFromWheelRef = useRef<number | null>(null);
  const pausedUntilRef = useRef<number>(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartTimeRef = useRef<number>(0);
  const lastDragDeltaRef = useRef<number>(0);
  const wasDragRef = useRef<boolean>(false);
  const activeIndexRef = useRef<number>(activeIndex);
  const onSelectRef = useRef(onSelect);

  radiusRef.current = geometry.radius;
  frontIndexRef.current = frontIndex;
  activeIndexRef.current = activeIndex;
  onSelectRef.current = onSelect;

  const stopContinuousRotationMode = useCallback(() => {
    if (isAutoRotatingRef.current) {
      isAutoRotatingRef.current = false;
      ringRef.current?.classList.remove('bbw-ring-continuous');
    }
  }, []);

  const bumpPause = useCallback(() => {
    pausedUntilRef.current = Date.now() + INTERACTION_PAUSE_MS;
    stopContinuousRotationMode();
  }, [stopContinuousRotationMode]);

  // Cancel any pending rAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Pause auto-rotation when the synced lower stage is swiped or stepped via arrows
  useEffect(() => {
    if (pauseSignal > 0) {
      bumpPause();
    }
  }, [bumpPause, pauseSignal]);

  // Debounced viewport resize handler for responsive 3D cylinder geometry
  useEffect(() => {
    let resizeRaf: number | null = null;
    const handleResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        setGeometry(computeGeometry(window.innerWidth, count));
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeRaf !== null) window.cancelAnimationFrame(resizeRaf);
    };
  }, [count]);

  // Listen to reduced-motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Keep ring DOM transform synced with snapped React angle when not continuously rotating or dragging
  useEffect(() => {
    if (isAutoRotatingRef.current || isDraggingRef.current) return;
    angleRef.current = angle;
    if (ringRef.current) {
      ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-angle}deg)`;
    }
  }, [angle, geometry.radius]);

  // Rotate smoothly to match activeIndex ONLY when changed externally (e.g., item container arrows)
  useEffect(() => {
    const prev = prevActiveIndexRef.current;
    if (prev === activeIndex) return;
    prevActiveIndexRef.current = activeIndex;

    // Wheel click already rotated and updated frontIndex directly
    if (selectedFromWheelRef.current === activeIndex) {
      selectedFromWheelRef.current = null;
      return;
    }
    selectedFromWheelRef.current = null;

    const currentFront = frontIndexRef.current;
    let delta = ((activeIndex - currentFront) % count + count) % count;
    if (delta > count / 2) delta -= count;
    const nearestSnapped = Math.round(angleRef.current / step) * step;
    const targetAngle = nearestSnapped + delta * step;

    stopContinuousRotationMode();
    angleRef.current = targetAngle;
    frontIndexRef.current = activeIndex;
    setFrontIndex(activeIndex);
    setAngle(targetAngle);
  }, [activeIndex, count, step, stopContinuousRotationMode]);

  // Apply direct DOM transform without triggering React re-renders during drag
  const scheduleRingTransform = useCallback((degOffset: number) => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (!ringRef.current) return;
      const effectiveAngle = angleRef.current + degOffset;
      ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-effectiveAngle}deg)`;
    });
  }, []);

  // Rotate wheel independently by relative card offset without altering the top item container
  const stepWheelBy = useCallback(
    (steps: number) => {
      bumpPause();
      const nearestSnapped = Math.round(angleRef.current / step) * step;
      const targetAngle = nearestSnapped + steps * step;
      const rawIdx = Math.round(targetAngle / step);
      const nextIdx = ((rawIdx % count) + count) % count;

      angleRef.current = targetAngle;
      frontIndexRef.current = nextIdx;
      setFrontIndex(nextIdx);
      setAngle(targetAngle);
      if (ringRef.current) {
        ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-targetAngle}deg)`;
      }
    },
    [bumpPause, count, step]
  );

  const goPrev = useCallback(() => {
    stepWheelBy(-1);
  }, [stepWheelBy]);

  const goNext = useCallback(() => {
    stepWheelBy(1);
  }, [stepWheelBy]);

  // Continuous smooth 60fps auto-rotation (independent of the top item container)
  useEffect(() => {
    if (reducedMotion || !autoPlayEnabled || pausedByModal || count <= 1) {
      stopContinuousRotationMode();
      // Align cleanly to nearest full card when stopped
      const snapped = Math.round(angleRef.current / step) * step;
      const normalized = ((Math.round(snapped / step) % count) + count) % count;
      angleRef.current = snapped;
      frontIndexRef.current = normalized;
      setFrontIndex(normalized);
      setAngle(snapped);
      return;
    }

    let autoRafId: number | null = null;
    let lastTime = performance.now();
    const degPerMs = step / AUTO_ROTATE_CARD_MS;

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      const canRotate =
        !isDraggingRef.current &&
        Date.now() > pausedUntilRef.current &&
        !document.hidden;

      if (canRotate) {
        if (!isAutoRotatingRef.current) {
          isAutoRotatingRef.current = true;
          ringRef.current?.classList.add('bbw-ring-continuous');
        }
        const nextAngle = angleRef.current + degPerMs * dt;
        angleRef.current = nextAngle;
        if (ringRef.current) {
          ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-nextAngle}deg)`;
        }
        // Update ONLY the wheel's local front-most visual index — never touch the top item container
        const rawIdx = Math.round(nextAngle / step);
        const normalizedIdx = ((rawIdx % count) + count) % count;
        if (normalizedIdx !== frontIndexRef.current) {
          frontIndexRef.current = normalizedIdx;
          setFrontIndex(normalizedIdx);
        }
      }

      autoRafId = window.requestAnimationFrame(tick);
    };

    autoRafId = window.requestAnimationFrame(tick);
    return () => {
      if (autoRafId !== null) {
        window.cancelAnimationFrame(autoRafId);
      }
      stopContinuousRotationMode();
    };
  }, [autoPlayEnabled, count, pausedByModal, reducedMotion, step, stopContinuousRotationMode]);

  // Zero-re-render pointer drag / swipe handling with flick velocity sensitivity
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartTimeRef.current = performance.now();
    lastDragDeltaRef.current = 0;
    wasDragRef.current = false;
    isDraggingRef.current = false;
    bumpPause();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    // Preserve native vertical page scrolling on mobile
    if (!isDraggingRef.current && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      return;
    }

    if (Math.abs(dx) > 6) {
      if (!isDraggingRef.current) {
        isDraggingRef.current = true;
        wasDragRef.current = true;
        ringRef.current?.classList.add('bbw-ring-dragging');
      }
    }

    if (!isDraggingRef.current) return;
    lastDragDeltaRef.current = dx;
    const degPerPx = step / Math.max(geometry.cardWidth * 0.85, 96);
    const clampedOffset = Math.max(-step * 1.6, Math.min(step * 1.6, -dx * degPerPx));
    scheduleRingTransform(clampedOffset);
  };

  const finishDrag = () => {
    if (dragStartXRef.current === null) return;
    const dx = lastDragDeltaRef.current;
    const dt = Math.max(16, performance.now() - dragStartTimeRef.current);
    const velocity = Math.abs(dx) / dt; // px per ms

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    lastDragDeltaRef.current = 0;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      ringRef.current?.classList.remove('bbw-ring-dragging');
    }

    // Trigger turn on either a solid swipe (>34px) or a quick light flick
    const shouldTurn = Math.abs(dx) > 34 || (Math.abs(dx) > 18 && velocity > 0.35);

    if (shouldTurn) {
      // Fast wide swipe can advance cleanly by 2 cards if velocity is high
      const stepsToMove = Math.abs(dx) > 180 && velocity > 0.65 && count >= 6 ? 2 : 1;
      const dir = dx < 0 ? 1 : -1;
      stepWheelBy(dir * stepsToMove);
      window.setTimeout(() => {
        wasDragRef.current = false;
      }, 60);
    } else {
      // Snap cleanly back to the resting angle
      const snapped = Math.round(angleRef.current / step) * step;
      const normalized = ((Math.round(snapped / step) % count) + count) % count;
      angleRef.current = snapped;
      frontIndexRef.current = normalized;
      setFrontIndex(normalized);
      setAngle(snapped);
      if (ringRef.current) {
        ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-snapped}deg)`;
      }
      wasDragRef.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const handleCardClick = (index: number) => {
    if (wasDragRef.current) return;
    bumpPause();

    // Rotate the wheel shortest-path to center the tapped card
    const currentFront = frontIndexRef.current;
    let delta = ((index - currentFront) % count + count) % count;
    if (delta > count / 2) delta -= count;
    const nearestSnapped = Math.round(angleRef.current / step) * step;
    const targetAngle = nearestSnapped + delta * step;

    angleRef.current = targetAngle;
    frontIndexRef.current = index;
    setFrontIndex(index);
    setAngle(targetAngle);
    if (ringRef.current) {
      ringRef.current.style.transform = `translateZ(${-radiusRef.current}px) rotateY(${-targetAngle}deg)`;
    }

    // Update the top item container ONLY on explicit category selection
    if (index !== activeIndexRef.current) {
      selectedFromWheelRef.current = index;
      onSelectRef.current(index, false, false);
    } else {
      onSelectRef.current(index, true, false);
    }
  };

  return (
    <section
      className="relative isolate w-full overflow-x-clip pt-1.5 sm:pt-3 pb-0.5 sm:pb-1 text-center select-none"
      aria-label="Category wheel"
    >
      <div
        id={wheelId}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className="relative mx-auto w-full max-w-[1040px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-4 rounded-2xl"
        style={{ height: `${geometry.wheelHeight}px` }}
      >
        {/* 3D circular rotating scene */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="bbw-scene absolute inset-x-0 top-0 overflow-x-clip overflow-y-visible touch-pan-y cursor-grab active:cursor-grabbing"
          style={{ height: `${geometry.sceneHeight}px` }}
        >
          <div
            ref={ringRef}
            className="bbw-ring absolute left-1/2 top-1/2 h-0 w-0"
          >
            {categories.map((cat, i) => {
              const isSelected = i === activeIndex;
              const isFront = i === frontIndex;
              // Calculate shortest circular distance from the wheel's front-most card so depth dimming follows rotation
              let dist = Math.abs(i - frontIndex);
              if (dist > count / 2) dist = count - dist;
              const cardOpacity =
                dist === 0 ? 1 : dist === 1 ? 0.94 : dist === 2 ? 0.8 : dist === 3 ? 0.62 : 0.36;
              const hasBrokenImg = brokenImages[cat.id];
              const optSrc = getOptimizedImageUrl(cat.image, 'wheel');
              const isNearFront = dist <= 2;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCardClick(i)}
                  aria-pressed={isSelected}
                  aria-label={`${cat.title}${isSelected ? ' (selected)' : ''}`}
                  className={`bbw-card absolute flex flex-col items-center justify-center rounded-2xl border bg-white px-2.5 py-2.5 text-center text-[var(--bbw-ink)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] ${
                    isSelected
                      ? 'bbw-card-active border-[var(--bbw-caramel)]'
                      : 'border-[var(--bbw-line)]'
                  }`}
                  style={{
                    width: `${geometry.cardWidth}px`,
                    height: `${geometry.cardHeight}px`,
                    left: `${-geometry.cardWidth / 2}px`,
                    top: `${-geometry.cardHeight / 2}px`,
                    transform: `rotateY(${i * step}deg) translateZ(${geometry.radius}px)${
                      isFront ? ' scale(1.03)' : ''
                    }`,
                    opacity: cardOpacity,
                  }}
                >
                  {optSrc && !hasBrokenImg ? (
                    mediaFit === 'cover' ? (
                      <div
                        className="w-full overflow-hidden rounded-xl border border-[var(--bbw-line)]/70 bg-[var(--bbw-soft)] pointer-events-none"
                        style={{ height: `${geometry.picHeight}px` }}
                      >
                        <OptimizedImage
                          src={optSrc}
                          fallbackSrc={cat.image}
                          alt=""
                          loading={isNearFront ? 'eager' : 'lazy'}
                          fetchPriority={dist === 0 ? 'high' : 'auto'}
                          draggable={false}
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [cat.id]: true }))
                          }
                          className="block h-full w-full object-cover pointer-events-none select-none"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-full pointer-events-none"
                        style={{ height: `${geometry.picHeight}px` }}
                      >
                        <OptimizedImage
                          src={optSrc}
                          fallbackSrc={cat.image}
                          alt=""
                          loading={isNearFront ? 'eager' : 'lazy'}
                          fetchPriority={dist === 0 ? 'high' : 'auto'}
                          draggable={false}
                          showSkeleton={dist <= 1}
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [cat.id]: true }))
                          }
                          className="block h-full w-full object-contain pointer-events-none select-none"
                          containerClassName="relative h-full w-full overflow-hidden rounded-lg"
                        />
                      </div>
                    )
                  ) : (
                    <span
                      aria-hidden="true"
                      className="font-playfair grid w-full place-items-center text-[42px] font-bold leading-none text-[var(--bbw-caramel)]"
                      style={{ height: `${geometry.picHeight}px` }}
                    >
                      {cat.image ? cat.title.charAt(0) : '+'}
                    </span>
                  )}
                  <span className="font-playfair mt-2 line-clamp-2 text-[13.5px] sm:text-[14.5px] font-bold leading-[1.2] text-[var(--bbw-ink)]">
                    {cat.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hint + quiet position counter & optional auto-rotate pause toggle */}
      <div className="mx-auto max-w-[540px] px-4 pt-0.5 sm:pt-1">
        <p className="hidden sm:block text-[13px] leading-snug text-[var(--bbw-cocoa)]">
          {hint}
        </p>
        <div className="mt-1 sm:mt-2.5 flex items-center justify-center gap-3 text-[12px] text-[var(--bbw-cocoa)]">
          <span className="tabular-nums tracking-[0.06em]">
            {frontIndex + 1} / {count}
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-[var(--bbw-line)]" />
          <span className="font-playfair italic text-[13px] text-[var(--bbw-caramel)]">
            {categories[frontIndex]?.title}
          </span>
          {!reducedMotion && (
            <>
              <span aria-hidden="true" className="h-3 w-px bg-[var(--bbw-line)]" />
              <button
                type="button"
                onClick={() => {
                  setAutoPlayEnabled((v) => {
                    const next = !v;
                    if (next) {
                      pausedUntilRef.current = 0;
                    } else {
                      stopContinuousRotationMode();
                      const snapped = Math.round(angleRef.current / step) * step;
                      const normalized = ((Math.round(snapped / step) % count) + count) % count;
                      angleRef.current = snapped;
                      frontIndexRef.current = normalized;
                      setFrontIndex(normalized);
                      setAngle(snapped);
                    }
                    return next;
                  });
                }}
                aria-label={autoPlayEnabled ? 'Pause wheel rotation' : 'Resume wheel rotation'}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2 py-0.5 text-[12px] text-[var(--bbw-cocoa)] transition-colors hover:bg-[var(--bbw-soft)] hover:text-[var(--bbw-ink)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
              >
                {autoPlayEnabled ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Rotate</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export const DrinkMenuWheel = React.memo(DrinkMenuWheelComponent);
