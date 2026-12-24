import React, { useEffect, useState } from 'react';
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
      <p className="mt-2.5 mb-0 text-[22px] font-bold text-[var(--bbw-caramel)] tabular-nums">
        {entries[0].value}
      </p>
    );
  }

  return (
    <div
      className="mt-3 flex flex-wrap items-center justify-center gap-3"
      aria-label="Size-wise prices"
    >
      {entries.map((entry, idx) => (
        <div
          key={`${entry.label ?? 'price'}-${idx}`}
          className="inline-flex items-baseline gap-1.5 rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-4 py-1.5"
        >
          {entry.label && (
            <span className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-[var(--bbw-cocoa)]">
              {entry.label}
            </span>
          )}
          <span className="text-[17px] font-bold text-[var(--bbw-caramel)] tabular-nums">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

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

  return (
    <AnimatePresence>
      {isOpen && category && item && drinkIndex !== null && (
        <motion.div
          key="drink-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2b1a12]/48 p-0 sm:p-6 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drink-detail-title"
        >
          <motion.div
            key="drink-modal-panel"
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.9 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--bbw-line)] bg-white px-6 pt-5 pb-6 shadow-2xl"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom, 0px))' }}
          >
            {/* Subtle mobile grab handle */}
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--bbw-line)] sm:hidden"
            />

            {/* Header row */}
            <div className="flex items-center justify-between gap-4 border-b border-[var(--bbw-line)] pb-3">
              <p className="font-playfair m-0 italic text-[17px] text-[var(--bbw-caramel)]">
                {category.title}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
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
              >
                {hasPhoto && activePhotoSrc ? (
                  <>
                    {/* Crisp WebP/Cloudinary photo with instant cached-thumb placeholder */}
                    <div
                      className={`my-5 overflow-hidden rounded-2xl border border-[var(--bbw-line)] ${
                        isContain
                          ? 'bg-white aspect-square max-h-[300px] mx-auto p-1.5'
                          : 'bg-[var(--bbw-soft)] aspect-[4/3]'
                      }`}
                    >
                      <OptimizedImage
                        src={activePhotoSrc}
                        fallbackSrc={rawPhotoSrc}
                        placeholderSrc={thumbPlaceholderSrc}
                        alt={activePhotoAlt}
                        loading="eager"
                        fetchPriority="high"
                        onError={() => setImageFailed(true)}
                        className={`block h-full w-full select-none ${
                          isContain ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    </div>

                    <div className="text-center">
                      <h3
                        id="drink-detail-title"
                        className="font-playfair m-0 text-[28px] sm:text-[30px] font-bold leading-[1.15] text-[var(--bbw-ink)]"
                      >
                        {item.name}
                      </h3>
                      <PriceDisplay price={item.price} />
                      <p className="mx-auto mt-3.5 mb-0 max-w-[36ch] text-[15px] leading-[1.55] text-[var(--bbw-cocoa)]">
                        {item.description?.trim() || category.description}
                      </p>
                    </div>
                  </>
                ) : (
                  /* Clean cream placeholder card when this item does not have its own unique photo yet */
                  <div className="my-5 rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-6 py-9 text-center">
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-caramel)]/80"
                    >
                      <PlaceholderIcon className="h-6 w-6" strokeWidth={1.6} />
                    </div>
                    <p className="font-playfair m-0 italic text-[14.5px] text-[var(--bbw-caramel)]">
                      {category.title}
                    </p>
                    <div
                      aria-hidden="true"
                      className="mx-auto my-3.5 h-px w-10 bg-[var(--bbw-caramel)]/45"
                    />
                    <h3
                      id="drink-detail-title"
                      className="font-playfair m-0 text-[28px] sm:text-[30px] font-bold leading-[1.15] text-[var(--bbw-ink)]"
                    >
                      {item.name}
                    </h3>
                    <PriceDisplay price={item.price} />
                    <p className="mx-auto mt-4 mb-0 max-w-[32ch] text-[14.5px] leading-[1.55] text-[var(--bbw-cocoa)]">
                      {item.description?.trim() || category.description}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Prev / Next item controls inside category */}
            {totalItems > 1 && (
              <div className="mt-6 flex items-center justify-between border-t border-[var(--bbw-line)] pt-4">
                <button
                  type="button"
                  onClick={() => onChangeDrink((drinkIndex - 1 + totalItems) % totalItems)}
                  aria-label={`Previous ${itemNoun} in category`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] px-4 text-[14px] font-bold text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <span className="text-[12.5px] text-[var(--bbw-cocoa)] tabular-nums">
                  {drinkIndex + 1} / {totalItems}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDrink((drinkIndex + 1) % totalItems)}
                  aria-label={`Next ${itemNoun} in category`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] px-4 text-[14px] font-bold text-[var(--bbw-ink)] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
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
};

export const DrinkDetailModal = React.memo(DrinkDetailModalComponent);
