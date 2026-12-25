import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import {
  DrinkMenuWheel,
  type GenericWheelCategory,
  type GenericWheelItem,
} from './components/DrinkMenuWheel';
import { ActiveCategoryStage } from './components/ActiveCategoryStage';
import { DrinkDetailModal } from './components/DrinkDetailModal';
import { WHEEL_META } from './data/wheelDrinkMenu';
import { FOOD_WHEEL_META } from './data/wheelFoodMenu';
import { readMenuCache, writeMenuCache } from './lib/catalogCache';
import {
  fetchItemPhotoOverrides,
  type ItemPhotoOverridesMap,
} from './lib/itemPhotoService';
import type { CategoryRecord, MenuItemRecord } from './lib/menuSchema';
import {
  buildLocalMenuSnapshot,
  fetchMenuCatalog,
} from './lib/menuService';
import {
  resolveCategoryImage,
  resolveEffectiveItemPhoto,
} from './lib/photoResolver';

// Code-split the Admin Dashboard so customers never download admin/upload/auth UI bundles
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((mod) => ({ default: mod.AdminPanel }))
);

type MenuTab = 'drinks' | 'food';

function getShortestDirection(from: number, to: number, count: number): 1 | -1 {
  if (from === to) return 1;
  let delta = ((to - from) % count + count) % count;
  if (delta > count / 2) delta -= count;
  return delta >= 0 ? 1 : -1;
}

function isAdminLocation(): boolean {
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hashPath = window.location.hash
    .trim()
    .toLowerCase()
    .split('?')[0]
    .replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    hashPath === '#admin' ||
    hashPath === '#/admin' ||
    params.has('admin')
  );
}

const INITIAL_LOCAL_MENU = buildLocalMenuSnapshot();

