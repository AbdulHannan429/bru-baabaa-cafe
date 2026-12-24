import { WHEEL_CATEGORIES } from '../data/wheelDrinkMenu';
import { DRINK_ITEM_PHOTOS } from '../data/wheelDrinkItemPhotos';
import { FOOD_WHEEL_CATEGORIES } from '../data/wheelFoodMenu';
import {
  buildItemPhotoLookupKey,
  type ItemPhotoOverrideMapEntry,
  type MenuSection,
  type PhotoFit,
} from './itemPhotoSchema';
import type { ItemPhotoOverridesMap } from './itemPhotoService';

export interface ResolvedPhoto {
  src: string;
  alt: string;
  fit: PhotoFit;
  sourceKind: 'saved' | 'bundled';
  override: ItemPhotoOverrideMapEntry | null;
}

export interface BundledPhotoEntry {
  src: string;
  alt: string;
  fit: PhotoFit;
}

// Fast lookup maps built once from local menu files (safe fallback & photo continuity)
const LOCAL_CATEGORY_IMAGE_MAP: Record<string, { image: string | null; imageAlt: string }> = {};
const LOCAL_FOOD_ITEM_PHOTO_MAP: Record<string, BundledPhotoEntry> = {};

for (const cat of WHEEL_CATEGORIES) {
  LOCAL_CATEGORY_IMAGE_MAP[cat.id] = {
    image: cat.image,
    imageAlt: cat.imageAlt,
  };
}

for (const cat of FOOD_WHEEL_CATEGORIES) {
  LOCAL_CATEGORY_IMAGE_MAP[cat.id] = {
    image: cat.image,
    imageAlt: cat.imageAlt,
  };
  for (const item of cat.items) {
    if (item.image) {
      const key = buildItemPhotoLookupKey('food', cat.id, item.name);
      LOCAL_FOOD_ITEM_PHOTO_MAP[key] = {
        src: item.image,
        alt: item.imageAlt ?? item.name,
        fit: 'cover',
      };
    }
  }
}

/**
 * Returns the category wheel/stage image.
 * Precedence: Firestore custom `imageUrl` -> category `image` -> bundled default category image -> null (fallback card).
 * Never uses individual item photos as category images.
 */
export function resolveCategoryImage(
  categoryId: string,
  image: string | null | undefined,
  imageAlt: string | null | undefined,
  imageUrl?: string | null
): { image: string | null; imageAlt: string; sourceKind: 'custom' | 'default' | 'none' } {
  const cleanCustomUrl = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  const cleanImage = typeof image === 'string' ? image.trim() : '';
  const cleanAlt = typeof imageAlt === 'string' ? imageAlt.trim() : '';
  if (cleanCustomUrl) {
    return { image: cleanCustomUrl, imageAlt: cleanAlt, sourceKind: 'custom' };
  }
  if (cleanImage) {
    return { image: cleanImage, imageAlt: cleanAlt, sourceKind: 'default' };
  }
  const fallback = LOCAL_CATEGORY_IMAGE_MAP[categoryId];
  if (fallback?.image) {
    return {
      image: fallback.image,
      imageAlt: cleanAlt || fallback.imageAlt,
      sourceKind: 'default',
    };
  }
  return { image: null, imageAlt: cleanAlt, sourceKind: 'none' };
}

/**
 * Returns a menu item's bundled unique photo (never reuses category or other items' photos).
 * Checks both the current (section, categoryId, itemName) key and any legacy photoKey.
 */
export function resolveBundledItemPhoto(params: {
  section: MenuSection;
  categoryId: string;
  itemName: string;
  photoKey?: string;
}): BundledPhotoEntry | null {
  const currentKey = buildItemPhotoLookupKey(
    params.section,
    params.categoryId,
    params.itemName
  );
  const candidateKeys = [currentKey];
  if (params.photoKey && params.photoKey !== currentKey) {
    candidateKeys.push(params.photoKey);
  }

  for (const key of candidateKeys) {
    if (params.section === 'drinks') {
      // DRINK_ITEM_PHOTOS uses `${categoryId}::${itemName}` without the `drinks::` prefix
      const drinkKey = key.startsWith('drinks::') ? key.slice('drinks::'.length) : key;
      const entry = DRINK_ITEM_PHOTOS[drinkKey];
      if (entry) {
        return {
          src: entry.src,
          alt: entry.alt,
          fit: entry.fit ?? 'cover',
        };
      }
    } else {
      const foodEntry = LOCAL_FOOD_ITEM_PHOTO_MAP[key];
      if (foodEntry) {
        return foodEntry;
      }
    }
  }

  return null;
}

/**
 * Finds the Firestore item_photos override for an item, honoring legacy photoKey
 * so uploaded Cloudinary images stay attached even after renaming or moving an item.
 */
export function findItemPhotoOverride(
  params: {
    section: MenuSection;
    categoryId: string;
    itemName: string;
    photoKey?: string;
  },
  overrides: ItemPhotoOverridesMap
): ItemPhotoOverrideMapEntry | null {
  const currentKey = buildItemPhotoLookupKey(
    params.section,
    params.categoryId,
    params.itemName
  );
  if (overrides[currentKey]) {
    return overrides[currentKey];
  }
  if (params.photoKey && overrides[params.photoKey]) {
    return overrides[params.photoKey];
  }
  return null;
}

/**
 * Resolves the effective photo to render for an individual menu item.
 * Precedence: Firestore Cloudinary override -> bundled unique photo -> null (placeholder).
 */
export function resolveEffectiveItemPhoto(
  params: {
    section: MenuSection;
    categoryId: string;
    itemName: string;
    photoKey?: string;
  },
  overrides: ItemPhotoOverridesMap
): ResolvedPhoto | null {
  const override = findItemPhotoOverride(params, overrides);
  if (override) {
    return {
      src: override.imageUrl,
      alt: override.imageAlt || params.itemName,
      fit: override.imageFit,
      sourceKind: 'saved',
      override,
    };
  }

  const bundled = resolveBundledItemPhoto(params);
  if (bundled) {
    return {
      src: bundled.src,
      alt: bundled.alt,
      fit: bundled.fit,
      sourceKind: 'bundled',
      override: null,
    };
  }

  return null;
}
