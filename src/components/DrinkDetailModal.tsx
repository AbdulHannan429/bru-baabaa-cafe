import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Coffee, UtensilsCrossed, X } from 'lucide-react';
import { formatDrinkDisplayPrice } from '../data/wheelDrinkMenu';
import {
  getOptimizedImageUrl,
  getThumbPlaceholderUrl,
} from '../lib/imageOptimizer';
import type { GenericWheelCategory } from './DrinkMenuWheel';
import { OptimizedImage } from './OptimizedImage';

interface DrinkDetailModalProps {
  category: GenericWheelCategory | null;
  drinkIndex: number | null;
  onClose: () => void;
  onChangeDrink: (nextIndex: number) => void;
  itemNoun?: 'drink' | 'dish';
  placeholderIcon?: 'cup' | 'plate';
}

interface ParsedPriceEntry {
  label?: string;
  value: string;
}

function parsePriceEntries(rawPrice: string): ParsedPriceEntry[] {
  const trimmed = rawPrice.trim();
  if (!trimmed) return [];

  // Handle multi-size prices such as "190 cup · 280 pot" or "210 cup"
  if (trimmed.includes('·')) {
    return trimmed
      .split('·')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = part.match(/^([₹\d.,]+)\s+([a-zA-Z]+)$/);
        if (match) {
          const amount = match[1].startsWith('₹') ? match[1] : `₹${match[1]}`;
          const label = match[2].charAt(0).toUpperCase() + match[2].slice(1);
          return { label, value: amount };
        }
        return { value: formatDrinkDisplayPrice(part) };
      });
  }

  const singleSize = trimmed.match(/^([₹\d.,]+)\s+([a-zA-Z]+)$/);
  if (singleSize) {
    const amount = singleSize[1].startsWith('₹') ? singleSize[1] : `₹${singleSize[1]}`;
    const label = singleSize[2].charAt(0).toUpperCase() + singleSize[2].slice(1);
    return [{ label, value: amount }];
  }

  return [{ value: formatDrinkDisplayPrice(trimmed) }];
}

