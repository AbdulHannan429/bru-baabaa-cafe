/**
 * Synchronized menu catalog schema constants & validation helpers mirroring
 * firebase-blueprint.json and firestore.rules verbatim.
 */

import type { MenuSection } from './itemPhotoSchema';

export const CATEGORIES_COLLECTION = 'categories';
export const MENU_ITEMS_COLLECTION = 'menu_items';
export const MENU_QUERY_LIMIT = 200;

export const MENU_LIMITS = {
  docIdMin: 1,
  docIdMax: 128,
  categoryIdMin: 1,
  categoryIdMax: 64,
  categoryTitleMin: 1,
  categoryTitleMax: 80,
  categoryDescriptionMax: 320,
  categoryImageMax: 1000,
  categoryImageAltMax: 240,
  categoryImagePublicIdMax: 200,
  itemNameMin: 1,
  itemNameMax: 120,
  itemDescriptionMax: 400,
  itemPriceMin: 1,
  itemPriceMax: 60,
  photoKeyMax: 220,
  orderMin: 0,
  orderMax: 9999,
} as const;

export const MENU_PATTERNS = {
  docId: /^[a-zA-Z0-9_-]+$/,
  categoryId: /^[a-z0-9-]+$/,
  optionalImageUrl: /^(|(https:\/\/|\/(src\/)?assets\/)[^\s"<>\\]+)$/,
  optionalPublicId: /^[a-zA-Z0-9_\-./]*$/,
} as const;

export interface CategoryRecord {
  id: string;
  section: MenuSection;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  imageUrl?: string;
  imagePublicId?: string;
  order: number;
}

export interface MenuItemRecord {
  id: string;
  section: MenuSection;
  categoryId: string;
  name: string;
  description: string;
  price: string;
  order: number;
  photoKey: string;
}

/**
 * Generates a clean lowercase ASCII category ID slug (^[a-z0-9-]+$, <= 64 chars).
 */
export function buildCategoryIdSlug(
  section: MenuSection,
  title: string,
  existingIds: Set<string>
): string {
  const baseSlug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';

  const prefix = section === 'food' && !baseSlug.startsWith('food-') ? 'food-' : '';
  const maxBase = Math.max(8, MENU_LIMITS.categoryIdMax - prefix.length - 5);
  const candidateBase = `${prefix}${baseSlug.slice(0, maxBase)}`;

  if (!existingIds.has(candidateBase)) {
    return candidateBase;
  }

  let counter = 2;
  while (existingIds.has(`${candidateBase}-${counter}`)) {
    counter += 1;
  }
  return `${candidateBase}-${counter}`;
}

/**
 * Deterministic, collision-safe Firestore document ID for a menu item
 * (matches ^[a-zA-Z0-9_-]+$, <= 128 chars).
 */
export function buildMenuItemDocId(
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

  let hash = 5381;
  const full = `${section}::${categoryId}::${itemName}`;
  for (let i = 0; i < full.length; i++) {
    hash = ((hash << 5) + hash + full.charCodeAt(i)) >>> 0;
  }
  const suffix = hash.toString(36).slice(0, 6);
  const prefix = `mi_${s}_${c}__`;
  const maxNameLen = Math.max(8, MENU_LIMITS.docIdMax - prefix.length - suffix.length - 1);
  return `${prefix}${n.slice(0, maxNameLen)}_${suffix}`;
}

/**
 * Generates a unique ID for a newly added item created via the admin dashboard.
 */
export function buildNewMenuItemDocId(
  section: MenuSection,
  categoryId: string,
  itemName: string,
  existingIds: Set<string>
): string {
  const baseId = buildMenuItemDocId(section, categoryId, itemName);
  if (!existingIds.has(baseId)) {
    return baseId;
  }
  const nonce = Date.now().toString(36).slice(-5);
  const trimmed = baseId.slice(0, MENU_LIMITS.docIdMax - nonce.length - 1);
  return `${trimmed}_${nonce}`;
}

export function validateCategoryInput(input: {
  id: string;
  section: MenuSection;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  imageUrl?: string;
  imagePublicId?: string;
  order: number;
}): string | null {
  const title = input.title.trim();
  const description = input.description.trim();
  const image = input.image.trim();
  const imageAlt = input.imageAlt.trim();
  const imageUrl = (input.imageUrl ?? '').trim();
  const imagePublicId = (input.imagePublicId ?? '').trim();

  if (input.section !== 'drinks' && input.section !== 'food') {
    return 'Invalid menu section.';
  }
  if (
    input.id.length < MENU_LIMITS.categoryIdMin ||
    input.id.length > MENU_LIMITS.categoryIdMax ||
    !MENU_PATTERNS.categoryId.test(input.id)
  ) {
    return 'Category ID may only contain lowercase letters, numbers, and hyphens.';
  }
  if (title.length < MENU_LIMITS.categoryTitleMin) {
    return 'Please enter a category name.';
  }
  if (title.length > MENU_LIMITS.categoryTitleMax) {
    return `Category name must be ${MENU_LIMITS.categoryTitleMax} characters or fewer.`;
  }
  if (description.length > MENU_LIMITS.categoryDescriptionMax) {
    return `Description must be ${MENU_LIMITS.categoryDescriptionMax} characters or fewer.`;
  }
  if (image.length > MENU_LIMITS.categoryImageMax) {
    return `Image URL must be ${MENU_LIMITS.categoryImageMax} characters or fewer.`;
  }
  if (!MENU_PATTERNS.optionalImageUrl.test(image)) {
    return 'Category image URL must start with https://, /assets/, or /src/assets/ (or be left blank).';
  }
  if (imageUrl.length > MENU_LIMITS.categoryImageMax) {
    return `Category image URL must be ${MENU_LIMITS.categoryImageMax} characters or fewer.`;
  }
  if (!MENU_PATTERNS.optionalImageUrl.test(imageUrl)) {
    return 'Category image URL must start with https://, /assets/, or /src/assets/ (or be left blank).';
  }
  if (imagePublicId.length > MENU_LIMITS.categoryImagePublicIdMax) {
    return 'Category image public ID is too long.';
  }
  if (!MENU_PATTERNS.optionalPublicId.test(imagePublicId)) {
    return 'Category image public ID contains invalid characters.';
  }
  if (imageAlt.length > MENU_LIMITS.categoryImageAltMax) {
    return `Image alt text must be ${MENU_LIMITS.categoryImageAltMax} characters or fewer.`;
  }
  if (!Number.isInteger(input.order) || input.order < MENU_LIMITS.orderMin || input.order > MENU_LIMITS.orderMax) {
    return 'Display order must be a whole number between 0 and 9999.';
  }
  return null;
}

export function validateMenuItemInput(input: {
  id?: string;
  section: MenuSection;
  categoryId: string;
  name: string;
  description: string;
  price: string;
  order: number;
  photoKey?: string;
}): string | null {
  const name = input.name.trim();
  const description = input.description.trim();
  const price = input.price.trim();
  const photoKey = (input.photoKey ?? '').trim();

  if (input.id !== undefined) {
    if (
      input.id.length < MENU_LIMITS.docIdMin ||
      input.id.length > MENU_LIMITS.docIdMax ||
      !MENU_PATTERNS.docId.test(input.id)
    ) {
      return 'Invalid item ID.';
    }
  }
  if (input.section !== 'drinks' && input.section !== 'food') {
    return 'Invalid menu section.';
  }
  if (
    input.categoryId.length < MENU_LIMITS.categoryIdMin ||
    input.categoryId.length > MENU_LIMITS.categoryIdMax ||
    !MENU_PATTERNS.categoryId.test(input.categoryId)
  ) {
    return 'Please select a valid category.';
  }
  if (name.length < MENU_LIMITS.itemNameMin) {
    return 'Please enter an item name.';
  }
  if (name.length > MENU_LIMITS.itemNameMax) {
    return `Item name must be ${MENU_LIMITS.itemNameMax} characters or fewer.`;
  }
  if (description.length > MENU_LIMITS.itemDescriptionMax) {
    return `Description must be ${MENU_LIMITS.itemDescriptionMax} characters or fewer.`;
  }
  if (price.length < MENU_LIMITS.itemPriceMin) {
    return 'Please enter a price (for example: 230, ₹50, 190 cup · 280 pot, or tbc).';
  }
  if (price.length > MENU_LIMITS.itemPriceMax) {
    return `Price must be ${MENU_LIMITS.itemPriceMax} characters or fewer.`;
  }
  if (!Number.isInteger(input.order) || input.order < MENU_LIMITS.orderMin || input.order > MENU_LIMITS.orderMax) {
    return 'Display order must be a whole number between 0 and 9999.';
  }
  if (photoKey.length > MENU_LIMITS.photoKeyMax) {
    return 'Photo reference key is too long.';
  }
  return null;
}
