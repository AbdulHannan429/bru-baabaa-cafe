import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import {
  ALL_CATEGORY_VISUALS,
  AnyCategoryVisualId,
  BRAND_IDENTITY,
  PRINT_MENU_ASSETS,
} from '../assets/brandAssets';
import { getMenuItemImage } from '../assets/menuItemImages';
import { createScrollReveal } from '../animations/gsapSetup';
import {
  DRINK_ADD_ONS,
  DRINK_CATEGORIES,
  FOOD_ADD_ONS,
  FOOD_CATEGORIES,
  FOOD_DIPS,
  MenuCategory,
  MenuItem,
} from '../data/menuData';
import { useTilt3D } from '../utils/useTilt3D';
import { playUiOpen, playUiTick } from '../utils/uiSound';
import { FoodDetailSelection } from './FoodDetailModal';

export interface DigitalMenuBrowserProps {
  activeTab: 'drink' | 'food';
  onTabChange: (tab: 'drink' | 'food') => void;
  selectedCategoryId: string;
  onSelectedCategoryChange: (id: string) => void;
  onInspectFood: (selection: FoodDetailSelection) => void;
  onLightboxChange?: (open: boolean) => void;
}

interface FeaturedPhotoItem {
  categoryId: AnyCategoryVisualId;
  categoryTitle: string;
  section: 'drink' | 'food';
  item: MenuItem;
  src: string;
  alt: string;
}

function formatPrice(item: MenuItem): string {
  if (item.price !== undefined && item.potPrice !== undefined) {
    return `₹${item.price} / ₹${item.potPrice}`;
  }
  if (item.price !== undefined) {
    return `₹${item.price}`;
  }
  return item.note ?? 'By Cup / Pot';
}

