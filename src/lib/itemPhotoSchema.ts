/**
 * Synchronized validation constants & helpers mirroring firebase-blueprint.json
 * and firestore.rules verbatim.
 */

export type MenuSection = 'drinks' | 'food';
export type PhotoFit = 'cover' | 'contain';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'hannanshaikh429@gmail.com';
export const AUTHORIZED_ADMIN_EMAILS: readonly string[] = [
  'hannanshaikh429@gmail.com',
  'brubaabaa@gmail.com',
];
export const ITEM_PHOTOS_COLLECTION = 'item_photos';
export const ITEM_PHOTOS_QUERY_LIMIT = 200;

export const SCHEMA_LIMITS = {
  docIdMax: 128,
  categoryIdMin: 1,
  categoryIdMax: 64,
  itemNameMin: 1,
  itemNameMax: 120,
  imageUrlMin: 1,
  imageUrlMax: 1000,
  imageAltMax: 240,
  updatedByMax: 128,
} as const;

export const SCHEMA_PATTERNS = {
  docId: /^[a-zA-Z0-9_-]+$/,
  categoryId: /^[a-z0-9-]+$/,
  imageUrl: /^(https:\/\/|\/(src\/)?assets\/)[^\s"<>\\]+$/,
} as const;

export interface ItemPhotoOverrideDoc {
  section: MenuSection;
  categoryId: string;
  itemName: string;
  imageUrl: string;
  imageAlt: string;
  imageFit: PhotoFit;
  updatedAt?: unknown;
  updatedBy: string;
}

export interface ItemPhotoOverrideMapEntry {
  docId: string;
  section: MenuSection;
  categoryId: string;
  itemName: string;
  imageUrl: string;
  imageAlt: string;
  imageFit: PhotoFit;
}

/**
 * Deterministic key used to index overrides in memory (matches wheelDrinkItemPhotos convention).
 */
export function buildItemPhotoLookupKey(
  section: MenuSection,
  categoryId: string,
  itemName: string
): string {
  return `${section}::${categoryId}::${itemName}`;
}

/**
 * Deterministic, rules-safe Firestore document ID (ASCII, <= 128 chars, ^[a-zA-Z0-9_-]+$).
 */
export function buildItemPhotoDocId(
  section: MenuSection,
  categoryId: string,
  itemName: string
): string {
  const slugify = (raw: string) =>
    raw
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const s = slugify(section);
  const c = slugify(categoryId);
  const n = slugify(itemName) || 'item';

  // Short stable hash suffix prevents collisions between punctuation-differing names
  let hash = 5381;
  const full = `${section}::${categoryId}::${itemName}`;
  for (let i = 0; i < full.length; i++) {
    hash = ((hash << 5) + hash + full.charCodeAt(i)) >>> 0;
  }
  const suffix = hash.toString(36).slice(0, 5);
  const prefix = `${s}_${c}__`;
  const maxNameLen = Math.max(8, SCHEMA_LIMITS.docIdMax - prefix.length - suffix.length - 1);
  return `${prefix}${n.slice(0, maxNameLen)}_${suffix}`;
}

export function validateItemPhotoInput(input: {
  section: MenuSection;
  categoryId: string;
  itemName: string;
  imageUrl: string;
  imageAlt: string;
  imageFit: PhotoFit;
}): string | null {
  const trimmedUrl = input.imageUrl.trim();
  const trimmedAlt = input.imageAlt.trim();

  if (input.section !== 'drinks' && input.section !== 'food') {
    return 'Invalid menu section.';
  }
  if (
    input.categoryId.length < SCHEMA_LIMITS.categoryIdMin ||
    input.categoryId.length > SCHEMA_LIMITS.categoryIdMax ||
    !SCHEMA_PATTERNS.categoryId.test(input.categoryId)
  ) {
    return 'Invalid category ID.';
  }
  if (
    input.itemName.length < SCHEMA_LIMITS.itemNameMin ||
    input.itemName.length > SCHEMA_LIMITS.itemNameMax
  ) {
    return 'Invalid item name.';
  }
  if (trimmedUrl.length === 0) {
    return 'Please paste an image URL.';
  }
  if (trimmedUrl.length > SCHEMA_LIMITS.imageUrlMax) {
    return `Image URL must be ${SCHEMA_LIMITS.imageUrlMax} characters or fewer.`;
  }
  if (trimmedUrl.startsWith('data:')) {
    return 'Direct file/base64 strings cannot be saved here. Please use an https:// image URL or a /assets/... path.';
  }
  if (trimmedUrl.startsWith('http://')) {
    return 'Please use a secure https:// URL instead of http://.';
  }
  if (!SCHEMA_PATTERNS.imageUrl.test(trimmedUrl)) {
    return 'URL must start with https://, /assets/, or /src/assets/ and contain no spaces.';
  }
  if (trimmedAlt.length > SCHEMA_LIMITS.imageAltMax) {
    return `Alt text must be ${SCHEMA_LIMITS.imageAltMax} characters or fewer.`;
  }
  if (input.imageFit !== 'cover' && input.imageFit !== 'contain') {
    return 'Invalid image fit option.';
  }
  return null;
}
