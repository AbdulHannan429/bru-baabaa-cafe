import React, { useState } from 'react';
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
  headingRef?: React.RefObject<HTMLDivElement | null>;
  mediaFit?: 'contain' | 'cover';
  placeholderIcon?: 'cup' | 'plate';
  skipAnimation?: boolean;
}

const ActiveCategoryStageComponent: React.FC<ActiveCategoryStageProps> = ({
  category,
  activeIndex,
  totalCount,
  direction: _direction,
  onPrev,
  onNext,
  onSelectItem,
  stageRef,
  headingRef,
  mediaFit = 'contain',
  placeholderIcon = 'cup',
  skipAnimation: _skipAnimation = true,
}) => {
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const [failedThumbKeys, setFailedThumbKeys] = useState<Record<string, boolean>>({});

  const stageImageSrc = getOptimizedImageUrl(category.image, 'stage');
  const stagePlaceholderSrc = getThumbPlaceholderUrl(category.image);
  const showImage = Boolean(stageImageSrc && !failedImageIds[category.id]);
  const isCover = mediaFit === 'cover';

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
      aria-label={`${category.title} category details. Use the arrows or tap a category in the wheel below to switch.`}
      onKeyDown={handleStageKeyDown}
      className="bbw-stage-static relative isolate mx-auto w-full max-w-[540px] lg:max-w-[1060px] px-4 sm:px-6 lg:px-16 pt-3 sm:pt-4 pb-8 sm:pb-10 lg:pb-8 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] rounded-2xl overflow-x-clip"
    >
      {/* Desktop flanking arrows */}
      <button
        type="button"
        data-stage-arrow="true"
        onClick={onPrev}
        aria-label="Previous category details"
        className="hidden lg:flex absolute left-2 top-52 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm hover:bg-[var(--bbw-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-2 cursor-pointer"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button
        type="button"
        data-stage-arrow="true"
        onClick={onNext}
        aria-label="Next category details"
        className="hidden lg:flex absolute right-2 top-52 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm hover:bg-[var(--bbw-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-2 cursor-pointer"
      >
        <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </button>

      {/* Stationary item container: Heading -> Image -> Description -> Items on mobile; side-by-side on desktop */}
      <div className="relative w-full select-none">
        <div className="grid w-full grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:items-start lg:gap-x-12">
          {/* 1. Category heading & counter (aligned near top on scroll) */}
          <div
            ref={headingRef}
            className="order-1 pb-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:pb-0 lg:pt-4 scroll-mt-[calc(env(safe-area-inset-top,0px)+14px)]"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-playfair m-0 text-[24px] sm:text-[28px] lg:text-[32px] font-bold leading-[1.15] text-[var(--bbw-ink)]">
                {category.title}
              </h2>
              <span className="shrink-0 text-[12px] tracking-[0.06em] text-[var(--bbw-cocoa)] tabular-nums">
                {activeIndex + 1} / {totalCount}
              </span>
            </div>
          </div>

          {/* 2. Category image with mobile Prev/Next arrows centered on the photo */}
          <div className="order-2 relative flex h-[144px] sm:h-[184px] lg:order-none lg:col-start-1 lg:row-start-1 lg:row-span-3 lg:h-[360px] w-full shrink-0 items-center justify-center px-11 lg:px-0">
            <button
              type="button"
              data-stage-arrow="true"
              onClick={onPrev}
              aria-label="Previous category details"
              className="flex lg:hidden absolute left-0 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm hover:bg-[var(--bbw-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              data-stage-arrow="true"
              onClick={onNext}
              aria-label="Next category details"
              className="flex lg:hidden absolute right-0 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white/95 text-[var(--bbw-ink)] shadow-sm hover:bg-[var(--bbw-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
              {showImage && stageImageSrc ? (
                <div className="relative z-10 flex h-full w-full items-center justify-center">
                  {isCover ? (
                    <div className="aspect-[4/3] h-[132px] sm:h-[168px] lg:h-auto lg:w-[96%] lg:max-w-[340px] max-w-full overflow-hidden rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] shadow-[0_18px_32px_-20px_rgba(43,26,18,0.45)]">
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
                    <div className="flex h-[132px] w-[132px] sm:h-[168px] sm:w-[168px] lg:h-[330px] lg:w-[330px] items-center justify-center">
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
                <div className="flex h-28 w-28 sm:h-36 sm:w-36 lg:h-52 lg:w-52 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50">
                  <span
                    aria-hidden="true"
                    className="font-playfair text-[58px] sm:text-[72px] lg:text-[96px] font-bold leading-none text-[var(--bbw-caramel)]"
                  >
                    {category.image ? category.title.charAt(0) : '+'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 3. Category description */}
          <div className="order-3 min-w-0 border-b border-[var(--bbw-line)] pb-2 sm:pb-3 pt-1 lg:order-none lg:col-start-2 lg:row-start-2">
            <p className="m-0 text-[13.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-[var(--bbw-cocoa)]">
              {category.description}
            </p>
          </div>

          {/* 4. Menu items list */}
          <div className="order-4 min-w-0 lg:order-none lg:col-start-2 lg:row-start-3">
            <ul
              className="m-0 mt-2 sm:mt-2.5 flex list-none flex-col gap-1.5 sm:gap-2 p-0"
              aria-label={`${category.title} menu items`}
            >
              {category.items.map((item: GenericWheelItem, idx) => {
                const thumbKey = `${category.id}-${item.name}-${idx}`;
                const thumbSrc = getOptimizedImageUrl(item.image, 'thumb');
                const hasThumb = Boolean(thumbSrc && !failedThumbKeys[thumbKey]);
                const isContain = item.imageFit === 'contain';

                return (
                  <li
                    key={thumbKey}
                    className="m-0 shrink-0 p-0"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectItem(idx, item)}
                      className="group flex min-h-[54px] w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition-colors duration-200 ease-out hover:bg-[var(--bbw-soft)] active:bg-[#f2e8da] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                    >
                      {/* Lightweight WebP thumbnail or cream cup/plate placeholder */}
                      {hasThumb && thumbSrc ? (
                        <div
                          className={`h-11 w-11 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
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
                          className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]/70"
                        >
                          <PlaceholderIcon className="h-4.5 w-4.5" strokeWidth={1.6} />
                        </div>
                      )}

                      <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
                        <span className="min-w-0 text-[16px] leading-[1.35] text-[var(--bbw-ink)] group-hover:text-[var(--bbw-caramel)]">
                          {item.name}
                        </span>
                        <i
                          className="bbw-leader"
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

            <p className="mt-3 px-1.5 mb-0 text-[12px] sm:text-[12.5px] text-[var(--bbw-cocoa)]">
              Tap any item for details. Tap a category in the wheel below to switch.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};

export const ActiveCategoryStage = React.memo(ActiveCategoryStageComponent);
