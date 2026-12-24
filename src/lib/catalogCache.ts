import type { ItemPhotoOverridesMap } from './itemPhotoService';
import type { CategoryRecord, MenuItemRecord } from './menuSchema';

const CACHE_KEY = 'bbw_menu_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes stale-while-revalidate window

interface CachedMenuPayload {
  savedAt: number;
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  source: 'firestore' | 'local';
  overrides: ItemPhotoOverridesMap;
}

/**
 * Reads cached menu catalog & photo overrides from localStorage for instant
 * repeat loads while fresh Firestore data syncs quietly in the background.
 */
export function readMenuCache(): {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  source: 'firestore' | 'local';
  overrides: ItemPhotoOverridesMap;
  isFresh: boolean;
} | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedMenuPayload>;
    if (
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.items) ||
      parsed.categories.length === 0 ||
      !parsed.overrides ||
      typeof parsed.overrides !== 'object' ||
      Array.isArray(parsed.overrides)
    ) {
      return null;
    }

    const isSafeUrl = (u: unknown): boolean =>
      typeof u === 'string' &&
      (u === '' || /^(https:\/\/|\/(src\/)?assets\/)[^\s"<>\\]+$/.test(u));

    const safeCategories = parsed.categories
      .filter(
        (c): c is CategoryRecord =>
          Boolean(c) &&
          typeof c === 'object' &&
          typeof c.id === 'string' &&
          (c.section === 'drinks' || c.section === 'food') &&
          typeof c.title === 'string' &&
          typeof c.description === 'string' &&
          typeof c.order === 'number'
      )
      .map((c) => ({
        ...c,
        image: isSafeUrl(c.image) ? c.image : '',
        imageUrl: isSafeUrl(c.imageUrl ?? '') ? (c.imageUrl ?? '') : '',
      }));

    if (safeCategories.length === 0) return null;

    const safeItems = parsed.items.filter(
      (i): i is MenuItemRecord =>
        Boolean(i) &&
        typeof i === 'object' &&
        typeof i.id === 'string' &&
        typeof i.categoryId === 'string' &&
        (i.section === 'drinks' || i.section === 'food') &&
        typeof i.name === 'string' &&
        typeof i.price === 'string'
    );

    const safeOverrides: ItemPhotoOverridesMap = {};
    for (const [k, v] of Object.entries(parsed.overrides)) {
      if (
        v &&
        typeof v === 'object' &&
        typeof v.imageUrl === 'string' &&
        v.imageUrl !== '' &&
        isSafeUrl(v.imageUrl) &&
        (v.section === 'drinks' || v.section === 'food')
      ) {
        safeOverrides[k] = v;
      }
    }

    return {
      categories: safeCategories,
      items: safeItems,
      source: parsed.source === 'firestore' ? 'firestore' : 'local',
      overrides: safeOverrides,
      isFresh: Date.now() - parsed.savedAt < CACHE_TTL_MS,
    };
  } catch {
    return null;
  }
}

export function writeMenuCache(payload: {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  source: 'firestore' | 'local';
  overrides: ItemPhotoOverridesMap;
}): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const record: CachedMenuPayload = {
      savedAt: Date.now(),
      categories: payload.categories,
      items: payload.items,
      source: payload.source,
      overrides: payload.overrides,
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota or private-browsing exceptions cleanly
  }
}

export function clearMenuCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore
  }
}