const FeaturedPhotoCard: React.FC<{
  entry: FeaturedPhotoItem;
  onClick: () => void;
}> = ({ entry, onClick }) => {
  const { containerRef, sheenRef, bindTilt } = useTilt3D<HTMLButtonElement>({
    maxRotateX: 2.8,
    maxRotateY: 3.4,
    liftPx: 3,
    perspectivePx: 1250,
    damping: 0.16,
    shadowShiftPx: 8,
  });
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={() => {
        playUiOpen();
        onClick();
      }}
      {...bindTilt}
      style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      className="bb-press group snap-start shrink-0 w-[76vw] sm:w-[272px] lg:w-[292px] flex flex-col rounded-[3px] border border-[#24160F]/12 bg-[#FFFDF9] text-left transition-[border-color] duration-200 hover:border-[#24160F]/35 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[2px] bg-[#EAE0D2]">
        {!loaded && (
          <div aria-hidden="true" className="bb-image-shimmer absolute inset-0 bg-[#EAE0D2]" />
        )}
        <img
          src={entry.src}
          alt={entry.alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`h-full w-full object-cover object-center transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.045] ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 px-4 py-3.5">
        <div>
          <div className="text-[11px] font-medium text-[#8B4D24] truncate">
            {entry.categoryTitle}
          </div>
          <div className="font-editorial text-[1.32rem] font-medium leading-tight text-[#24160F] mt-0.5 line-clamp-1 group-hover:text-[#8B4D24] transition-colors">
            {entry.item.name}
          </div>
        </div>
        <div className="flex items-center justify-between pt-1.5 border-t border-[#24160F]/10">
          <span className="font-mono-price text-sm font-medium text-[#24160F] tabular-nums">
            {formatPrice(entry.item)}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#24160F]/45 group-hover:text-[#8B4D24] transition-colors" />
        </div>
      </div>
    </button>
  );
};

const FeaturedPhotoShelf: React.FC<{
  title: string;
  items: FeaturedPhotoItem[];
  onInspect: (entry: FeaturedPhotoItem) => void;
}> = ({ title, items, onInspect }) => {
  const railRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncArrows = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanLeft(rail.scrollLeft > 8);
    setCanRight(rail.scrollLeft < rail.scrollWidth - rail.clientWidth - 8);
  }, []);

  useEffect(() => {
    syncArrows();
    const rail = railRef.current;
    if (!rail) return;
    rail.addEventListener('scroll', syncArrows, { passive: true });
    window.addEventListener('resize', syncArrows);
    return () => {
      rail.removeEventListener('scroll', syncArrows);
      window.removeEventListener('resize', syncArrows);
    };
  }, [syncArrows, items.length]);

  const scrollStep = (dir: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    playUiTick();
    rail.scrollBy({
      left: dir * Math.max(280, Math.round(rail.clientWidth * 0.72)),
      behavior: 'smooth',
    });
  };

  if (items.length === 0) return null;

  return (
    <div className="mb-14 sm:mb-16">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h3 className="font-editorial text-2xl sm:text-[1.9rem] font-medium text-[#24160F]">
            {title}
          </h3>
          <p className="text-xs text-[#24160F]/58 mt-0.5">
            Swipe to preview photographed favorites · Tap any photo to inspect
          </p>
        </div>

        {(canLeft || canRight) && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollStep(-1)}
              disabled={!canLeft}
              aria-label="Scroll featured photos left"
              className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#24160F] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollStep(1)}
              disabled={!canRight}
              aria-label="Scroll featured photos right"
              className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#24160F] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={railRef}
        className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 snap-x snap-mandatory -mx-5 px-5 sm:mx-0 sm:px-0"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {items.map((entry) => (
          <FeaturedPhotoCard
            key={`${entry.section}:${entry.categoryId}:${entry.item.name}`}
            entry={entry}
            onClick={() => onInspect(entry)}
          />
        ))}
      </div>
    </div>
  );
};

const MenuSectionList: React.FC<{
  category: MenuCategory;
  onInspectItem: (selection: FoodDetailSelection) => void;
}> = ({ category, onInspectItem }) => {
  const visual = ALL_CATEGORY_VISUALS[category.id as AnyCategoryVisualId];

  return (
    <section
      aria-labelledby={`menu-cat-${category.id}`}
      className="break-inside-avoid pt-2"
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-[#24160F]/22 pb-2.5 mb-1">
        <h3
          id={`menu-cat-${category.id}`}
          className="font-editorial text-[1.85rem] sm:text-[2rem] font-medium leading-tight tracking-[-0.01em] text-[#24160F]"
        >
          {category.title}
        </h3>
        <span className="text-xs text-[#24160F]/56 whitespace-nowrap shrink-0">
          {category.subtitle ?? `${category.items.length} items`}
        </span>
      </div>

      <ul className="divide-y divide-[#24160F]/10">
        {category.items.map((item) => {
          const imgEntry = getMenuItemImage(category.section, (visual?.id ?? category.id) as AnyCategoryVisualId, item.name);
          const hasPhoto = Boolean(imgEntry.src);

          return (
            <li key={item.name}>
              <button
                type="button"
                onClick={() => {
                  playUiOpen();
                  onInspectItem({
                    categoryId: (visual?.id ?? category.id) as AnyCategoryVisualId,
                    section: category.section,
                    itemName: item.name,
                  });
                }}
                className="bb-press group flex min-h-[52px] w-[calc(100%+16px)] items-center justify-between gap-4 py-2.5 px-2 -mx-2 rounded-[2px] text-left transition-colors hover:bg-[#EFE6D8]/65 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#24160F]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {hasPhoto && (
                    <img
                      src={imgEntry.src!}
                      alt={imgEntry.alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 shrink-0 rounded-[2px] object-cover bg-[#EAE0D2]"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[#24160F] group-hover:text-[#8B4D24] transition-colors truncate">
                      {item.name}
                    </div>
                    {item.note && (
                      <div className="text-xs text-[#24160F]/56">{item.note}</div>
                    )}
                  </div>
                </div>

                <div className="font-mono-price text-[14px] font-medium text-[#24160F] whitespace-nowrap shrink-0 tabular-nums">
                  {formatPrice(item)}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const PrintBoardCard: React.FC<{
  src: string;
  alt: string;
  label: string;
  onClick: () => void;
}> = ({ src, alt, label, onClick }) => {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        playUiOpen();
        onClick();
      }}
      className="bb-press print-board-card group w-full text-left rounded-[3px] border border-[#24160F]/14 bg-[#FBF7F0] p-3.5 sm:p-4 transition-[border-color] duration-200 hover:border-[#24160F]/38 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
    >
      <div className="overflow-hidden rounded-[2px] bg-[#EFE6D8]">
        {failed ? (
          <div className="flex aspect-[16/11] w-full flex-col items-center justify-center p-6 text-center text-[#24160F]/72">
            <span className="font-editorial text-2xl font-medium">{label}</span>
            <span className="mt-1 text-xs">Preview unavailable.</span>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="aspect-[16/11] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        )}
      </div>
      <div className="mt-3.5 flex items-center justify-between gap-3 pt-2.5 border-t border-[#24160F]/10">
        <span className="font-editorial text-xl font-medium text-[#24160F]">{label}</span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8B4D24]">
          <span>View full size</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </button>
  );
};

export const DigitalMenuBrowser: React.FC<DigitalMenuBrowserProps> = ({
  activeTab,
  onTabChange,
  selectedCategoryId,
  onSelectedCategoryChange,
  onInspectFood,
  onLightboxChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [lightboxImgFailed, setLightboxImgFailed] = useState(false);
  const printBoardsRef = useRef<HTMLElement | null>(null);
  const categoryRailRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRailRef = useRef(false);

  useEffect(() => {
    const tween = createScrollReveal('.print-board-card', printBoardsRef.current);
    return () => {
      tween?.scrollTrigger?.kill();
      tween?.kill();
    };
  }, []);

  useEffect(() => {
    setLightboxImgFailed(false);
  }, [lightboxImage?.src]);

  useEffect(() => {
    const isOpen = Boolean(lightboxImage);
    onLightboxChange?.(isOpen);
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiTick();
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxImage, onLightboxChange]);

  useEffect(() => {
    if (!hasMountedRailRef.current) {
      hasMountedRailRef.current = true;
      return;
    }
    const rail = categoryRailRef.current;
    const activeBtn = rail?.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (!rail || !activeBtn) return;
    const left = activeBtn.offsetLeft - (rail.clientWidth - activeBtn.offsetWidth) / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  }, [selectedCategoryId, activeTab]);

  // Include Dips cleanly as a food category tab so nothing is hidden!
  const foodCategoriesWithDips = useMemo<MenuCategory[]>(() => {
    return [
      ...FOOD_CATEGORIES,
      {
        id: 'dips',
        title: 'Choose Your Dip',
        section: 'food',
        subtitle: `₹${FOOD_DIPS.price} each`,
        items: FOOD_DIPS.options.map((name) => ({ name, price: FOOD_DIPS.price })),
      },
    ];
  }, []);

  const categories = activeTab === 'drink' ? DRINK_CATEGORIES : foodCategoriesWithDips;

  // Photographed-only horizontal shelf (zero duplicate photos, zero blank placeholder boxes)
  const featuredPhotos = useMemo<FeaturedPhotoItem[]>(() => {
    const list: FeaturedPhotoItem[] = [];
    for (const cat of categories) {
      if (selectedCategoryId !== 'all' && cat.id !== selectedCategoryId) continue;
      for (const item of cat.items) {
        const entry = getMenuItemImage(cat.section, cat.id as AnyCategoryVisualId, item.name);
        if (!entry.src) continue;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          if (
            !item.name.toLowerCase().includes(q) &&
            !cat.title.toLowerCase().includes(q)
          ) {
            continue;
          }
        }
        list.push({
          categoryId: cat.id as AnyCategoryVisualId,
          categoryTitle: cat.title,
          section: cat.section,
          item,
          src: entry.src,
          alt: entry.alt,
        });
      }
    }
    return list;
  }, [categories, selectedCategoryId, searchQuery]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId)
      .map((cat) => {
        if (!q) return cat;
        if (cat.title.toLowerCase().includes(q)) return cat;
        return {
          ...cat,
          items: cat.items.filter((item) => item.name.toLowerCase().includes(q)),
        };
      })
      .filter((cat) => cat.items.length > 0);
  }, [categories, searchQuery, selectedCategoryId]);

  const handleTabSwitch = (tab: 'drink' | 'food') => {
    if (tab !== activeTab) playUiTick();
    onTabChange(tab);
    onSelectedCategoryChange('all');
    setSearchQuery('');
  };

  return (
    <div className="relative z-10 text-[#24160F]">
      {/* Single, Crystal-Clear Menu Section */}
      <section
        id="menu-browser"
        className="bg-[#FBF7F0] px-5 pt-16 pb-20 sm:px-10 lg:px-12 sm:pt-24 sm:pb-28"
      >
        <div id="drink-menu" className="scroll-mt-20" />
        <div id="food-menu" className="scroll-mt-20" />

        <div className="mx-auto max-w-[1320px]">
          {/* Clear Heading + One Unmistakable Drinks / Food Switcher + Search */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-[#24160F]/14">
            <div>
              <h2 className="font-editorial text-[clamp(2.5rem,5vw,4rem)] font-medium leading-[0.96] tracking-[-0.02em] text-[#24160F]">
                Our Menu
              </h2>
              <p className="mt-2 text-sm text-[#24160F]/66">
                {BRAND_IDENTITY.priceNote} Tap any item to view details.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              {/* Clear Segmented Drinks / Food Switcher */}
              <div
                role="tablist"
                aria-label="Choose Drinks or Food menu"
                className="inline-flex rounded-[3px] border border-[#24160F]/18 bg-[#F2EAE0] p-1 shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'drink'}
                  onClick={() => handleTabSwitch('drink')}
                  className={`bb-press flex-1 sm:flex-none h-10 px-6 rounded-[2px] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'drink'
                      ? 'bg-[#24160F] text-[#FBF7F0]'
                      : 'text-[#24160F]/72 hover:text-[#24160F]'
                  }`}
                >
                  Drinks
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'food'}
                  onClick={() => handleTabSwitch('food')}
                  className={`bb-press flex-1 sm:flex-none h-10 px-6 rounded-[2px] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'food'
                      ? 'bg-[#24160F] text-[#FBF7F0]'
                      : 'text-[#24160F]/72 hover:text-[#24160F]'
                  }`}
                >
                  Food
                </button>
              </div>

              {/* Simple Search */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#24160F]/45" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={`Search ${activeTab === 'drink' ? 'drinks' : 'food'}`}
                  placeholder={`Search ${activeTab === 'drink' ? 'drinks' : 'food'}...`}
                  className="h-12 w-full sm:w-56 rounded-[3px] border border-[#24160F]/18 bg-[#FFFDF9] pl-9 pr-9 text-sm text-[#24160F] placeholder:text-[#24160F]/48 focus:border-[#24160F] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      setSearchQuery('');
                    }}
                    aria-label="Clear search"
                    className="bb-press absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#24160F]/55 hover:text-[#24160F] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Category Filter Bar */}
          <div className="sticky top-16 z-30 -mx-5 px-5 sm:-mx-10 sm:px-10 lg:-mx-12 lg:px-12 bg-[#FBF7F0]/96 border-b border-[#24160F]/10 mb-10">
            <div
              ref={categoryRailRef}
              role="tablist"
              aria-label={`Filter ${activeTab} categories`}
              className="flex items-center gap-5 sm:gap-6 overflow-x-auto py-3.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoryId === 'all'}
                data-active={selectedCategoryId === 'all'}
                onClick={() => {
                  if (selectedCategoryId !== 'all') playUiTick();
                  onSelectedCategoryChange('all');
                }}
                className={`bb-press relative pb-1 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategoryId === 'all'
                    ? 'text-[#24160F] font-semibold'
                    : 'text-[#24160F]/58 hover:text-[#24160F]'
                }`}
              >
                <span>All</span>
                {selectedCategoryId === 'all' && (
                  <motion.span
                    layoutId="menu-category-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#8B4D24]"
                  />
                )}
              </button>

              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-active={isSelected}
                    onClick={() => {
                      if (!isSelected) playUiTick();
                      onSelectedCategoryChange(cat.id);
                    }}
                    className={`bb-press relative pb-1 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'text-[#24160F] font-semibold'
                        : 'text-[#24160F]/60 hover:text-[#24160F]'
                    }`}
                  >
                    <span>{cat.title}</span>
                    {isSelected && (
                      <motion.span
                        layoutId="menu-category-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#8B4D24]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${selectedCategoryId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Clean Horizontal Photo Shelf (ONLY real, unique photographs — zero empty boxes!) */}
              <FeaturedPhotoShelf
                title={activeTab === 'drink' ? 'Featured Drinks' : 'Featured Dishes'}
                items={featuredPhotos}
                onInspect={(entry) =>
                  onInspectFood({
                    categoryId: entry.categoryId,
                    section: entry.section,
                    itemName: entry.item.name,
                  })
                }
              />

              {/* Scannable Bistro Menu List */}
              {filteredCategories.length === 0 ? (
                <div className="border-y border-[#24160F]/14 py-16 text-center">
                  <p className="font-editorial text-2xl text-[#24160F]/80">
                    No items found for “{searchQuery}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      setSearchQuery('');
                      onSelectedCategoryChange('all');
                    }}
                    className="bb-press mt-5 inline-flex h-10 items-center rounded-[2px] border border-[#24160F] px-6 text-xs font-medium text-[#24160F] hover:bg-[#24160F] hover:text-[#FBF7F0] cursor-pointer"
                  >
                    Show all {activeTab === 'drink' ? 'drinks' : 'food'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-12 items-start">
                  {filteredCategories.map((category) => (
                    <MenuSectionList
                      key={category.id}
                      category={category}
                      onInspectItem={onInspectFood}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Simple Add-Ons Strip */}
          <div className="mt-16 border-t border-[#24160F]/18 pt-8">
            <h3 className="font-editorial text-2xl font-medium text-[#24160F] mb-5">
              {activeTab === 'drink' ? 'Drink Add-Ons' : 'Food Add-Ons'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-3">
              {(activeTab === 'drink' ? DRINK_ADD_ONS : FOOD_ADD_ONS).map((addon) => (
                <div
                  key={addon.name}
                  className="flex items-baseline justify-between gap-4 border-b border-[#24160F]/10 pb-2.5 text-[15px]"
                >
                  <span className="text-[#24160F]">{addon.name}</span>
                  <span className="font-mono-price text-sm font-medium text-[#24160F] tabular-nums">
                    ₹{addon.price}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Print Menu Boards */}
      <section
        ref={printBoardsRef}
        id="print-menus"
        className="border-t border-[#24160F]/12 bg-[#EFE6D8] px-5 py-20 sm:px-10 lg:px-12 sm:py-24"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
            <div>
              <h2 className="font-editorial text-3xl sm:text-5xl font-medium tracking-[-0.015em]">
                Print Menus
              </h2>
              <p className="mt-1.5 text-sm text-[#24160F]/66">
                Tap either café menu board to view full size.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <PrintBoardCard
              src={PRINT_MENU_ASSETS.drinkMenuBoard.src}
              alt={PRINT_MENU_ASSETS.drinkMenuBoard.alt}
              label="Drink Menu Board"
              onClick={() =>
                setLightboxImage({
                  src: PRINT_MENU_ASSETS.drinkMenuBoard.src,
                  title: PRINT_MENU_ASSETS.drinkMenuBoard.title,
                })
              }
            />
            <PrintBoardCard
              src={PRINT_MENU_ASSETS.foodMenuBoard.src}
              alt={PRINT_MENU_ASSETS.foodMenuBoard.alt}
              label="Food Menu Board"
              onClick={() =>
                setLightboxImage({
                  src: PRINT_MENU_ASSETS.foodMenuBoard.src,
                  title: PRINT_MENU_ASSETS.foodMenuBoard.title,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1B120C] text-[#FBF7F0] px-5 py-16 sm:px-10 lg:px-12">
        <div className="mx-auto max-w-[1320px] flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <div>
            <div className="font-editorial text-4xl font-medium lowercase tracking-tight">
              {BRAND_IDENTITY.name}
            </div>
            <p className="mt-2 text-xs text-[#FBF7F0]/72">
              {BRAND_IDENTITY.priceNote} {BRAND_IDENTITY.freshnessNote}
            </p>
          </div>

          <div className="sm:text-right">
            <div className="text-xs text-[#DFC6A6]/80 mb-1">Instagram</div>
            <span className="font-editorial text-2xl">{BRAND_IDENTITY.instagram}</span>
          </div>
        </div>
      </footer>

      {/* Print Menu Lightbox */}
      <AnimatePresence>
        {lightboxImage && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.title}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                playUiTick();
                setLightboxImage(null);
              }}
              className="fixed inset-0 bg-[#120B07]/84 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[90svh] max-w-5xl overflow-hidden rounded-[3px] border border-[#FBF7F0]/15 bg-[#FBF7F0] p-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#24160F]/12 mb-3">
                <span className="font-editorial text-xl font-medium text-[#24160F] truncate">
                  {lightboxImage.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setLightboxImage(null);
                  }}
                  aria-label="Close print menu preview"
                  className="bb-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-[#24160F]/18 bg-transparent hover:bg-[#24160F] hover:text-[#FBF7F0] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {lightboxImgFailed ? (
                <div className="flex h-64 w-[min(80vw,520px)] flex-col items-center justify-center bg-[#EFE6D8] p-6 text-center text-[#24160F]/78">
                  <span className="font-editorial text-2xl font-medium">{lightboxImage.title}</span>
                  <span className="mt-2 text-xs">Unable to load the print menu sheet right now.</span>
                </div>
              ) : (
                <img
                  src={lightboxImage.src}
                  alt={lightboxImage.title}
                  referrerPolicy="no-referrer"
                  onError={() => setLightboxImgFailed(true)}
                  className="max-h-[75svh] w-auto max-w-full object-contain"
                />
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