const PriceDisplay: React.FC<{ price: string }> = ({ price }) => {
  const entries = parsePriceEntries(price);
  if (entries.length === 0) return null;

  if (entries.length === 1 && !entries[0].label) {
    return (
      <p className="mt-1.5 sm:mt-2.5 mb-0 text-[19px] sm:text-[22px] font-bold text-[var(--bbw-caramel)] tabular-nums">
        {entries[0].value}
      </p>
    );
  }

  return (
    <div
      className="mt-2 sm:mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
      aria-label="Size-wise prices"
    >
      {entries.map((entry, idx) => (
        <div
          key={`${entry.label ?? 'price'}-${idx}`}
          className="inline-flex items-baseline gap-1.5 rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-3 sm:px-4 py-1 sm:py-1.5"
        >
          {entry.label && (
            <span className="text-[11.5px] sm:text-[12.5px] font-bold uppercase tracking-[0.06em] text-[var(--bbw-cocoa)]">
              {entry.label}
            </span>
          )}
          <span className="text-[15px] sm:text-[17px] font-bold text-[var(--bbw-caramel)] tabular-nums">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const preloadedImageUrls = new Set<string>();

function preloadImageUrl(url: string | null) {
  if (!url || preloadedImageUrls.has(url)) return;
  preloadedImageUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
}

const DrinkDetailModalComponent: React.FC<DrinkDetailModalProps> = ({
  category,
  drinkIndex,
  onClose,
  onChangeDrink,
  itemNoun = 'drink',
  placeholderIcon = 'cup',
}) => {
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const isOpen = Boolean(
    category && drinkIndex !== null && category.items[drinkIndex]
  );
  const item =
    category && drinkIndex !== null ? category.items[drinkIndex] : null;
  const totalItems = category?.items.length ?? 0;

  // Reset image failure whenever category or item changes
  useEffect(() => {
    setImageFailed(false);
  }, [category?.id, drinkIndex]);

  // Preload previous & next item popup photos (and thumb placeholders) for instant navigation
  useEffect(() => {
    if (!isOpen || !category || drinkIndex === null || totalItems <= 1) return;
    const prevIndex = (drinkIndex - 1 + totalItems) % totalItems;
    const nextIndex = (drinkIndex + 1) % totalItems;
    const neighbors = prevIndex === nextIndex ? [prevIndex] : [prevIndex, nextIndex];

    for (const idx of neighbors) {
      const neighborSrc = category.items[idx]?.image;
      if (!neighborSrc) continue;
      preloadImageUrl(getThumbPlaceholderUrl(neighborSrc));
      preloadImageUrl(getOptimizedImageUrl(neighborSrc, 'popup'));
    }
  }, [isOpen, category, drinkIndex, totalItems]);

  // Escape & Arrow keyboard navigation + lock body scroll while open
  useEffect(() => {
    if (!isOpen || !category || drinkIndex === null) return;
    const total = category.items.length;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && total > 1) {
        e.preventDefault();
        onChangeDrink((drinkIndex + 1) % total);
      } else if (e.key === 'ArrowLeft' && total > 1) {
        e.preventDefault();
        onChangeDrink((drinkIndex - 1 + total) % total);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [category, drinkIndex, isOpen, onChangeDrink, onClose]);

  const rawPhotoSrc = item?.image ?? null;
  const activePhotoSrc = getOptimizedImageUrl(rawPhotoSrc, 'popup');
  const thumbPlaceholderSrc = getThumbPlaceholderUrl(rawPhotoSrc);
  const activePhotoAlt = item?.imageAlt ?? item?.name ?? '';
  const hasPhoto = Boolean(activePhotoSrc && !imageFailed);
  const isContain = item?.imageFit === 'contain';
  const PlaceholderIcon = placeholderIcon === 'plate' ? UtensilsCrossed : Coffee;

  const modalTree = (
    <AnimatePresence>
      {isOpen && category && item && drinkIndex !== null && (
        <motion.div
          key="drink-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-[#2b1a12]/48 px-3 sm:px-6 pt-[max(1.25rem,min(7dvh,4rem),env(safe-area-inset-top,0px))] pb-4 sm:py-6 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drink-detail-title"
        >
          <motion.div
            key="drink-modal-panel"
            initial={{ opacity: 0, y: 180, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 140, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-[460px] max-h-[calc(100dvh-max(2.5rem,env(safe-area-inset-top,0px)+env(safe-area-inset-bottom,0px)+1.5rem))] sm:max-h-[calc(100dvh-2.5rem)] flex-col overflow-y-auto rounded-3xl border border-[var(--bbw-line)] bg-white px-5 sm:px-6 pt-3 sm:pt-5 pb-4 sm:pb-6 shadow-2xl"
          >
            {/* Subtle mobile grab handle */}
            <div
              aria-hidden="true"
              className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-full bg-[var(--bbw-line)] sm:hidden"
            />

            {/* Header row */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--bbw-line)] pb-2.5 sm:pb-3">
              <p className="font-playfair m-0 italic text-[16px] sm:text-[17px] text-[var(--bbw-caramel)]">
                {category.title}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${category.id}-${drinkIndex}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="flex min-h-0 flex-1 flex-col justify-center"
              >
                {hasPhoto && activePhotoSrc ? (
                  <>
                    {/* Crisp WebP/Cloudinary photo with instant cached-thumb placeholder */}
                    <div
                      className={`my-2.5 sm:my-4 mx-auto shrink-0 overflow-hidden rounded-2xl border border-[var(--bbw-line)] ${
                        isContain
                          ? 'bg-white h-[min(265px,36dvh)] w-[min(265px,36dvh)] sm:h-[min(290px,38dvh)] sm:w-[min(290px,38dvh)] max-w-full p-1.5'
                          : 'bg-[var(--bbw-soft)] w-full max-w-[min(100%,353px,calc(36dvh*4/3))] sm:max-w-[min(100%,386px,calc(38dvh*4/3))] aspect-[4/3]'
                      }`}
                    >
                      <OptimizedImage
                        src={activePhotoSrc}
                        fallbackSrc={rawPhotoSrc}
                        placeholderSrc={thumbPlaceholderSrc}
                        alt={activePhotoAlt}
                        loading="eager"
                        fetchPriority="high"
                        showSkeleton={true}
                        onError={() => setImageFailed(true)}
                        className={`block h-full w-full select-none ${
                          isContain ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    </div>

                    <div className="shrink-0 text-center">
                      <h3
                        id="drink-detail-title"
                        className="font-playfair m-0 text-[22px] sm:text-[28px] font-bold leading-[1.15] text-[var(--bbw-ink)]"
                      >
                        {item.name}
                      </h3>
                      <PriceDisplay price={item.price} />
                      <p className="mx-auto mt-2 sm:mt-3 mb-0 max-w-[36ch] text-[13.5px] sm:text-[15px] leading-[1.42] sm:leading-[1.55] text-[var(--bbw-cocoa)] line-clamp-3">
                        {item.description?.trim() || category.description}
                      </p>
                    </div>
                  </>
                ) : (
                  /* Clean cream placeholder card when this item does not have its own unique photo yet */
                  <div className="my-2.5 sm:my-4 shrink-0 rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-5 sm:px-6 py-5 sm:py-8 text-center">
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-2.5 sm:mb-4 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-caramel)]/80"
                    >
                      <PlaceholderIcon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
                    </div>
                    <p className="font-playfair m-0 italic text-[14px] sm:text-[14.5px] text-[var(--bbw-caramel)]">
                      {category.title}
                    </p>
                    <div
                      aria-hidden="true"
                      className="mx-auto my-2.5 sm:my-3.5 h-px w-10 bg-[var(--bbw-caramel)]/45"
                    />
                    <h3
                      id="drink-detail-title"
                      className="font-playfair m-0 text-[22px] sm:text-[28px] font-bold leading-[1.15] text-[var(--bbw-ink)]"
                    >
                      {item.name}
                    </h3>
                    <PriceDisplay price={item.price} />
                    <p className="mx-auto mt-2.5 sm:mt-4 mb-0 max-w-[32ch] text-[13.5px] sm:text-[14.5px] leading-[1.42] sm:leading-[1.55] text-[var(--bbw-cocoa)] line-clamp-3">
                      {item.description?.trim() || category.description}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Prev / Next item controls inside category */}
            {totalItems > 1 && (
              <div className="mt-3 sm:mt-5 flex shrink-0 items-center justify-between border-t border-[var(--bbw-line)] pt-2.5 sm:pt-4">
                <button
                  type="button"
                  onClick={() => onChangeDrink((drinkIndex - 1 + totalItems) % totalItems)}
                  aria-label={`Previous ${itemNoun} in category`}
                  className="inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] px-3.5 sm:px-4 text-[13.5px] sm:text-[14px] font-bold text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <span className="text-[12px] sm:text-[12.5px] text-[var(--bbw-cocoa)] tabular-nums">
                  {drinkIndex + 1} / {totalItems}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDrink((drinkIndex + 1) % totalItems)}
                  aria-label={`Next ${itemNoun} in category`}
                  className="inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] px-3.5 sm:px-4 text-[13.5px] sm:text-[14px] font-bold text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') {
    return modalTree;
  }

  return createPortal(modalTree, document.body);
};

export const DrinkDetailModal = React.memo(DrinkDetailModalComponent);
