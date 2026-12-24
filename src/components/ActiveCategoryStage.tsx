import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Coffee, UtensilsCrossed } from 'lucide-react';
import { getOptimizedImageUrl, getThumbPlaceholderUrl } from '../lib/imageOptimizer';
import type { GenericWheelCategory, GenericWheelItem } from './DrinkMenuWheel';
import { OptimizedImage } from './OptimizedImage';

interface ActiveCategoryStageProps {
  category: GenericWheelCategory;
  activeIndex: number;
  totalCount: number;
  direction: 1 | -1;
  onPrev: () => void;
  onNext: () => void;
  onSelectItem: (itemIndex: number, item: GenericWheelItem) => void;
  stageRef?: React.RefObject<HTMLElement | null>;
  mediaFit?: 'contain' | 'cover';
  placeholderIcon?: 'cup' | 'plate';
  skipAnimation?: boolean;
}

const stageVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 56,
    y: 8,
    rotateY: dir * -12,
    scale: 0.97,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    rotateY: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -48,
    y: -4,
    rotateY: dir * 10,
    scale: 0.98,
  }),
};

const ActiveCategoryStageComponent: React.FC<ActiveCategoryStageProps> = ({
  category,
  activeIndex,
  totalCount,
  direction,
  onPrev,
  onNext,
  onSelectItem,
  stageRef,
  mediaFit = 'contain',
  placeholderIcon = 'cup',
  skipAnimation = false,
}) => {
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const [failedThumbKeys, setFailedThumbKeys] = useState<Record<string, boolean>>({});

  const tiltWrapperRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartTimeRef = useRef<number>(0);
  const lastDragDxRef = useRef<number>(0);
  const wasDragRef = useRef<boolean>(false);
  const swipeCommittedRef = useRef<boolean>(false);
  const capturedPointerIdRef = useRef<number | null>(null);

  const stageImageSrc = getOptimizedImageUrl(category.image, 'stage');
  const stagePlaceholderSrc = getThumbPlaceholderUrl(category.image);
  const showImage = Boolean(stageImageSrc && !failedImageIds[category.id]);
  const isCover = mediaFit === 'cover';

  const applyTiltTransform = (dx: number, dragging: boolean) => {
    const el = tiltWrapperRef.current;
    if (!el) return;
    if (!dragging) {
      el.style.transition =
        'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease';
      el.style.transform = 'translate3d(0, 0, 0) rotateY(0deg)';
      el.style.opacity = '1';
      return;
    }
    const rotY = -dx * 0.065;
    const opacity = Math.max(0.72, 1 - Math.abs(dx) / 460);
    el.style.transition = 'none';
    el.style.transform = `translate3d(${dx * 0.44}px, 0, 0) rotateY(${rotY}deg)`;
    el.style.opacity = String(opacity);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button[data-stage-arrow="true"]')) {
      return;
    }
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartTimeRef.current = performance.now();
    lastDragDxRef.current = 0;
    swipeCommittedRef.current = false;
    wasDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    // Preserve native vertical page scrolling whenever vertical intent dominates
    if (!swipeCommittedRef.current) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        dragStartXRef.current = null;
        dragStartYRef.current = null;
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        swipeCommittedRef.current = true;
        wasDragRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
          capturedPointerIdRef.current = e.pointerId;
        } catch {
          // Ignore if browser rejects capture
        }
      } else {
        return;
      }
    }

    lastDragDxRef.current = dx;
    const clamped = Math.max(-140, Math.min(140, dx));
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        applyTiltTransform(clamped, true);
      });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (capturedPointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(capturedPointerIdRef.current);
      } catch {
        // Ignore if already released
      }
      capturedPointerIdRef.current = null;
    }

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (dragStartXRef.current === null && !swipeCommittedRef.current) return;

    const dx = lastDragDxRef.current;
    const dt = Math.max(16, performance.now() - dragStartTimeRef.current);
    const velocity = Math.abs(dx) / dt;
    const committed = swipeCommittedRef.current;

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    lastDragDxRef.current = 0;
    swipeCommittedRef.current = false;
    applyTiltTransform(0, false);

    if (committed && (Math.abs(dx) > 38 || (Math.abs(dx) > 20 && velocity > 0.35))) {
      if (dx < 0) {
        onNext();
      } else {
        onPrev();
      }
    }

    if (committed) {
      window.setTimeout(() => {
        wasDragRef.current = false;
      }, 80);
    } else {
      wasDragRef.current = false;
    }
  };

  const handleSafeItemClick = (idx: number, item: GenericWheelItem) => {
    if (wasDragRef.current) return;
    onSelectItem(idx, item);
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onPrev();
    }
  };

  const PlaceholderIcon = placeholderIcon === 'plate' ? UtensilsCrossed : Coffee;

  return (
    <main
      ref={stageRef}
      id={category.id}
      tabIndex={-1}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${category.title} category details. Swipe or use arrow keys to switch categories.`}
      onKeyDown={handleStageKeyDown}
      className="relative mx-auto w-full max-w-[540px] lg:max-w-[1060px] px-4 sm:px-6 lg:px-16 pt-5 pb-10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] rounded-2xl"
    >
      {/* Desktop flanking arrows */}
      <button
        type="button"
        data-stage-arrow="true"
        onClick={onPrev}
        aria-label="Previous category details"
        className="hidden lg:flex absolute left-2 top-52 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm transition-transform duration-200 hover:bg-[var(--bbw-soft)] hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-2 cursor-pointer"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button
        type="button"
        data-stage-arrow="true"
        onClick={onNext}
        aria-label="Next category details"
        className="hidden lg:flex absolute right-2 top-52 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm transition-transform duration-200 hover:bg-[var(--bbw-soft)] hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-2 cursor-pointer"
      >
        <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </button>

      {/* Swipeable 3D perspective container (touch-pan-y keeps vertical scrolling natural) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative overflow-x-clip touch-pan-y select-none"
        style={{ perspective: '1100px' }}
      >
        {/* Mobile left/right arrows flanking the category stage photo */}
        <button
          type="button"
          data-stage-arrow="true"
          onClick={onPrev}
          aria-label="Previous category details"
          className="flex lg:hidden absolute left-0 top-[130px] sm:top-[155px] -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm transition-transform duration-200 hover:bg-[var(--bbw-soft)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          data-stage-arrow="true"
          onClick={onNext}
          aria-label="Next category details"
          className="flex lg:hidden absolute right-0 top-[130px] sm:top-[155px] -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm transition-transform duration-200 hover:bg-[var(--bbw-soft)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {/* Zero-re-render live drag-follow 3D tilt wrapper */}
        <div
          ref={tiltWrapperRef}
          className={skipAnimation ? 'bbw-stage-static' : undefined}
          style={{ transformStyle: 'preserve-3d' }}
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={category.id}
              custom={direction}
              variants={stageVariants}
              initial={skipAnimation ? false : 'enter'}
              animate="center"
              exit={skipAnimation ? { opacity: 1, transition: { duration: 0 } } : 'exit'}
              transition={
                skipAnimation
                  ? { duration: 0 }
                  : {
                      duration: 0.34,
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              style={{ transformStyle: 'preserve-3d' }}
              className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-12"
            >
              {/* Left / Top: 3D perspective stage */}
              <div className="lg:sticky lg:top-8 px-11 lg:px-0">
                <div className="bbw-stage relative flex h-[260px] sm:h-[310px] lg:h-[370px] w-full items-center justify-center overflow-hidden">
                  {showImage && stageImageSrc ? (
                    <div className="relative z-10 flex h-full w-full items-center justify-center">
                      {isCover ? (
                        <div className="bbw-drink aspect-[4/3] w-[96%] max-w-[340px] overflow-hidden rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] shadow-[0_18px_32px_-20px_rgba(43,26,18,0.45)]">
                          <OptimizedImage
                            src={stageImageSrc}
                            fallbackSrc={category.image}
                            placeholderSrc={stagePlaceholderSrc}
                            alt={category.imageAlt}
                            loading="eager"
                            fetchPriority="high"
                            draggable={false}
                            onError={() =>
                              setFailedImageIds((prev) => ({
                                ...prev,
                                [category.id]: true,
                              }))
                            }
                            className="block h-full w-full object-cover pointer-events-none select-none"
                          />
                        </div>
                      ) : (
                        <div className="bbw-drink flex h-[240px] w-[240px] sm:h-[290px] sm:w-[290px] lg:h-[340px] lg:w-[340px] items-center justify-center">
                          <OptimizedImage
                            src={stageImageSrc}
                            fallbackSrc={category.image}
                            alt={category.imageAlt}
                            loading="eager"
                            fetchPriority="high"
                            draggable={false}
                            showSkeleton={false}
                            onError={() =>
                              setFailedImageIds((prev) => ({
                                ...prev,
                                [category.id]: true,
                              }))
                            }
                            className="block h-full w-full object-contain pointer-events-none select-none"
                            containerClassName="relative h-full w-full flex items-center justify-center"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bbw-drink flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50">
                      <span
                        aria-hidden="true"
                        className="font-playfair text-[84px] sm:text-[96px] font-bold leading-none text-[var(--bbw-caramel)]"
                      >
                        {category.image ? category.title.charAt(0) : '+'}
                      </span>
                    </div>
                  )}
                </div>
                <div
                  aria-hidden="true"
                  className="mx-auto mt-1 hidden h-px w-40 bg-gradient-to-r from-transparent via-[var(--bbw-line)] to-transparent lg:block"
                />
              </div>

              {/* Right / Bottom: Category heading, description & fast thumbnail menu list */}
              <div className="pt-2 lg:pt-8">
                <div className="border-b border-[var(--bbw-line)] pb-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-playfair m-0 text-[28px] sm:text-[32px] font-bold leading-[1.15] text-[var(--bbw-ink)]">
                      {category.title}
                    </h2>
                    <span className="shrink-0 text-[12px] tracking-[0.06em] text-[var(--bbw-cocoa)] tabular-nums">
                      {activeIndex + 1} / {totalCount}
                    </span>
                  </div>
                  <p className="mt-1.5 mb-0 text-[15px] sm:text-[16px] leading-[1.55] text-[var(--bbw-cocoa)]">
                    {category.description}
                  </p>
                </div>

                <ul
                  className="m-0 mt-3 p-0 list-none flex flex-col gap-2"
                  aria-label={`${category.title} menu items`}
                >
                  {category.items.map((item: GenericWheelItem, idx) => {
                    const thumbKey = `${category.id}-${item.name}-${idx}`;
                    const thumbSrc = getOptimizedImageUrl(item.image, 'thumb');
                    const hasThumb = Boolean(thumbSrc && !failedThumbKeys[thumbKey]);
                    const isContain = item.imageFit === 'contain';
                    // Gentle capped stagger keeps transitions crisp on average phones
                    const staggerDelayMs = Math.min(idx, 7) * 28;

                    return (
                      <li
                        key={thumbKey}
                        className="m-0 p-0 bbw-row-in"
                        style={{ animationDelay: `${staggerDelayMs}ms` }}
                      >
                        <button
                          type="button"
                          onClick={() => handleSafeItemClick(idx, item)}
                          className="group flex min-h-[54px] w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition-[background-color,transform] duration-200 ease-out hover:bg-[var(--bbw-soft)] active:scale-[0.985] active:bg-[#f2e8da] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                        >
                          {/* Lightweight 168px WebP thumbnail or cream cup/plate placeholder */}
                          {hasThumb && thumbSrc ? (
                            <div
                              className={`h-11 w-11 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--bbw-line)] transition-transform duration-300 ease-out group-hover:scale-105 ${
                                isContain ? 'bg-white p-0.5' : 'bg-[var(--bbw-soft)]'
                              }`}
                            >
                              <OptimizedImage
                                src={thumbSrc}
                                fallbackSrc={item.image}
                                alt={item.imageAlt ?? item.name}
                                loading={idx < 6 ? 'eager' : 'lazy'}
                                fetchPriority={idx < 3 ? 'high' : 'auto'}
                                draggable={false}
                                onError={() =>
                                  setFailedThumbKeys((prev) => ({
                                    ...prev,
                                    [thumbKey]: true,
                                  }))
                                }
                                className={`block h-full w-full pointer-events-none select-none ${
                                  isContain ? 'object-contain' : 'object-cover'
                                }`}
                              />
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]/70 transition-transform duration-300 ease-out group-hover:scale-105"
                            >
                              <PlaceholderIcon className="h-4.5 w-4.5" strokeWidth={1.6} />
                            </div>
                          )}

                          <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
                            <span className="min-w-0 text-[16px] leading-[1.35] text-[var(--bbw-ink)] transition-colors duration-200 group-hover:text-[var(--bbw-caramel)]">
                              {item.name}
                            </span>
                            <i
                              className="bbw-leader transition-opacity duration-200 group-hover:opacity-80"
                              aria-hidden="true"
                            />
                            <b className="max-w-[44%] shrink-0 text-right text-[15.5px] font-bold leading-[1.35] text-[var(--bbw-ink)] tabular-nums">
                              {item.price}
                            </b>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-4 px-1.5 text-[12.5px] text-[var(--bbw-cocoa)]">
                  Tap any item for details. Swipe left or right to change category.
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
};

export const ActiveCategoryStage = React.memo(ActiveCategoryStageComponent);
