import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { WheelCategory } from '../data/wheelDrinkMenu';
import { WHEEL_META } from '../data/wheelDrinkMenu';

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
  onSelect: (index: number, fromActiveTap?: boolean) => void;
  pausedByModal?: boolean;
  hint?: string;
  ariaLabel?: string;
  mediaFit?: 'contain' | 'cover';
  wheelId?: string;
  pauseSignal?: number;
}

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
    const cardWidth = 136;
    const gap = 28;
    const radius = Math.round((cardWidth + gap) / 2 / Math.tan(Math.PI / count));
    return {
      cardWidth,
      cardHeight: 196,
      radius,
      wheelHeight: 248,
      sceneHeight: 234,
      picHeight: 100,
    };
  }

  // Matches reference HTML exact proportions on mobile (120x190, R=round(60/tan(pi/N)))
  // and scales gently with clean spacing on tablet/desktop viewports.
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
  const cardWidth = 120;
  const radius = Math.round(cardWidth / 2 / Math.tan(Math.PI / count));
  return {
    cardWidth,
    cardHeight: 190,
    radius,
    wheelHeight: 246,
    sceneHeight: 230,
    picHeight: 110,
  };
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const DrinkMenuWheel: React.FC<DrinkMenuWheelProps> = ({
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
  const step = 360 / count;

  const [geometry, setGeometry] = useState<WheelGeometry>(() =>
    computeGeometry(typeof window !== 'undefined' ? window.innerWidth : 390, count)
  );
  const [angle, setAngle] = useState<number>(activeIndex * step);
  const [dragOffsetDeg, setDragOffsetDeg] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getPrefersReducedMotion);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const prevIndexRef = useRef<number>(activeIndex);
  const pausedUntilRef = useRef<number>(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const lastDragDeltaRef = useRef<number>(0);
  const wasDragRef = useRef<boolean>(false);
  const sceneRef = useRef<HTMLDivElement | null>(null);

  const bumpPause = useCallback(() => {
    pausedUntilRef.current = Date.now() + 8000;
  }, []);

  // Pause auto-rotation when the synced lower stage is swiped or stepped via arrows
  useEffect(() => {
    if (pauseSignal > 0) {
      bumpPause();
    }
  }, [bumpPause, pauseSignal]);

  // Track viewport resize for responsive 3D cylinder geometry
  useEffect(() => {
    const handleResize = () => {
      setGeometry(computeGeometry(window.innerWidth, count));
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [count]);

  // Listen to reduced-motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Shortest-path angular transition whenever activeIndex updates
  useEffect(() => {
    const prev = prevIndexRef.current;
    if (prev === activeIndex) return;
    let delta = ((activeIndex - prev) % count + count) % count;
    if (delta > count / 2) delta -= count;
    setAngle((curr) => curr + delta * step);
    prevIndexRef.current = activeIndex;
  }, [activeIndex, count, step]);

  const goPrev = useCallback(() => {
    bumpPause();
    onSelect((activeIndex - 1 + count) % count, false);
  }, [activeIndex, bumpPause, count, onSelect]);

  const goNext = useCallback(() => {
    bumpPause();
    onSelect((activeIndex + 1) % count, false);
  }, [activeIndex, bumpPause, count, onSelect]);

  // Auto-rotate every 4.5s when enabled and idle (matching reference behavior)
  useEffect(() => {
    if (reducedMotion || !autoPlayEnabled || pausedByModal || isHovered || isDragging) {
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() > pausedUntilRef.current && !document.hidden) {
        onSelect((prevIndexRef.current + 1) % count, false);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoPlayEnabled, count, isDragging, isHovered, onSelect, pausedByModal, reducedMotion]);

  // Pointer drag / swipe handling with live subtle rotation feedback
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    lastDragDeltaRef.current = 0;
    wasDragRef.current = false;
    setIsDragging(false);
    setDragOffsetDeg(0);
    bumpPause();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    // Ignore predominantly vertical scrolling gestures on mobile
    if (!isDragging && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      return;
    }

    if (Math.abs(dx) > 8) {
      wasDragRef.current = true;
      setIsDragging(true);
    }
    lastDragDeltaRef.current = dx;
    const degPerPx = step / Math.max(geometry.cardWidth * 0.9, 100);
    setDragOffsetDeg(Math.max(-step * 1.4, Math.min(step * 1.4, -dx * degPerPx)));
  };

  const finishDrag = () => {
    if (dragStartXRef.current === null) return;
    const dx = lastDragDeltaRef.current;
    dragStartXRef.current = null;
    dragStartYRef.current = null;
    lastDragDeltaRef.current = 0;
    setIsDragging(false);
    setDragOffsetDeg(0);

    if (Math.abs(dx) > 40) {
      bumpPause();
      if (dx < 0) {
        onSelect((activeIndex + 1) % count, false);
      } else {
        onSelect((activeIndex - 1 + count) % count, false);
      }
      window.setTimeout(() => {
        wasDragRef.current = false;
      }, 60);
    } else {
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
    onSelect(index, index === activeIndex);
  };

  const effectiveAngle = angle + dragOffsetDeg;

  return (
    <section
      className="w-full pt-3 pb-1 text-center select-none"
      aria-label="Drink category wheel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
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
          ref={sceneRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="bbw-scene absolute inset-x-0 top-0 overflow-x-clip overflow-y-visible touch-pan-y cursor-grab active:cursor-grabbing"
          style={{ height: `${geometry.sceneHeight}px` }}
        >
          <div
            className={`bbw-ring absolute left-1/2 top-1/2 h-0 w-0 ${
              isDragging ? 'bbw-ring-dragging' : ''
            }`}
            style={{
              transform: `translateZ(${-geometry.radius}px) rotateY(${-effectiveAngle}deg)`,
            }}
          >
            {categories.map((cat, i) => {
              const isActive = i === activeIndex;
              // Calculate shortest circular distance so far-back cards gently dim for realistic depth
              let dist = Math.abs(i - activeIndex);
              if (dist > count / 2) dist = count - dist;
              const cardOpacity =
                dist === 0 ? 1 : dist === 1 ? 0.94 : dist === 2 ? 0.8 : dist === 3 ? 0.62 : 0.38;
              const hasBrokenImg = brokenImages[cat.id];

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCardClick(i)}
                  aria-pressed={isActive}
                  aria-label={`${cat.title}${isActive ? ' (selected)' : ''}`}
                  className={`bbw-card absolute flex flex-col items-center justify-center rounded-2xl border bg-white px-2.5 py-2.5 text-center text-[var(--bbw-ink)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] ${
                    isActive
                      ? 'bbw-card-active border-[var(--bbw-caramel)]'
                      : 'border-[var(--bbw-line)]'
                  }`}
                  style={{
                    width: `${geometry.cardWidth}px`,
                    height: `${geometry.cardHeight}px`,
                    left: `${-geometry.cardWidth / 2}px`,
                    top: `${-geometry.cardHeight / 2}px`,
                    transform: `rotateY(${i * step}deg) translateZ(${geometry.radius}px)`,
                    opacity: cardOpacity,
                  }}
                >
                  {cat.image && !hasBrokenImg ? (
                    mediaFit === 'cover' ? (
                      <div
                        className="w-full overflow-hidden rounded-xl border border-[var(--bbw-line)]/70 bg-[var(--bbw-soft)] pointer-events-none"
                        style={{ height: `${geometry.picHeight}px` }}
                      >
                        <img
                          src={cat.image}
                          alt=""
                          draggable={false}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [cat.id]: true }))
                          }
                          className="block h-full w-full object-cover pointer-events-none select-none"
                        />
                      </div>
                    ) : (
                      <img
                        src={cat.image}
                        alt=""
                        draggable={false}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [cat.id]: true }))
                        }
                        className="block w-full object-contain pointer-events-none select-none"
                        style={{ height: `${geometry.picHeight}px` }}
                      />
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
      <div className="mx-auto max-w-[540px] px-4 pt-1">
        <p className="text-[13px] leading-snug text-[var(--bbw-cocoa)]">
          {hint}
        </p>
        <div className="mt-2.5 flex items-center justify-center gap-3 text-[12px] text-[var(--bbw-cocoa)]">
          <span className="tabular-nums tracking-[0.06em]">
            {activeIndex + 1} / {count}
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-[var(--bbw-line)]" />
          <span className="font-playfair italic text-[13px] text-[var(--bbw-caramel)]">
            {categories[activeIndex]?.title}
          </span>
          {!reducedMotion && (
            <>
              <span aria-hidden="true" className="h-3 w-px bg-[var(--bbw-line)]" />
              <button
                type="button"
                onClick={() => {
                  bumpPause();
                  setAutoPlayEnabled((v) => !v);
                }}
                aria-label={autoPlayEnabled ? 'Pause wheel rotation' : 'Resume wheel rotation'}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2 py-0.5 text-[12px] text-[var(--bbw-cocoa)] transition-colors hover:bg-[var(--bbw-soft)] hover:text-[var(--bbw-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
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
