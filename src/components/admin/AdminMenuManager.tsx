import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Coffee,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  type MenuSection,
  type PhotoFit,
} from '../../lib/itemPhotoSchema';
import type { ItemPhotoOverridesMap } from '../../lib/itemPhotoService';
import {
  type CategoryRecord,
  MENU_LIMITS,
  type MenuItemRecord,
} from '../../lib/menuSchema';
import {
  createCategory,
  createMenuItem,
  deleteCategoryWithItems,
  deleteMenuItem,
  reorderCategories,
  reorderMenuItems,
  updateCategory,
  updateMenuItem,
} from '../../lib/menuService';
import {
  resolveBundledItemPhoto,
  resolveEffectiveItemPhoto,
} from '../../lib/photoResolver';
import { getOptimizedImageUrl } from '../../lib/imageOptimizer';
import type { EditableMenuItemTarget } from '../AdminPhotoEditorModal';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminMenuManagerProps {
  section: MenuSection;
  categories: CategoryRecord[];
  allSectionCategories: CategoryRecord[];
  items: MenuItemRecord[];
  allItemIds: Set<string>;
  allCategoryIds: Set<string>;
  overrides: ItemPhotoOverridesMap;
  catalogSource: 'firestore' | 'local';
  isMigrating: boolean;
  onMigrate: () => void;
  onCatalogRefresh: () => Promise<void>;
  onOpenPhotoEditor: (target: EditableMenuItemTarget) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

interface CategoryModalState {
  mode: 'create' | 'edit';
  category?: CategoryRecord;
}

interface ItemModalState {
  mode: 'create' | 'edit';
  categoryId: string;
  item?: MenuItemRecord;
}

export const AdminMenuManager: React.FC<AdminMenuManagerProps> = ({
  section,
  categories,
  allSectionCategories,
  items,
  allItemIds,
  allCategoryIds,
  overrides,
  catalogSource,
  isMigrating,
  onMigrate,
  onCatalogRefresh,
  onOpenPhotoEditor,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCatIds, setExpandedCatIds] = useState<Record<string, boolean>>({});
  const [reordering, setReordering] = useState(false);

  // Category modal state
  const [catModal, setCatModal] = useState<CategoryModalState | null>(null);
  const [catTitle, setCatTitle] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  // Item modal state
  const [itemModal, setItemModal] = useState<ItemModalState | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);

  // Delete confirmation state
  const [pendingDeleteCat, setPendingDeleteCat] = useState<CategoryRecord | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<MenuItemRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const sectionLabel = section === 'drinks' ? 'Drinks' : 'Food';
  const isFirestoreReady = catalogSource === 'firestore';
  const PlaceholderIcon = section === 'food' ? UtensilsCrossed : Coffee;

  const itemsByCategory = useMemo(() => {
    const map: Record<string, MenuItemRecord[]> = {};
    for (const cat of categories) {
      map[cat.id] = [];
    }
    for (const item of items) {
      if (!map[item.categoryId]) {
        map[item.categoryId] = [];
      }
      map[item.categoryId].push(item);
    }
    for (const catId of Object.keys(map)) {
      map[catId].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
    }
    return map;
  }, [categories, items]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return categories.map((cat) => ({
        category: cat,
        items: itemsByCategory[cat.id] ?? [],
      }));
    }

    return categories
      .map((cat) => {
        const catItems = itemsByCategory[cat.id] ?? [];
        const catMatches =
          cat.title.toLowerCase().includes(q) ||
          cat.description.toLowerCase().includes(q);
        const matchingItems = catMatches
          ? catItems
          : catItems.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.price.toLowerCase().includes(q)
            );

        if (!catMatches && matchingItems.length === 0) return null;
        return { category: cat, items: matchingItems };
      })
      .filter(Boolean) as Array<{ category: CategoryRecord; items: MenuItemRecord[] }>;
  }, [categories, itemsByCategory, searchQuery]);

  const ensureFirestoreFirst = (): boolean => {
    if (!isFirestoreReady) {
      onNotify(
        'Please migrate the built-in menu to Firestore first before saving edits.',
        'error'
      );
      return false;
    }
    return true;
  };

  const toggleCategoryExpand = (categoryId: string) => {
    setExpandedCatIds((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const isCategoryExpanded = (categoryId: string, idx: number): boolean => {
    if (searchQuery.trim()) return true;
    if (expandedCatIds[categoryId] !== undefined) {
      return expandedCatIds[categoryId];
    }
    return idx === 0;
  };

  // --- Category Form Handlers ---
  const openCreateCategory = () => {
    if (!ensureFirestoreFirst()) return;
    setCatTitle('');
    setCatDescription('');
    setCatError(null);
    setCatModal({ mode: 'create' });
  };

  const openEditCategory = (category: CategoryRecord) => {
    if (!ensureFirestoreFirst()) return;
    setCatTitle(category.title);
    setCatDescription(category.description);
    setCatError(null);
    setCatModal({ mode: 'edit', category });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catModal) return;
    setCatError(null);
    setCatSaving(true);
    try {
      if (catModal.mode === 'create') {
        const nextOrder =
          categories.length > 0
            ? Math.max(...categories.map((c) => c.order)) + 1
            : 0;
        const created = await createCategory({
          section,
          title: catTitle,
          description: catDescription,
          order: nextOrder,
          existingIds: allCategoryIds,
        });
        setExpandedCatIds((prev) => ({ ...prev, [created.id]: true }));
        onNotify(`Added category "${created.title}".`);
      } else if (catModal.category) {
        const updated = await updateCategory({
          id: catModal.category.id,
          section,
          title: catTitle,
          description: catDescription,
          image: catModal.category.image,
          imageAlt: catModal.category.imageAlt,
          order: catModal.category.order,
        });
        onNotify(`Saved changes to "${updated.title}".`);
      }
      await onCatalogRefresh();
      setCatModal(null);
    } catch (err) {
      setCatError(
        err instanceof Error ? err.message : 'Unable to save category. Please try again.'
      );
    } finally {
      setCatSaving(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    if (!ensureFirestoreFirst() || reordering) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const nextList = [...categories];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);

    setReordering(true);
    try {
      await reorderCategories(
        nextList.map((cat, idx) => ({ id: cat.id, order: idx }))
      );
      await onCatalogRefresh();
      onNotify(`Updated ${sectionLabel.toLowerCase()} category order.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update category order.',
        'error'
      );
    } finally {
      setReordering(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!pendingDeleteCat) return;
    setDeleting(true);
    try {
      const childItems = itemsByCategory[pendingDeleteCat.id] ?? [];
      await deleteCategoryWithItems(
        pendingDeleteCat.id,
        childItems.map((i) => i.id)
      );
      await onCatalogRefresh();
      onNotify(`Deleted category "${pendingDeleteCat.title}".`);
      setPendingDeleteCat(null);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not delete category.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  // --- Item Form Handlers ---
  const openCreateItem = (categoryId: string) => {
    if (!ensureFirestoreFirst()) return;
    setItemName('');
    setItemDescription('');
    setItemPrice('');
    setItemCategoryId(categoryId);
    setItemError(null);
    setItemModal({ mode: 'create', categoryId });
  };

  const openEditItem = (item: MenuItemRecord) => {
    if (!ensureFirestoreFirst()) return;
    setItemName(item.name);
    setItemDescription(item.description);
    setItemPrice(item.price);
    setItemCategoryId(item.categoryId);
    setItemError(null);
    setItemModal({ mode: 'edit', categoryId: item.categoryId, item });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemModal) return;
    setItemError(null);
    setItemSaving(true);
    try {
      if (itemModal.mode === 'create') {
        const destItems = itemsByCategory[itemCategoryId] ?? [];
        const nextOrder =
          destItems.length > 0
            ? Math.max(...destItems.map((i) => i.order)) + 1
            : 0;
        const created = await createMenuItem({
          section,
          categoryId: itemCategoryId,
          name: itemName,
          description: itemDescription,
          price: itemPrice,
          order: nextOrder,
          existingIds: allItemIds,
        });
        setExpandedCatIds((prev) => ({ ...prev, [itemCategoryId]: true }));
        onNotify(`Added "${created.name}".`);
      } else if (itemModal.item) {
        const movedCategory = itemCategoryId !== itemModal.item.categoryId;
        const destItems = itemsByCategory[itemCategoryId] ?? [];
        const nextOrder = movedCategory
          ? destItems.length > 0
            ? Math.max(...destItems.map((i) => i.order)) + 1
            : 0
          : itemModal.item.order;

        const updated = await updateMenuItem({
          id: itemModal.item.id,
          section,
          categoryId: itemCategoryId,
          name: itemName,
          description: itemDescription,
          price: itemPrice,
          order: nextOrder,
          photoKey: itemModal.item.photoKey,
        });
        setExpandedCatIds((prev) => ({ ...prev, [itemCategoryId]: true }));
        onNotify(
          movedCategory
            ? `Moved and saved "${updated.name}".`
            : `Saved "${updated.name}".`
        );
      }
      await onCatalogRefresh();
      setItemModal(null);
    } catch (err) {
      setItemError(
        err instanceof Error ? err.message : 'Unable to save menu item. Please try again.'
      );
    } finally {
      setItemSaving(false);
    }
  };

  const handleMoveItem = async (
    categoryId: string,
    index: number,
    direction: -1 | 1
  ) => {
    if (!ensureFirestoreFirst() || reordering) return;
    const list = [...(itemsByCategory[categoryId] ?? [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    setReordering(true);
    try {
      await reorderMenuItems(list.map((entry, idx) => ({ id: entry.id, order: idx })));
      await onCatalogRefresh();
      onNotify(`Updated item order.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update item order.',
        'error'
      );
    } finally {
      setReordering(false);
    }
  };

  const handleConfirmDeleteItem = async () => {
    if (!pendingDeleteItem) return;
    setDeleting(true);
    try {
      await deleteMenuItem(pendingDeleteItem.id);
      await onCatalogRefresh();
      onNotify(`Deleted "${pendingDeleteItem.name}".`);
      setPendingDeleteItem(null);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not delete item.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleEditItemPhoto = (category: CategoryRecord, item: MenuItemRecord) => {
    const resolved = resolveEffectiveItemPhoto(
      {
        section,
        categoryId: category.id,
        itemName: item.name,
        photoKey: item.photoKey,
      },
      overrides
    );
    const bundled = resolveBundledItemPhoto({
      section,
      categoryId: category.id,
      itemName: item.name,
      photoKey: item.photoKey,
    });

    onOpenPhotoEditor({
      section,
      categoryId: category.id,
      categoryTitle: category.title,
      categoryDescription: category.description,
      itemName: item.name,
      price: item.price,
      bundledPhoto: bundled
        ? { src: bundled.src, alt: bundled.alt, fit: bundled.fit }
        : null,
      override: resolved?.override ?? null,
    });
  };

  const pendingCatItemCount = pendingDeleteCat
    ? (itemsByCategory[pendingDeleteCat.id] ?? []).length
    : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Add category */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--bbw-line)] pb-5">
        <div>
          <h1 className="font-playfair m-0 text-[32px] sm:text-[36px] font-bold leading-[1.1] text-[var(--bbw-ink)]">
            Manage {sectionLabel}
          </h1>
          <p className="mt-1.5 mb-0 text-[15px] text-[var(--bbw-cocoa)]">
            {categories.length} categories · {items.length} items. Reorder categories or items, edit prices and descriptions, or move items between categories.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateCategory}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--bbw-ink)] px-5 text-[14px] font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          <span>Add category</span>
        </button>
      </div>

      {/* First-time migration notice */}
      {!isFirestoreReady && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--bbw-caramel)]/40 bg-[var(--bbw-soft)] px-5 py-4">
          <p className="m-0 text-[14px] leading-[1.45] text-[var(--bbw-ink)]">
            <strong>Built-in preview mode:</strong> Migrate the existing menu to Firestore once to enable adding, editing, reordering, and deleting live.
          </p>
          <button
            type="button"
            disabled={isMigrating}
            onClick={onMigrate}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-[var(--bbw-ink)] px-4 text-[13.5px] font-bold text-white hover:opacity-90 disabled:opacity-55 cursor-pointer"
          >
            {isMigrating ? 'Syncing…' : 'Migrate now'}
          </button>
        </div>
      )}

      {/* Search bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--bbw-cocoa)]/70"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${sectionLabel.toLowerCase()} categories or items…`}
          aria-label={`Search ${sectionLabel.toLowerCase()} categories or items`}
          className="w-full min-h-[44px] rounded-full border border-[var(--bbw-line)] bg-white pl-10 pr-4 text-[14.5px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/60 focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
        />
      </div>

      {/* Category Accordions */}
      <div className="flex flex-col gap-3.5">
        {filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50 px-6 py-12 text-center">
            <p className="font-playfair m-0 text-[20px] font-bold text-[var(--bbw-ink)]">
              No matching categories or items
            </p>
            <p className="mt-1.5 mb-0 text-[14px] text-[var(--bbw-cocoa)]">
              Try a different search or add a new category.
            </p>
          </div>
        ) : (
          filteredCategories.map(({ category, items: catItems }) => {
            const realIndex = categories.findIndex((c) => c.id === category.id);
            const expanded = isCategoryExpanded(category.id, realIndex);
            const canReorderCat = !searchQuery.trim();

            return (
              <section
                key={category.id}
                aria-label={category.title}
                className="overflow-hidden rounded-2xl border border-[var(--bbw-line)] bg-white"
              >
                {/* Category Header Row */}
                <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 bg-[var(--bbw-soft)]/55 border-b border-[var(--bbw-line)]/70">
                  <button
                    type="button"
                    onClick={() => toggleCategoryExpand(category.id)}
                    aria-expanded={expanded}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)]">
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" strokeWidth={1.9} />
                      ) : (
                        <ChevronDown className="h-4 w-4" strokeWidth={1.9} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="font-playfair m-0 text-[21px] font-bold leading-tight text-[var(--bbw-ink)]">
                          {category.title}
                        </h2>
                        <span className="text-[12.5px] font-bold text-[var(--bbw-cocoa)] tabular-nums">
                          {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      {category.description && (
                        <p className="m-0 mt-0.5 truncate text-[13px] text-[var(--bbw-cocoa)]">
                          {category.description}
                        </p>
                      )}
                    </div>
                  </button>

                  {/* Category Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {canReorderCat && (
                      <>
                        <button
                          type="button"
                          disabled={reordering || realIndex <= 0}
                          onClick={() => handleMoveCategory(realIndex, -1)}
                          aria-label={`Move ${category.title} up`}
                          title="Move category up"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          disabled={reordering || realIndex >= categories.length - 1}
                          onClick={() => handleMoveCategory(realIndex, 1)}
                          aria-label={`Move ${category.title} down`}
                          title="Move category down"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditCategory(category)}
                      aria-label={`Edit category ${category.title}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] bg-white px-3 text-[13px] font-bold text-[var(--bbw-ink)] hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!ensureFirestoreFirst()) return;
                        setPendingDeleteCat(category);
                      }}
                      aria-label={`Delete category ${category.title}`}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-[#c67b63]/40 bg-white px-3 text-[13px] font-bold text-[#8a3a22] hover:bg-[#fdf2ee] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* Expanded Items List */}
                {expanded && (
                  <div className="p-3.5 sm:p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--bbw-cocoa)]">
                        Items in {category.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => openCreateItem(category.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--bbw-caramel)] bg-[var(--bbw-soft)] px-3.5 text-[13px] font-bold text-[var(--bbw-ink)] hover:bg-[#f2e8da] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                        <span>Add item</span>
                      </button>
                    </div>

                    {catItems.length === 0 ? (
                      <p className="m-0 rounded-xl border border-dashed border-[var(--bbw-line)] bg-[var(--bbw-soft)]/40 px-4 py-6 text-center text-[13.5px] text-[var(--bbw-cocoa)]">
                        No items in this category yet. Click “Add item” to create one.
                      </p>
                    ) : (
                      <ul className="m-0 p-0 list-none flex flex-col gap-2">
                        {catItems.map((item, itemIdx) => {
                          const resolved = resolveEffectiveItemPhoto(
                            {
                              section,
                              categoryId: category.id,
                              itemName: item.name,
                              photoKey: item.photoKey,
                            },
                            overrides
                          );
                          const thumbOk = Boolean(resolved && !failedThumbs[item.id]);
                          const fit: PhotoFit = resolved?.fit ?? 'cover';
                          const isContain = fit === 'contain';
                          const canReorderItem = !searchQuery.trim();

                          return (
                            <li
                              key={item.id}
                              className="flex flex-wrap md:flex-nowrap items-center gap-3 rounded-xl border border-[var(--bbw-line)]/85 bg-white px-2.5 py-2 transition-colors hover:border-[#c8ad84]"
                            >
                              {thumbOk && resolved ? (
                                <div
                                  className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[var(--bbw-line)] ${
                                    isContain ? 'bg-white p-0.5' : 'bg-[var(--bbw-soft)]'
                                  }`}
                                >
                                  <img
                                    src={getOptimizedImageUrl(resolved.src, 'thumb') ?? resolved.src}
                                    alt={resolved.alt}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedThumbs((prev) => ({
                                        ...prev,
                                        [item.id]: true,
                                      }))
                                    }
                                    className={`block h-full w-full ${
                                      isContain ? 'object-contain' : 'object-cover'
                                    }`}
                                  />
                                </div>
                              ) : (
                                <div
                                  aria-hidden="true"
                                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]/70"
                                >
                                  <PlaceholderIcon className="h-4 w-4" strokeWidth={1.6} />
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2.5">
                                  <span className="min-w-0 truncate text-[15px] font-bold text-[var(--bbw-ink)]">
                                    {item.name}
                                  </span>
                                  <i className="bbw-leader hidden sm:block" aria-hidden="true" />
                                  <b className="shrink-0 text-[14.5px] font-bold text-[var(--bbw-caramel)] tabular-nums">
                                    {item.price}
                                  </b>
                                </div>
                                {item.description && (
                                  <p className="m-0 mt-0.5 truncate text-[12.5px] text-[var(--bbw-cocoa)]">
                                    {item.description}
                                  </p>
                                )}
                              </div>

                              <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1.5">
                                {canReorderItem && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={reordering || itemIdx <= 0}
                                      onClick={() => handleMoveItem(category.id, itemIdx, -1)}
                                      aria-label={`Move ${item.name} up`}
                                      title="Move up"
                                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)] disabled:opacity-35 cursor-pointer"
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.8} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={reordering || itemIdx >= catItems.length - 1}
                                      onClick={() => handleMoveItem(category.id, itemIdx, 1)}
                                      aria-label={`Move ${item.name} down`}
                                      title="Move down"
                                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)] disabled:opacity-35 cursor-pointer"
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.8} />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleEditItemPhoto(category, item)}
                                  aria-label={`Edit photo for ${item.name}`}
                                  title="Manage photo"
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--bbw-line)] bg-white px-2.5 text-[12px] font-bold text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)] cursor-pointer"
                                >
                                  <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  <span className="hidden lg:inline">Photo</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditItem(item)}
                                  aria-label={`Edit ${item.name}`}
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--bbw-line)] bg-white px-3 text-[12.5px] font-bold text-[var(--bbw-ink)] hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" strokeWidth={1.8} />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!ensureFirestoreFirst()) return;
                                    setPendingDeleteItem(item);
                                  }}
                                  aria-label={`Delete ${item.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c67b63]/40 bg-white text-[#8a3a22] hover:bg-[#fdf2ee] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* Category Create / Edit Modal */}
      <AnimatePresence>
        {catModal && (
          <motion.div
            key="cat-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !catSaving && setCatModal(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cat-modal-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2b1a12]/45 p-0 sm:p-4 backdrop-blur-[2px]"
          >
            <motion.div
              key="cat-modal-panel"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] rounded-t-3xl sm:rounded-3xl border border-[var(--bbw-line)] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--bbw-line)] pb-3.5">
                <div>
                  <p className="font-playfair m-0 italic text-[15px] text-[var(--bbw-caramel)]">
                    {sectionLabel} category
                  </p>
                  <h2
                    id="cat-modal-title"
                    className="font-playfair m-0 mt-0.5 text-[24px] font-bold text-[var(--bbw-ink)]"
                  >
                    {catModal.mode === 'create' ? 'Add category' : 'Edit category'}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={catSaving}
                  onClick={() => setCatModal(null)}
                  aria-label="Close category form"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--bbw-line)] text-[var(--bbw-ink)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="mt-4 flex flex-col gap-4">
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="cat-title-input"
                      className="text-[13px] font-bold text-[var(--bbw-ink)]"
                    >
                      Category name
                    </label>
                    <span className="text-[11.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {catTitle.length} / {MENU_LIMITS.categoryTitleMax}
                    </span>
                  </div>
                  <input
                    id="cat-title-input"
                    type="text"
                    required
                    maxLength={MENU_LIMITS.categoryTitleMax}
                    disabled={catSaving}
                    value={catTitle}
                    onChange={(e) => setCatTitle(e.target.value)}
                    placeholder={section === 'drinks' ? 'e.g. Seasonal Specials' : 'e.g. Desserts'}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 text-[14.5px] text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="cat-desc-input"
                      className="text-[13px] font-bold text-[var(--bbw-ink)]"
                    >
                      Description
                    </label>
                    <span className="text-[11.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {catDescription.length} / {MENU_LIMITS.categoryDescriptionMax}
                    </span>
                  </div>
                  <textarea
                    id="cat-desc-input"
                    rows={3}
                    maxLength={MENU_LIMITS.categoryDescriptionMax}
                    disabled={catSaving}
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Short editorial line shown under the category title."
                    className="w-full rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 py-2.5 text-[14.5px] text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                  />
                </div>

                {catError && (
                  <p
                    role="alert"
                    className="m-0 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-3.5 py-2.5 text-[13.5px] text-[#7c2d12]"
                  >
                    {catError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--bbw-line)]/70">
                  <button
                    type="button"
                    disabled={catSaving}
                    onClick={() => setCatModal(null)}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={catSaving}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-55 cursor-pointer"
                  >
                    {catSaving ? 'Saving…' : 'Save category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Menu Item Create / Edit Modal */}
      <AnimatePresence>
        {itemModal && (
          <motion.div
            key="item-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !itemSaving && setItemModal(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-modal-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2b1a12]/45 p-0 sm:p-4 backdrop-blur-[2px]"
          >
            <motion.div
              key="item-modal-panel"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[500px] max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--bbw-line)] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--bbw-line)] pb-3.5">
                <div>
                  <p className="font-playfair m-0 italic text-[15px] text-[var(--bbw-caramel)]">
                    {sectionLabel} item
                  </p>
                  <h2
                    id="item-modal-title"
                    className="font-playfair m-0 mt-0.5 text-[24px] font-bold text-[var(--bbw-ink)]"
                  >
                    {itemModal.mode === 'create' ? 'Add menu item' : 'Edit menu item'}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={itemSaving}
                  onClick={() => setItemModal(null)}
                  aria-label="Close item form"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--bbw-line)] text-[var(--bbw-ink)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleSaveItem} className="mt-4 flex flex-col gap-4">
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="item-name-input"
                      className="text-[13px] font-bold text-[var(--bbw-ink)]"
                    >
                      Item name
                    </label>
                    <span className="text-[11.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {itemName.length} / {MENU_LIMITS.itemNameMax}
                    </span>
                  </div>
                  <input
                    id="item-name-input"
                    type="text"
                    required
                    maxLength={MENU_LIMITS.itemNameMax}
                    disabled={itemSaving}
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder={section === 'drinks' ? 'e.g. Cinnamon Cortado' : 'e.g. Truffle Fries'}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 text-[14.5px] text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="item-price-input"
                      className="block text-[13px] font-bold text-[var(--bbw-ink)] mb-1.5"
                    >
                      Price
                    </label>
                    <input
                      id="item-price-input"
                      type="text"
                      required
                      maxLength={MENU_LIMITS.itemPriceMax}
                      disabled={itemSaving}
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      placeholder="280, ₹50, 190 cup · 280 pot"
                      className="w-full min-h-[44px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 text-[14.5px] text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="item-category-select"
                      className="block text-[13px] font-bold text-[var(--bbw-ink)] mb-1.5"
                    >
                      Category
                    </label>
                    <select
                      id="item-category-select"
                      disabled={itemSaving}
                      value={itemCategoryId}
                      onChange={(e) => setItemCategoryId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3 text-[14px] font-bold text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 cursor-pointer"
                    >
                      {allSectionCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="item-desc-input"
                      className="text-[13px] font-bold text-[var(--bbw-ink)]"
                    >
                      Description (optional)
                    </label>
                    <span className="text-[11.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {itemDescription.length} / {MENU_LIMITS.itemDescriptionMax}
                    </span>
                  </div>
                  <textarea
                    id="item-desc-input"
                    rows={3}
                    maxLength={MENU_LIMITS.itemDescriptionMax}
                    disabled={itemSaving}
                    value={itemDescription}
                    onChange={(e) => setItemDescription(e.target.value)}
                    placeholder="Leave blank to use the category description in the item popup."
                    className="w-full rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 py-2.5 text-[14.5px] text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                  />
                </div>

                {itemError && (
                  <p
                    role="alert"
                    className="m-0 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-3.5 py-2.5 text-[13.5px] text-[#7c2d12]"
                  >
                    {itemError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--bbw-line)]/70">
                  <button
                    type="button"
                    disabled={itemSaving}
                    onClick={() => setItemModal(null)}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={itemSaving}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-55 cursor-pointer"
                  >
                    {itemSaving ? 'Saving…' : 'Save item'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Category Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDeleteCat)}
        title={`Delete “${pendingDeleteCat?.title ?? ''}”?`}
        message={
          pendingCatItemCount > 0
            ? `This category contains ${pendingCatItemCount} ${pendingCatItemCount === 1 ? 'item' : 'items'}. Deleting it will remove the category and all items inside it from the live menu.`
            : 'This will permanently remove the category from the live menu.'
        }
        confirmLabel="Delete category"
        busy={deleting}
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => !deleting && setPendingDeleteCat(null)}
      />

      {/* Delete Item Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDeleteItem)}
        title={`Delete “${pendingDeleteItem?.name ?? ''}”?`}
        message="This will permanently remove the item from the live menu."
        confirmLabel="Delete item"
        busy={deleting}
        onConfirm={handleConfirmDeleteItem}
        onCancel={() => !deleting && setPendingDeleteItem(null)}
      />
    </div>
  );
};
