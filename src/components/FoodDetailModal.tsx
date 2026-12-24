import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  ALL_CATEGORY_VISUALS,
  AnyCategoryVisualId,
  BRAND_IDENTITY,
  DrinkCourseId,
  FoodCourseId,
} from '../assets/brandAssets';
import {
  DRINK_ADD_ONS,
  DRINK_CATEGORIES,
  FOOD_ADD_ONS,
  FOOD_CATEGORIES,
  FOOD_DIPS,
  MenuItem,
} from '../data/menuData';
import { useTilt3D } from '../utils/useTilt3D';
import { useHorizontalSwipe } from '../utils/touchGestures';
import { playUiSelect, playUiTick } from '../utils/uiSound';
import { getMenuItemImage } from '../assets/menuItemImages';
import { ItemPlateVisual } from './ItemPlateVisual';

export interface FoodDetailSelection {
  categoryId: AnyCategoryVisualId;
  section?: 'food' | 'drink';
  itemName?: string;
}

export interface FoodDetailModalProps {
  selection: FoodDetailSelection | null;
  onClose: () => void;
  onSelectCourse: (selection: FoodDetailSelection) => void;
}

const FOOD_COURSE_ORDER: FoodCourseId[] = [
  'sandwich',
  'pizza',
  'fries-nachos',
  'hummus-pita',
  'salads',
  'dips',
];

const DRINK_COURSE_ORDER: DrinkCourseId[] = [
  'dark-knight',
  'manual-brew',
  'matcha',
  'sweet-cafe-matcha',
  'frappe',
  'signature-mocktails',
  'shakes',
  'cold-brew-tonic',
  'mojito',
  'iced-teas',
  'coolers',
  'hot-teas',
  'fresh-juice-kombucha',
];

function formatPriceLabel(item: MenuItem): string {
  if (item.price !== undefined && item.potPrice !== undefined) {
    return `₹${item.price} / ₹${item.potPrice}`;
  }
  if (item.price !== undefined) {
    return `₹${item.price}`;
  }
  return item.note ?? 'By Cup / Pot';
}

