import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import {
  BRAND_IDENTITY,
  FOOD_CATEGORY_VISUALS,
  FoodCourseId,
} from '../assets/brandAssets';
import { FOOD_ADD_ONS, FOOD_CATEGORIES, FOOD_DIPS, MenuItem } from '../data/menuData';
import { createParallaxDrift } from '../animations/gsapSetup';
import { playUiTick } from '../utils/uiSound';
import { FoodDetailSelection } from './FoodDetailModal';
import { HorizontalFoodShowcase } from './HorizontalFoodShowcase';

export interface CulinaryShowcaseProps {
  onOpenFoodCategory: (categoryId: string) => void;
  onInspectDetail: (selection: FoodDetailSelection) => void;
  onScrollToElement?: (id: string) => void;
}

const KITCHEN_ORDER: FoodCourseId[] = [
  'sandwich',
  'pizza',
  'fries-nachos',
  'hummus-pita',
  'salads',
  'dips',
];

export const CulinaryShowcase: React.FC<CulinaryShowcaseProps> = ({
  onOpenFoodCategory,
  onInspectDetail,
  onScrollToElement,
}) => {
  const [selectedId, setSelectedId] = useState<FoodCourseId>('sandwich');

  const sectionRef = useRef<HTMLElement>(null);
  const headerParallaxRef = useRef<HTMLDivElement>(null);
  const navRailRef = useRef<HTMLElement>(null);
  const hasMountedRailRef = useRef(false);

  const coursesData = useMemo<Array<{ id: FoodCourseId; items: MenuItem[] }>>(() => {
    return KITCHEN_ORDER.map((id) => {
      if (id === 'dips') {
        return {
          id,
          items: FOOD_DIPS.options.map((name) => ({ name, price: FOOD_DIPS.price })),
        };
      }
      const found = FOOD_CATEGORIES.find((c) => c.id === id);
      return { id, items: found ? found.items : [] };
    });
  }, []);

  useEffect(() => {
    const driftTween = createParallaxDrift(headerParallaxRef.current, sectionRef.current, 14);
    return () => {
      driftTween?.scrollTrigger?.kill();
      driftTween?.kill();
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ratios = new Map<FoodCourseId, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute('data-course-id') as FoodCourseId | null;
          if (!id) return;
          ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let bestId: FoodCourseId | null = null;
        let bestRatio = 0;
        KITCHEN_ORDER.forEach((id) => {
          const r = ratios.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        });
        if (bestId) {
          setSelectedId(bestId);
        }
      },
      {
        rootMargin: '-28% 0px -48% 0px',
        threshold: [0.05, 0.25, 0.5, 0.75],
      }
    );

    KITCHEN_ORDER.forEach((id) => {
      const el = document.getElementById(`kitchen-course-${id}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasMountedRailRef.current) {
      hasMountedRailRef.current = true;
      return;
    }
    const rail = navRailRef.current;
    const activeBtn = rail?.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (!rail || !activeBtn) return;
    const left = activeBtn.offsetLeft - (rail.clientWidth - activeBtn.offsetWidth) / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  }, [selectedId]);

  const jumpToCourse = (id: FoodCourseId) => {
    playUiTick();
    setSelectedId(id);
    const targetId = `kitchen-course-${id}`;
    if (onScrollToElement) {
      onScrollToElement(targetId);
      return;
    }
    const el = document.getElementById(targetId);
    if (el) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="kitchen-showcase"
      className="relative z-10 overflow-x-clip border-t border-[#24160F]/10 bg-[#F1EAE0] pt-24 pb-20 sm:pt-32 sm:pb-28"
    >
      {/* Editorial Chapter Header + Sticky-feeling Jump Rail */}
      <div className="mx-auto max-w-[1360px] px-6 sm:px-10 lg:px-14">
        <div
          ref={headerParallaxRef}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8"
        >
          <div>
            <div className="font-mono-price text-[11px] uppercase tracking-[0.24em] text-[#8B4D24]">
              II · From the Kitchen
            </div>
            <h2 className="font-editorial mt-2 text-[clamp(2.6rem,5.4vw,4.5rem)] font-medium leading-[0.94] tracking-[-0.02em] text-[#24160F] text-balance">
              Food Showcase
            </h2>
            <p className="mt-3 font-mono-price text-[11px] uppercase tracking-[0.18em] text-[#24160F]/68">
              {BRAND_IDENTITY.foodTagline}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                playUiTick();
                onOpenFoodCategory('all');
              }}
              className="bb-press group inline-flex w-fit items-center gap-2 border-b border-[#24160F]/35 pb-1 font-mono-price text-[11px] uppercase tracking-[0.16em] text-[#24160F] hover:border-[#8B4D24] hover:text-[#8B4D24] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24160F]"
            >
              <span>Complete Food Ledger</span>
              <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5" />
            </button>

            <p className="font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#24160F]/55">
              Swipe horizontally inside each course · Tap any plate to inspect
            </p>
          </div>
        </div>
      </div>

      {/* Architectural Underline Course Jump Rail */}
      <div className="sticky top-16 z-30 border-y border-[#24160F]/12 bg-[#F1EAE0]/96">
        <div className="mx-auto max-w-[1360px] px-6 sm:px-10 lg:px-14">
          <nav
            ref={navRailRef}
            aria-label="Jump to food category"
            className="flex items-center gap-6 sm:gap-8 overflow-x-auto py-3.5"
          >
            {KITCHEN_ORDER.map((id, idx) => {
              const item = FOOD_CATEGORY_VISUALS[id];
              const isSelected = id === selectedId;
              return (
                <button
                  key={id}
                  type="button"
                  data-active={isSelected}
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => jumpToCourse(id)}
                  className={`bb-press relative pb-1.5 flex items-baseline gap-1.5 text-xs sm:text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24160F] ${
                    isSelected
                      ? 'text-[#24160F] font-semibold'
                      : 'text-[#24160F]/58 hover:text-[#24160F]'
                  }`}
                >
                  <span className="font-mono-price text-[10px] opacity-65 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{item.title}</span>
                  {isSelected && (
                    <motion.span
                      layoutId="kitchen-category-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#8B4D24]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Six Horizontally Scrollable Food Category Showcases */}
      <div className="mt-2 space-y-10 sm:space-y-14">
        {coursesData.map(({ id, items }, idx) => {
          const visual = FOOD_CATEGORY_VISUALS[id];
          return (
            <HorizontalFoodShowcase
              key={id}
              visual={visual}
              courseIndex={idx}
              items={items}
              onInspectItem={(itemName) =>
                onInspectDetail({
                  categoryId: id,
                  section: 'food',
                  itemName,
                })
              }
              onInspectCourse={() =>
                onInspectDetail({
                  categoryId: id,
                  section: 'food',
                })
              }
              onViewInFullMenu={() => onOpenFoodCategory(id === 'dips' ? 'all' : id)}
              footerSlot={
                id === 'dips' ? (
                  <div className="border-t border-[#24160F]/14 pt-6 flex flex-col sm:flex-row sm:items-baseline gap-4 sm:gap-10">
                    <span className="font-mono-price text-[10px] uppercase tracking-[0.22em] text-[#8B4D24] shrink-0">
                      Add On
                    </span>
                    <div className="flex flex-wrap gap-x-7 gap-y-2.5 text-sm text-[#24160F]/84">
                      {FOOD_ADD_ONS.map((addon) => (
                        <span key={addon.name} className="inline-flex items-baseline gap-2">
                          <span>{addon.name}</span>
                          <span className="font-mono-price text-xs font-medium text-[#24160F] tabular-nums">
                            ₹{addon.price}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : undefined
              }
            />
          );
        })}
      </div>
    </section>
  );
};