export function App() {
  const initialCache = useMemo(() => readMenuCache(), []);

  const [showAdmin, setShowAdmin] = useState<boolean>(() => isAdminLocation());
  const [photoOverrides, setPhotoOverrides] = useState<ItemPhotoOverridesMap>(
    () => initialCache?.overrides ?? {}
  );
  const [catalogCategories, setCatalogCategories] = useState<CategoryRecord[]>(
    () => initialCache?.categories ?? INITIAL_LOCAL_MENU.categories
  );
  const [catalogItems, setCatalogItems] = useState<MenuItemRecord[]>(
    () => initialCache?.items ?? INITIAL_LOCAL_MENU.items
  );
  const [catalogSource, setCatalogSource] = useState<'firestore' | 'local'>(
    () => initialCache?.source ?? 'local'
  );

  const [activeTab, setActiveTab] = useState<MenuTab>('drinks');
  const [drinkCategoryIndex, setDrinkCategoryIndex] = useState<number>(0);
  const [foodCategoryIndex, setFoodCategoryIndex] = useState<number>(0);
  const [drinkDirection, setDrinkDirection] = useState<1 | -1>(1);
  const [foodDirection, setFoodDirection] = useState<1 | -1>(1);
  const [pauseSignal, setPauseSignal] = useState<number>(0);
  const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(null);
  const [scrollRequest, setScrollRequest] = useState<number>(0);
  const stageRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const overridesRef = useRef<ItemPhotoOverridesMap>(photoOverrides);
  const categoriesRef = useRef<CategoryRecord[]>(catalogCategories);
  const itemsRef = useRef<MenuItemRecord[]>(catalogItems);
  const sourceRef = useRef<'firestore' | 'local'>(catalogSource);

  overridesRef.current = photoOverrides;
  categoriesRef.current = catalogCategories;
  itemsRef.current = catalogItems;
  sourceRef.current = catalogSource;

  // Sync admin view with /admin, /#admin, /#/admin, or ?admin and browser back/forward
  useEffect(() => {
    const syncRoute = () => setShowAdmin(isAdminLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const snapshot = await fetchMenuCatalog();
      setCatalogCategories(snapshot.categories);
      setCatalogItems(snapshot.items);
      setCatalogSource(snapshot.source);
      writeMenuCache({
        categories: snapshot.categories,
        items: snapshot.items,
        source: snapshot.source,
        overrides: overridesRef.current,
      });
    } catch {
      // Keep current/local fallback catalog safely if Firestore is unreachable
    }
  }, []);

  // Load saved Firestore menu catalog & photo overrides (stale-while-revalidate cached)
  useEffect(() => {
    if (initialCache?.isFresh && !isAdminLocation()) {
      return;
    }

    let active = true;
    Promise.allSettled([fetchMenuCatalog(), fetchItemPhotoOverrides()]).then(
      ([catalogRes, overridesRes]) => {
        if (!active) return;

        let nextCats = categoriesRef.current;
        let nextItems = itemsRef.current;
        let nextSource = sourceRef.current;
        let nextOverrides = overridesRef.current;
        let updated = false;

        if (catalogRes.status === 'fulfilled') {
          nextCats = catalogRes.value.categories;
          nextItems = catalogRes.value.items;
          nextSource = catalogRes.value.source;
          setCatalogCategories(nextCats);
          setCatalogItems(nextItems);
          setCatalogSource(nextSource);
          updated = true;
        }
        if (overridesRes.status === 'fulfilled') {
          nextOverrides = overridesRes.value;
          setPhotoOverrides(nextOverrides);
          updated = true;
        }

        if (updated) {
          writeMenuCache({
            categories: nextCats,
            items: nextItems,
            source: nextSource,
            overrides: nextOverrides,
          });
        }
      }
    );

    return () => {
      active = false;
    };
  }, [initialCache]);

  const handleBackToMenu = useCallback(() => {
    if (isAdminLocation()) {
      window.history.replaceState(null, '', '/');
    }
    setShowAdmin(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOverrideSaved = useCallback(
    (lookupKey: string, entry: ItemPhotoOverridesMap[string]) => {
      setPhotoOverrides((prev) => {
        const next = { ...prev, [lookupKey]: entry };
        writeMenuCache({
          categories: categoriesRef.current,
          items: itemsRef.current,
          source: sourceRef.current,
          overrides: next,
        });
        return next;
      });
    },
    []
  );

  const handleOverrideDeleted = useCallback((lookupKey: string) => {
    setPhotoOverrides((prev) => {
      const next = { ...prev };
      delete next[lookupKey];
      writeMenuCache({
        categories: categoriesRef.current,
        items: itemsRef.current,
        source: sourceRef.current,
        overrides: next,
      });
      return next;
    });
  }, []);

  const handleCategoryImageUpdated = useCallback(
    (categoryId: string, imageUrl: string, imagePublicId: string) => {
      setCatalogCategories((prev) => {
        const next = prev.map((cat) =>
          cat.id === categoryId
            ? { ...cat, imageUrl, imagePublicId }
            : cat
        );
        writeMenuCache({
          categories: next,
          items: itemsRef.current,
          source: sourceRef.current,
          overrides: overridesRef.current,
        });
        return next;
      });
    },
    []
  );

  // Assemble Drinks and Food wheel category models from the active catalog (Firestore or local fallback)
  const { drinkWheelCategories, foodWheelCategories } = useMemo(() => {
    const itemsByCat: Record<string, MenuItemRecord[]> = {};
    for (const item of catalogItems) {
      if (!itemsByCat[item.categoryId]) {
        itemsByCat[item.categoryId] = [];
      }
      itemsByCat[item.categoryId].push(item);
    }
    for (const catId of Object.keys(itemsByCat)) {
      itemsByCat[catId].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
    }

    const toWheelCategory = (cat: CategoryRecord): GenericWheelCategory => {
      const resolvedCatMedia = resolveCategoryImage(
        cat.id,
        cat.image,
        cat.imageAlt,
        cat.imageUrl
      );
      const catItems = itemsByCat[cat.id] ?? [];

      return {
        id: cat.id,
        title: cat.title,
        description: cat.description,
        image: resolvedCatMedia.image,
        imageAlt: resolvedCatMedia.imageAlt,
        items: catItems.map((item) => {
          const resolvedPhoto = resolveEffectiveItemPhoto(
            {
              section: cat.section,
              categoryId: cat.id,
              itemName: item.name,
              photoKey: item.photoKey,
            },
            photoOverrides
          );
          return {
            name: item.name,
            price: item.price,
            description: item.description || undefined,
            image: resolvedPhoto?.src ?? null,
            imageAlt: resolvedPhoto?.alt ?? item.name,
            imageFit: resolvedPhoto?.fit ?? (cat.section === 'drinks' ? 'contain' : 'cover'),
          };
        }),
      };
    };

    const drinks = catalogCategories
      .filter((c) => c.section === 'drinks')
      .map(toWheelCategory);
    const food = catalogCategories
      .filter((c) => c.section === 'food')
      .map(toWheelCategory);

    return {
      drinkWheelCategories: drinks,
      foodWheelCategories: food,
    };
  }, [catalogCategories, catalogItems, photoOverrides]);

  // Clamp indices safely if an admin deletes categories
  useEffect(() => {
    if (drinkWheelCategories.length > 0 && drinkCategoryIndex >= drinkWheelCategories.length) {
      setDrinkCategoryIndex(0);
    }
  }, [drinkCategoryIndex, drinkWheelCategories.length]);

  useEffect(() => {
    if (foodWheelCategories.length > 0 && foodCategoryIndex >= foodWheelCategories.length) {
      setFoodCategoryIndex(0);
    }
  }, [foodCategoryIndex, foodWheelCategories.length]);

  const isDrinks = activeTab === 'drinks';
  const categories = isDrinks ? drinkWheelCategories : foodWheelCategories;
  const activeCategoryIndex = isDrinks
    ? Math.min(drinkCategoryIndex, Math.max(0, categories.length - 1))
    : Math.min(foodCategoryIndex, Math.max(0, categories.length - 1));
  const activeDirection = isDrinks ? drinkDirection : foodDirection;
  const activeCategory = categories[activeCategoryIndex] ?? categories[0] ?? null;

  const handleTabChange = useCallback((nextTab: MenuTab) => {
    setActiveTab(nextTab);
    setSelectedItemIndex(null);
  }, []);

  const scrollToCategoryHeading = useCallback(() => {
    const target = headingRef.current ?? stageRef.current;
    if (!target) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Account for iPhone/Android safe-area top inset applied on <html>
    const htmlPaddingTop =
      parseFloat(window.getComputedStyle(document.documentElement).paddingTop) || 0;
    const safeTopOffset = htmlPaddingTop + (window.innerWidth < 640 ? 14 : 20);

    const rect = target.getBoundingClientRect();
    const targetTop = Math.max(0, window.scrollY + rect.top - safeTopOffset);

    if (Math.abs(window.scrollY - targetTop) < 8) return;

    window.scrollTo({
      top: targetTop,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, []);

  // Wait two frames so the newly selected category DOM is laid out before measuring its scroll offset
  useEffect(() => {
    if (scrollRequest === 0) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        scrollToCategoryHeading();
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [scrollRequest, activeTab, activeCategoryIndex, scrollToCategoryHeading]);

  const handleSelectCategory = useCallback(
    (index: number, _fromActiveTap = false, fromAutoRotate = false) => {
      const list = isDrinks ? drinkWheelCategories : foodWheelCategories;
      const count = list.length;
      if (count === 0) return;

      if (isDrinks) {
        setDrinkCategoryIndex((current) => {
          setDrinkDirection(getShortestDirection(current, index, count));
          return index;
        });
      } else {
        setFoodCategoryIndex((current) => {
          setFoodDirection(getShortestDirection(current, index, count));
          return index;
        });
      }
      if (!fromAutoRotate) {
        setSelectedItemIndex(null);
        setScrollRequest((n) => n + 1);
      }
    },
    [drinkWheelCategories, foodWheelCategories, isDrinks]
  );

  const handleStagePrev = useCallback(() => {
    const count = isDrinks ? drinkWheelCategories.length : foodWheelCategories.length;
    if (count === 0) return;
    setPauseSignal((n) => n + 1);
    setSelectedItemIndex(null);
    if (isDrinks) {
      setDrinkDirection(-1);
      setDrinkCategoryIndex((curr) => (curr - 1 + count) % count);
    } else {
      setFoodDirection(-1);
      setFoodCategoryIndex((curr) => (curr - 1 + count) % count);
    }
  }, [drinkWheelCategories.length, foodWheelCategories.length, isDrinks]);

  const handleStageNext = useCallback(() => {
    const count = isDrinks ? drinkWheelCategories.length : foodWheelCategories.length;
    if (count === 0) return;
    setPauseSignal((n) => n + 1);
    setSelectedItemIndex(null);
    if (isDrinks) {
      setDrinkDirection(1);
      setDrinkCategoryIndex((curr) => (curr + 1) % count);
    } else {
      setFoodDirection(1);
      setFoodCategoryIndex((curr) => (curr + 1) % count);
    }
  }, [drinkWheelCategories.length, foodWheelCategories.length, isDrinks]);

  const handleSelectItem = useCallback((idx: number, _item: GenericWheelItem) => {
    setPauseSignal((n) => n + 1);
    setSelectedItemIndex(idx);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedItemIndex(null);
  }, []);

  if (showAdmin) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[var(--bbw-bg)] flex items-center justify-center text-[15px] text-[var(--bbw-cocoa)]">
              Loading admin dashboard…
            </div>
          }
        >
          <AdminPanel
            categories={catalogCategories}
            items={catalogItems}
            catalogSource={catalogSource}
            overrides={photoOverrides}
            onCatalogRefresh={refreshCatalog}
            onCategoryImageUpdated={handleCategoryImageUpdated}
            onOverrideSaved={handleOverrideSaved}
            onOverrideDeleted={handleOverrideDeleted}
            onBackToMenu={handleBackToMenu}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="bbw-safe-top min-h-screen bg-[var(--bbw-bg)] text-[var(--bbw-ink)] flex flex-col">
        {/* Exact reference specialty café header */}
        <header className="px-5 pt-7 sm:pt-9 pb-3 text-center">
          <p className="font-playfair m-0 text-[28px] sm:text-[31px] font-bold leading-none tracking-[-0.01em] text-[var(--bbw-ink)]">
            {WHEEL_META.brand}
          </p>
          <p className="font-playfair mt-1 mb-3.5 text-[20px] sm:text-[22px] italic font-normal leading-[1.2] text-[var(--bbw-caramel)]">
            {WHEEL_META.specialty}
          </p>
          <h1 className="font-playfair m-0 mb-2 text-[40px] sm:text-[48px] font-bold leading-[1.05] tracking-[-0.02em] text-[var(--bbw-ink)]">
            {isDrinks ? WHEEL_META.title : FOOD_WHEEL_META.title}
          </h1>
          <p className="m-0 text-[15px] sm:text-[16px] leading-[1.5] text-[var(--bbw-cocoa)]">
            {isDrinks ? WHEEL_META.tagline : FOOD_WHEEL_META.tagline}
          </p>

          {/* Clear Drinks | Food switch directly above the item container */}
          <div className="mt-5 flex justify-center">
            <div
              role="tablist"
              aria-label="Menu section"
              className="inline-flex items-center rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)] p-1 shadow-[inset_0_1px_2px_rgba(43,26,18,0.04)]"
            >
              {(
                [
                  { id: 'drinks', label: 'Drinks' },
                  { id: 'food', label: 'Food' },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative min-h-[44px] min-w-[116px] rounded-full px-6 text-[15px] font-bold tracking-[0.02em] transition-colors duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] focus-visible:ring-offset-2 cursor-pointer ${
                      selected
                        ? 'text-white'
                        : 'text-[var(--bbw-cocoa)] hover:text-[var(--bbw-ink)]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="menu-tab-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[var(--bbw-ink)] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Stationary item container at top, horizontal 3D rotating category wheel below */}
        <div
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="flex-1 flex flex-col"
        >
          {categories.length > 0 && activeCategory ? (
            <>
              {/* Stationary item container in normal document flow above the sticky wheel */}
              <div className="relative w-full flex-1">
                <ActiveCategoryStage
                  category={activeCategory}
                  activeIndex={activeCategoryIndex}
                  totalCount={categories.length}
                  direction={activeDirection}
                  onPrev={handleStagePrev}
                  onNext={handleStageNext}
                  onSelectItem={handleSelectItem}
                  stageRef={stageRef}
                  headingRef={headingRef}
                  mediaFit={isDrinks ? 'contain' : 'cover'}
                  placeholderIcon={isDrinks ? 'cup' : 'plate'}
                  skipAnimation={true}
                />
              </div>

              {/* Subtle divider (desktop static layout) */}
              <div
                aria-hidden="true"
                className="hidden lg:block mx-auto my-2 h-px w-[min(92%,940px)] shrink-0 bg-gradient-to-r from-transparent via-[var(--bbw-line)] to-transparent"
              />

              {/* Sticky bottom 3D category wheel on mobile/tablet; normal flow below items on desktop */}
              <div className="sticky bottom-0 z-30 lg:static lg:z-auto w-full shrink-0 border-t border-[var(--bbw-line)] bg-[var(--bbw-bg)]/95 backdrop-blur-md shadow-[0_-10px_28px_-18px_rgba(43,26,18,0.28)] pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] lg:border-t-0 lg:bg-transparent lg:backdrop-blur-none lg:shadow-none lg:pt-1 lg:pb-5">
                <DrinkMenuWheel
                  key={`${activeTab}-${categories.length}`}
                  wheelId={isDrinks ? 'wheel' : 'food-wheel'}
                  categories={categories}
                  activeIndex={activeCategoryIndex}
                  onSelect={handleSelectCategory}
                  pausedByModal={selectedItemIndex !== null}
                  pauseSignal={pauseSignal}
                  mediaFit={isDrinks ? 'contain' : 'cover'}
                  hint={isDrinks ? WHEEL_META.hint : FOOD_WHEEL_META.hint}
                  ariaLabel={
                    isDrinks
                      ? 'Drink categories. Swipe to browse and tap a category to view items.'
                      : 'Food categories. Swipe to browse and tap a category to view items.'
                  }
                />
              </div>
            </>
          ) : (
            <div className="mx-auto max-w-[460px] px-5 py-16 text-center">
              <p className="font-playfair m-0 text-[22px] font-bold text-[var(--bbw-ink)]">
                No {isDrinks ? 'drink' : 'food'} categories available yet
              </p>
              <p className="mt-2 mb-0 text-[14.5px] text-[var(--bbw-cocoa)]">
                Please check back shortly.
              </p>
            </div>
          )}
        </div>

        {/* Section-faithful footer (no admin link exposed to customers) */}
        <footer className="mt-auto border-t border-[var(--bbw-line)]/60 px-5 pt-6 pb-8 text-center text-[14px] leading-[1.5] text-[var(--bbw-cocoa)]">
          <p className="m-0">{isDrinks ? WHEEL_META.footer : FOOD_WHEEL_META.footer}</p>
        </footer>

        {/* Interactive item popup across all Drinks and Food categories */}
        <DrinkDetailModal
          category={activeCategory}
          drinkIndex={selectedItemIndex}
          onClose={handleCloseModal}
          onChangeDrink={setSelectedItemIndex}
          itemNoun={isDrinks ? 'drink' : 'dish'}
          placeholderIcon={isDrinks ? 'cup' : 'plate'}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