export const FoodDetailModal: React.FC<FoodDetailModalProps> = ({
  selection,
  onClose,
  onSelectCourse,
}) => {
  const [courseDir, setCourseDir] = useState<1 | -1>(1);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const { containerRef, sheenRef, shadowRef, bindTilt } = useTilt3D<HTMLDivElement>({
    maxRotateX: 2.8,
    maxRotateY: 3.4,
    liftPx: 2,
    perspectivePx: 1350,
    damping: 0.16,
    shadowShiftPx: 10,
  });

  const activeCategoryId: AnyCategoryVisualId = selection?.categoryId ?? 'sandwich';
  const visual = ALL_CATEGORY_VISUALS[activeCategoryId];
  const isDrink = visual.section === 'drink';
  const courseOrder: AnyCategoryVisualId[] = isDrink ? DRINK_COURSE_ORDER : FOOD_COURSE_ORDER;

  const items: MenuItem[] = useMemo(() => {
    if (activeCategoryId === 'dips') {
      return FOOD_DIPS.options.map((name) => ({ name, price: FOOD_DIPS.price }));
    }
    const source = isDrink ? DRINK_CATEGORIES : FOOD_CATEGORIES;
    const found = source.find((cat) => cat.id === activeCategoryId);
    return found ? found.items : [];
  }, [activeCategoryId, isDrink]);

  const activeItem = useMemo(() => {
    if (selection?.itemName) {
      const matched = items.find((i) => i.name === selection.itemName);
      if (matched) return matched;
    }
    return items[0] ?? { name: visual.title, price: undefined };
  }, [items, selection?.itemName, visual.title]);

  const activeImageEntry = useMemo(
    () => getMenuItemImage(visual.section, activeCategoryId, activeItem.name),
    [visual.section, activeCategoryId, activeItem.name]
  );

  const currentIdx = Math.max(0, courseOrder.indexOf(activeCategoryId));
  const activeItemIdx = Math.max(0, items.findIndex((i) => i.name === activeItem.name));

  const goCourse = useCallback(
    (nextIdx: number, dir: 1 | -1) => {
      playUiTick();
      const wrapped = (nextIdx + courseOrder.length) % courseOrder.length;
      setCourseDir(dir);
      const nextId = courseOrder[wrapped];
      onSelectCourse({ categoryId: nextId, section: isDrink ? 'drink' : 'food' });
    },
    [courseOrder, isDrink, onSelectCourse]
  );

  const handlePrevCourse = useCallback(() => goCourse(currentIdx - 1, -1), [currentIdx, goCourse]);
  const handleNextCourse = useCallback(() => goCourse(currentIdx + 1, 1), [currentIdx, goCourse]);

  const { dragOffsetPx, bindSwipe } = useHorizontalSwipe({
    thresholdPx: 54,
    onSwipeLeft: handleNextCourse,
    onSwipeRight: handlePrevCourse,
  });

  useEffect(() => {
    if (selection) {
      prevFocusedRef.current = document.activeElement as HTMLElement | null;
      requestAnimationFrame(() => closeBtnRef.current?.focus());
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      prevFocusedRef.current?.focus?.();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selection !== null]);

  useEffect(() => {
    const rail = railRef.current;
    if (!selection || !rail) return;
    const activeBtn = rail.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (!activeBtn) return;
    const left = activeBtn.offsetLeft - (rail.clientWidth - activeBtn.offsetWidth) / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  }, [activeCategoryId, selection]);

  useEffect(() => {
    if (!selection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        handleNextCourse();
      } else if (e.key === 'ArrowLeft') {
        handlePrevCourse();
      } else if (e.key === 'ArrowDown' && items.length > 0) {
        e.preventDefault();
        const nextItem = items[(activeItemIdx + 1) % items.length];
        onSelectCourse({ categoryId: activeCategoryId, section: visual.section, itemName: nextItem.name });
      } else if (e.key === 'ArrowUp' && items.length > 0) {
        e.preventDefault();
        const prevItem = items[(activeItemIdx - 1 + items.length) % items.length];
        onSelectCourse({ categoryId: activeCategoryId, section: visual.section, itemName: prevItem.name });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, activeCategoryId, activeItemIdx, items, visual.section, onClose, onSelectCourse, handleNextCourse, handlePrevCourse]);

  return (
    <AnimatePresence>
      {selection && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="food-detail-title"
          className="fixed inset-0 z-[85] flex items-center justify-center p-2.5 sm:p-6 md:p-8"
        >
          {/* Quiet Espresso Veil */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#120B07]/82 backdrop-blur-sm"
          />

          {/* Architectural Editorial Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[92svh] w-full max-w-[1160px] overflow-y-auto overflow-x-hidden rounded-[3px] border border-[#24160F]/15 bg-[#FBF7F0] shadow-[0_32px_90px_rgba(18,11,7,0.48)]"
          >
            {/* Top Underline Course Switcher */}
            <div className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#24160F]/12 bg-[#FBF7F0]/96 px-5 py-3.5 sm:px-8">
              <div
                ref={railRef}
                role="tablist"
                aria-label={isDrink ? 'Drink categories' : 'Food categories'}
                className="flex items-center gap-6 overflow-x-auto"
              >
                {courseOrder.map((id) => {
                  const course = ALL_CATEGORY_VISUALS[id];
                  const active = id === activeCategoryId;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-active={active}
                      onClick={() => {
                        if (!active) playUiTick();
                        const targetIdx = courseOrder.indexOf(id);
                        setCourseDir(targetIdx >= currentIdx ? 1 : -1);
                        onSelectCourse({ categoryId: id, section: visual.section });
                      }}
                      className={`bb-press relative pb-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'text-[#24160F] font-semibold' : 'text-[#24160F]/58 hover:text-[#24160F]'
                      }`}
                    >
                      <span>{course.title}</span>
                      {active && (
                        <motion.span
                          layoutId="modal-course-underline"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#8B4D24]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => {
                  playUiTick();
                  onClose();
                }}
                aria-label="Close detail view"
                className="bb-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 2-Column Editorial Detail Spread */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-6 sm:p-8 lg:p-10 items-start">
              {/* Left: Matted 3D Tilting Plate */}
              <div
                {...bindSwipe}
                className="lg:col-span-6 flex flex-col justify-between gap-4 touch-pan-y select-none"
              >
                <div
                  ref={containerRef}
                  {...bindTilt}
                  style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
                  className="relative"
                >
                  <div
                    ref={shadowRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 bg-[#1A0E08] blur-2xl opacity-[0.1]"
                    style={{ transform: 'translate3d(0, 6px, -24px) scale(0.97)' }}
                  />

                  <div
                    className="relative rounded-[3px] border border-[#24160F]/12 bg-[#FFFDF9] p-3"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `translateX(${Math.max(-40, Math.min(40, dragOffsetPx * 0.4))}px)`,
                    }}
                  >
                    <div className="relative overflow-hidden rounded-[2px]">
                      <div
                        ref={sheenRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20 opacity-0"
                      />

                      <AnimatePresence mode="wait" custom={courseDir}>
                        <motion.div
                          key={`${visual.id}:${activeItem.name}`}
                          custom={courseDir}
                          initial={{ opacity: 0.25, x: courseDir * 16, scale: 1.03 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: courseDir * -16, scale: 0.99 }}
                          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <ItemPlateVisual
                            visual={visual}
                            entry={activeImageEntry}
                            aspectClass="aspect-[4/3]"
                            loading="eager"
                            hoverZoom={false}
                            showCaptionInsideSpecimen
                          />
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    <div
                      className="mt-3 flex items-baseline justify-between gap-4 px-0.5"
                      style={{ transform: 'translateZ(20px)' }}
                    >
                      <span className="font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/65 truncate">
                        {visual.title} · {activeItem.name}
                      </span>
                      <span className="font-mono-price text-xs font-medium text-[#24160F] tabular-nums shrink-0">
                        {formatPriceLabel(activeItem)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Course Stepper */}
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#24160F]/10">
                  <div className="font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/62 tabular-nums">
                    {String(currentIdx + 1).padStart(2, '0')} / {String(courseOrder.length).padStart(2, '0')}
                    <span className="mx-2 text-[#24160F]/30">·</span>
                    <span className="hidden sm:inline">Swipe or arrow keys</span>
                    <span className="sm:hidden">Swipe courses</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevCourse}
                      aria-label={`Previous ${isDrink ? 'drink' : 'food'} course`}
                      className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextCourse}
                      aria-label={`Next ${isDrink ? 'drink' : 'food'} course`}
                      className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Open Editorial Item Specification */}
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${visual.id}-${activeItem.name}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="border-b border-[#24160F]/18 pb-5"
                    >
                      <div className="font-mono-price text-[11px] uppercase tracking-[0.2em] text-[#8B4D24]">
                        {isDrink ? 'Drink Menu' : 'Food Menu'} · {visual.title}
                      </div>

                      <h2
                        id="food-detail-title"
                        className="font-editorial mt-2 text-4xl sm:text-[2.75rem] font-medium leading-[1.02] tracking-[-0.015em] text-[#24160F] text-balance"
                      >
                        {activeItem.name}
                      </h2>

                      <div className="mt-4 flex flex-wrap items-baseline gap-3">
                        <span className="font-mono-price text-2xl sm:text-[1.75rem] font-medium text-[#24160F] tabular-nums">
                          {formatPriceLabel(activeItem)}
                        </span>
                        {activeItem.price !== undefined && activeItem.potPrice !== undefined && (
                          <span className="font-mono-price text-[11px] uppercase tracking-[0.14em] text-[#24160F]/62">
                            By Cup / By Pot
                          </span>
                        )}
                        {activeItem.note && activeItem.price !== undefined && (
                          <span className="text-xs text-[#24160F]/62">({activeItem.note})</span>
                        )}
                      </div>

                      <p className="mt-2.5 text-xs text-[#24160F]/62">{BRAND_IDENTITY.priceNote}</p>
                    </motion.div>
                  </AnimatePresence>

                  {/* Hairline Item List */}
                  <div className="mt-6">
                    <div className="font-mono-price text-[10px] uppercase tracking-[0.2em] text-[#24160F]/62 mb-2">
                      All {isDrink ? 'Pours' : 'Plates'} in {visual.title}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-[#24160F]/[0.08] max-h-[250px] overflow-y-auto pr-1">
                      {items.map((item) => {
                        const isItemSelected = item.name === activeItem.name;
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => {
                              playUiSelect();
                              onSelectCourse({
                                categoryId: activeCategoryId,
                                section: visual.section,
                                itemName: item.name,
                              });
                            }}
                            className={`bb-press flex min-h-[42px] items-baseline justify-between gap-2 px-2 py-2.5 text-left text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#24160F] ${
                              isItemSelected
                                ? 'bg-[#24160F] text-[#FBF7F0]'
                                : 'text-[#24160F] hover:bg-[#F1EAE0]/75'
                            }`}
                          >
                            <span className="font-medium truncate">{item.name}</span>
                            <span
                              className={`font-mono-price font-medium shrink-0 tabular-nums ${
                                isItemSelected ? 'text-[#DFC6A6]' : 'text-[#8B4D24]'
                              }`}
                            >
                              {formatPriceLabel(item)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Authentic Menu Companions */}
                <div className="mt-7 pt-5 border-t border-[#24160F]/14 space-y-3.5">
                  {isDrink ? (
                    <div>
                      <div className="font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#8B4D24]">
                        Add On
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#24160F]/78">
                        {DRINK_ADD_ONS.map((a) => `${a.name} ₹${a.price}`).join('  ·  ')}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center justify-between font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#8B4D24]">
                          <span>Choose Your Dip</span>
                          <span className="tabular-nums font-medium text-[#24160F]">₹{FOOD_DIPS.price}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#24160F]/78">
                          {FOOD_DIPS.options.join('  ·  ')}
                        </p>
                      </div>

                      <div>
                        <div className="font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#8B4D24]">
                          Add On
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#24160F]/78">
                          {FOOD_ADD_ONS.map((a) => `${a.name} ₹${a.price}`).join('  ·  ')}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
