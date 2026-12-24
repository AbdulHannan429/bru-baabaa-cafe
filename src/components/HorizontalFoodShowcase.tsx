import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { FoodCategoryVisual } from '../assets/brandAssets';
import { getMenuItemImage } from '../assets/menuItemImages';
import { MenuItem } from '../data/menuData';
import { useTilt3D } from '../utils/useTilt3D';
import { playUiOpen, playUiTick } from '../utils/uiSound';
import { createImageDepthReveal } from '../animations/gsapSetup';
import { ItemPlateVisual } from './ItemPlateVisual';

export interface HorizontalFoodShowcaseProps {
  visual: FoodCategoryVisual;
  courseIndex: number;
  items: MenuItem[];
  onInspectItem: (itemName: string) => void;
  onInspectCourse: () => void;
  onViewInFullMenu: () => void;
  footerSlot?: React.ReactNode;
}

interface FoodItemPlateCardProps {
  item: MenuItem;
  index: number;
  total: number;
  visual: FoodCategoryVisual;
  isWide: boolean;
  onInspect: () => void;
  canClickRef: React.MutableRefObject<boolean>;
}

const FoodItemPlateCard: React.FC<FoodItemPlateCardProps> = ({
  item,
  index,
  total,
  visual,
  isWide,
  onInspect,
  canClickRef,
}) => {
  const { containerRef, sheenRef, shadowRef, bindTilt } = useTilt3D<HTMLDivElement>({
    maxRotateX: 3.0,
    maxRotateY: 3.6,
    liftPx: 3,
    perspectivePx: 1320,
    damping: 0.16,
    shadowShiftPx: 10,
  });

  const imageEntry = getMenuItemImage('food', visual.id, item.name);
  const hasPhoto = Boolean(imageEntry.src);
  const plateNum = String(index + 1).padStart(2, '0');
  const totalNum = String(total).padStart(2, '0');

  const priceLabel =
    item.price !== undefined
      ? `₹${item.price}`
      : item.note || '';

  return (
    <div
      className={`h-food-card snap-start shrink-0 ${
        isWide
          ? 'w-[84vw] sm:w-[440px] lg:w-[520px]'
          : 'w-[78vw] sm:w-[312px] lg:w-[344px]'
      }`}
    >
      <div
        ref={containerRef}
        {...bindTilt}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
        className="group relative flex h-full flex-col"
      >
        {/* Subtle grounded shadow plane */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-1 top-3 bg-[#1A0E08] blur-lg opacity-[0.07]"
          style={{ transform: 'translate3d(0, 6px, -24px) scale(0.97)' }}
        />

        {/* Structural editorial plate — NO overflow-hidden so inner layers preserve 3D depth */}
        <button
          type="button"
          onClick={() => {
            if (!canClickRef.current) return;
            playUiOpen();
            onInspect();
          }}
          aria-label={`Inspect ${item.name}${item.price ? `, ₹${item.price}` : ''}`}
          style={{ transformStyle: 'preserve-3d' }}
          className="bb-press flex h-full w-full flex-col rounded-[3px] border border-[#24160F]/12 bg-[#FBF7F0] text-left transition-[border-color,background-color] duration-300 ease-out hover:border-[#24160F]/38 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
        >
          {/* Dedicated 1-to-1 photo OR letterpress specimen plate */}
          <div className="relative w-full overflow-hidden rounded-t-[2px]">
            <ItemPlateVisual
              visual={visual}
              entry={imageEntry}
              aspectClass={isWide ? 'aspect-[16/11]' : 'aspect-[4/3]'}
              loading={index < 3 ? 'eager' : 'lazy'}
              hoverZoom
              showCaptionInsideSpecimen={!hasPhoto}
            >
              {/* Specular sheen layer driven by useTilt3D */}
              <div
                ref={sheenRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 opacity-0"
              />

              {/* Top-right subtle folio index */}
              <span
                className={`pointer-events-none absolute top-3 right-3 z-20 rounded-[2px] px-2 py-0.5 font-mono-price text-[10px] tracking-[0.16em] tabular-nums ${
                  hasPhoto
                    ? 'bg-[#FBF7F0]/92 text-[#24160F]'
                    : 'text-[#24160F]/55'
                }`}
              >
                {plateNum} / {totalNum}
              </span>

              {/* Bottom-right crisp ₹ price directly over scrim when photo present */}
              {hasPhoto && priceLabel && (
                <span className="pointer-events-none absolute bottom-2.5 right-3.5 z-20 font-mono-price text-sm font-medium tracking-[0.04em] text-[#FBF7F0] tabular-nums">
                  {priceLabel}
                </span>
              )}
            </ItemPlateVisual>
          </div>

          {/* Open matted caption */}
          <div
            className="flex flex-1 flex-col justify-between px-4 py-4 sm:px-5 sm:py-4.5"
            style={{ transform: 'translateZ(18px)' }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-editorial text-[1.45rem] sm:text-[1.56rem] font-medium leading-[1.08] tracking-[-0.01em] text-[#24160F] transition-colors group-hover:text-[#8B4D24]">
                  {item.name}
                </h4>
                {item.note && (
                  <p className="mt-1 font-mono-price text-[10px] uppercase tracking-[0.14em] text-[#24160F]/58">
                    {item.note}
                  </p>
                )}
              </div>

              {!hasPhoto && priceLabel && (
                <span className="font-mono-price text-sm font-medium text-[#24160F] tabular-nums shrink-0">
                  {priceLabel}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#24160F]/10 pt-2.5 font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/68 transition-colors group-hover:border-[#24160F]/22 group-hover:text-[#8B4D24]">
              <span>
                {imageEntry.status === 'needs-review'
                  ? 'Inspect · Photo review'
                  : 'Inspect Plate'}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

/**
 * Horizontally scrollable food category shelf with native touch momentum,
 * desktop arrow buttons, click-drag panning, subtle edge cues, and a
 * hairline scroll progress bar. Uses strict 1-to-1 item image mappings.
 */
export const HorizontalFoodShowcase: React.FC<HorizontalFoodShowcaseProps> = ({
  visual,
  courseIndex,
  items,
  onInspectItem,
  onInspectCourse,
  onViewInFullMenu,
  footerSlot,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const canClickRef = useRef(true);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const syncScrollMetrics = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const overflowing = maxScroll > 8;
    setIsOverflowing(overflowing);
    setCanScrollLeft(rail.scrollLeft > 6);
    setCanScrollRight(rail.scrollLeft < maxScroll - 6);
    setScrollProgress(overflowing ? rail.scrollLeft / maxScroll : 0);
  }, []);

  useEffect(() => {
    syncScrollMetrics();
    const rail = railRef.current;
    if (!rail) return;

    const onScroll = () => syncScrollMetrics();
    rail.addEventListener('scroll', onScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncScrollMetrics);
      ro.observe(rail);
    }
    window.addEventListener('resize', syncScrollMetrics);

    return () => {
      rail.removeEventListener('scroll', onScroll);
      ro?.disconnect();
      window.removeEventListener('resize', syncScrollMetrics);
    };
  }, [syncScrollMetrics, items.length]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const initialCards = Array.from(el.querySelectorAll('.h-food-card')).slice(0, 5);
    if (initialCards.length === 0) return;
    const revealTween = createImageDepthReveal(initialCards, el, 0.06);
    return () => {
      revealTween?.scrollTrigger?.kill();
      revealTween?.kill();
    };
  }, []);

  const scrollByStep = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    playUiTick();
    const step = Math.max(280, Math.round(rail.clientWidth * 0.72));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({
      left: direction * step,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth + 8) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: rail.scrollLeft,
      moved: false,
    };
    canClickRef.current = true;
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const rail = railRef.current;
    if (!rail) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
      canClickRef.current = false;
    }
    if (dragStateRef.current.moved) {
      rail.scrollLeft = dragStateRef.current.startScrollLeft - dx;
    }
  };

  const endDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    if (dragStateRef.current.moved) {
      window.setTimeout(() => {
        canClickRef.current = true;
      }, 60);
    }
  };

  const isWide = items.length <= 2;
  const thumbWidthPct = isOverflowing
    ? Math.max(18, Math.min(55, (1 / Math.max(1.6, items.length * 0.42)) * 100))
    : 100;
  const thumbLeftPct = scrollProgress * (100 - thumbWidthPct);

  return (
    <article
      ref={sectionRef}
      id={`kitchen-course-${visual.id}`}
      data-course-id={visual.id}
      className="scroll-mt-32 border-t border-[#24160F]/14 pt-12 pb-6 sm:pt-16"
    >
      {/* Editorial Course Header */}
      <div className="mx-auto max-w-[1360px] px-6 sm:px-10 lg:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-price text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#8B4D24]">
              <span className="tabular-nums">0{courseIndex + 1}</span>
              <span aria-hidden="true" className="text-[#24160F]/25">
                ·
              </span>
              <span>{visual.itemCountLabel}</span>
              <span aria-hidden="true" className="text-[#24160F]/25">
                ·
              </span>
              <span className="text-[#24160F]/72 tabular-nums">{visual.priceRange}</span>
            </div>

            <h3 className="font-editorial mt-2 text-[clamp(2.2rem,4.4vw,3.55rem)] font-medium leading-[0.96] tracking-[-0.02em] text-[#24160F]">
              {visual.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playUiOpen();
                onInspectCourse();
              }}
              className="bb-press inline-flex items-center gap-1.5 border-b border-[#24160F]/30 pb-0.5 font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/78 hover:border-[#8B4D24] hover:text-[#8B4D24] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24160F]"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={() => {
                playUiTick();
                onViewInFullMenu();
              }}
              className="bb-press inline-flex items-center gap-1.5 border-b border-[#24160F]/30 pb-0.5 font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/78 hover:border-[#8B4D24] hover:text-[#8B4D24] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24160F]"
            >
              <span>Full Menu</span>
            </button>

            {isOverflowing && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollByStep(-1)}
                  disabled={!canScrollLeft}
                  aria-label={`Scroll ${visual.title} left`}
                  className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/20 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#24160F] disabled:cursor-default cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByStep(1)}
                  disabled={!canScrollRight}
                  aria-label={`Scroll ${visual.title} right`}
                  className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/20 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#24160F] disabled:cursor-default cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-bleed Horizontally Scrollable Item Showcase */}
      <div className="relative mt-7 sm:mt-9">
        {canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-12 sm:block bg-gradient-to-r from-[#F1EAE0] to-transparent"
          />
        )}
        {canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 sm:w-16 bg-gradient-to-l from-[#F1EAE0] to-transparent"
          />
        )}

        <div
          ref={railRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          aria-label={`${visual.title} dishes horizontal gallery`}
          className={`flex items-stretch gap-5 sm:gap-7 overflow-x-auto pb-5 pt-2 px-6 sm:px-10 lg:px-[max(3.5rem,calc((100vw-1360px)/2+3.5rem))] snap-x snap-mandatory ${
            isDragging ? 'cursor-grabbing select-none' : 'sm:cursor-grab'
          }`}
          style={{
            WebkitOverflowScrolling: 'touch',
            scrollPaddingInline: '1.5rem',
          }}
        >
          {items.map((item, idx) => (
            <FoodItemPlateCard
              key={item.name}
              item={item}
              index={idx}
              total={items.length}
              visual={visual}
              isWide={isWide}
              onInspect={() => onInspectItem(item.name)}
              canClickRef={canClickRef}
            />
          ))}
        </div>

        {/* Hairline Horizontal Scroll Progress Indicator */}
        <div className="mx-auto mt-1 max-w-[1360px] px-6 sm:px-10 lg:px-14">
          <div className="flex items-center gap-4">
            <div className="relative h-[1.5px] flex-1 bg-[#24160F]/12">
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 bg-[#8B4D24] transition-[left,width] duration-150 ease-out"
                style={{
                  left: `${thumbLeftPct}%`,
                  width: `${thumbWidthPct}%`,
                }}
              />
            </div>
            {isOverflowing && (
              <span className="font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#24160F]/56 whitespace-nowrap shrink-0">
                Swipe / Scroll →
              </span>
            )}
          </div>
        </div>
      </div>

      {footerSlot && (
        <div className="mx-auto mt-8 max-w-[1360px] px-6 sm:px-10 lg:px-14">
          {footerSlot}
        </div>
      )}
    </article>
  );
};
