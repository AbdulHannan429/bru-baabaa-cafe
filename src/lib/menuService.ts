import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { WHEEL_CATEGORIES } from '../data/wheelDrinkMenu';
import { FOOD_WHEEL_CATEGORIES } from '../data/wheelFoodMenu';
import {
  buildItemPhotoLookupKey,
  type MenuSection,
} from './itemPhotoSchema';
import {
  buildCategoryIdSlug,
  buildMenuItemDocId,
  buildNewMenuItemDocId,
  CATEGORIES_COLLECTION,
  type CategoryRecord,
  MENU_ITEMS_COLLECTION,
  MENU_LIMITS,
  MENU_PATTERNS,
  MENU_QUERY_LIMIT,
  type MenuItemRecord,
  validateCategoryInput,
  validateMenuItemInput,
} from './menuSchema';

export interface MenuCatalogSnapshot {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  source: 'firestore' | 'local';
}

export interface MigrationResult {
  categoriesAdded: number;
  categoriesSkipped: number;
  itemsAdded: number;
  itemsSkipped: number;
  totalLocalCategories: number;
  totalLocalItems: number;
}

function requireAdminUser() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as an admin before making changes.');
  }
  return user;
}

function sortCategories(list: CategoryRecord[]): CategoryRecord[] {
  return [...list].sort((a, b) => {
    if (a.section !== b.section) return a.section === 'drinks' ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.title.localeCompare(b.title);
  });
}

function sortMenuItems(list: MenuItemRecord[]): MenuItemRecord[] {
  return [...list].sort((a, b) => {
    if (a.section !== b.section) return a.section === 'drinks' ? -1 : 1;
    if (a.categoryId !== b.categoryId) return a.categoryId.localeCompare(b.categoryId);
    if (a.order !== b.order) return a.order - b.order;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Builds the canonical snapshot from the bundled TypeScript menu files.
 * Used both as the safe offline/pre-migration fallback and as the idempotent migration source.
 */
export function buildLocalMenuSnapshot(): {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
} {
  const categories: CategoryRecord[] = [];
  const items: MenuItemRecord[] = [];

  WHEEL_CATEGORIES.forEach((cat, catIdx) => {
    categories.push({
      id: cat.id,
      section: 'drinks',
      title: cat.title,
      description: cat.description,
      image: cat.image ?? '',
      imageAlt: cat.imageAlt ?? '',
      order: catIdx,
    });
    cat.items.forEach((item, itemIdx) => {
      items.push({
        id: buildMenuItemDocId('drinks', cat.id, item.name),
        section: 'drinks',
        categoryId: cat.id,
        name: item.name,
        description: '',
        price: item.price,
        order: itemIdx,
        photoKey: buildItemPhotoLookupKey('drinks', cat.id, item.name),
      });
    });
  });

  FOOD_WHEEL_CATEGORIES.forEach((cat, catIdx) => {
    categories.push({
      id: cat.id,
      section: 'food',
      title: cat.title,
      description: cat.description,
      image: cat.image ?? '',
      imageAlt: cat.imageAlt ?? '',
      order: catIdx,
    });
    cat.items.forEach((item, itemIdx) => {
      items.push({
        id: buildMenuItemDocId('food', cat.id, item.name),
        section: 'food',
        categoryId: cat.id,
        name: item.name,
        description: '',
        price: item.price,
        order: itemIdx,
        photoKey: buildItemPhotoLookupKey('food', cat.id, item.name),
      });
    });
  });

  return { categories, items };
}

/**
 * One-time bounded fetch of editable categories and menu items from Firestore.
 * Falls back cleanly to local TypeScript menu data if Firestore has not been migrated yet.
 */
export async function fetchMenuCatalog(): Promise<MenuCatalogSnapshot> {
  try {
    const [catSnap, itemSnap] = await Promise.all([
      getDocs(query(collection(db, CATEGORIES_COLLECTION), limit(MENU_QUERY_LIMIT))),
      getDocs(query(collection(db, MENU_ITEMS_COLLECTION), limit(MENU_QUERY_LIMIT))),
    ]);

    if (catSnap.empty) {
      const local = buildLocalMenuSnapshot();
      return {
        categories: sortCategories(local.categories),
        items: sortMenuItems(local.items),
        source: 'local',
      };
    }

    const categories: CategoryRecord[] = [];
    catSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const section: MenuSection | null =
        d.section === 'drinks' ? 'drinks' : d.section === 'food' ? 'food' : null;
      const title = typeof d.title === 'string' ? d.title : '';
      if (!section || !title) return;

      categories.push({
        id: docSnap.id,
        section,
        title,
        description: typeof d.description === 'string' ? d.description : '',
        image: typeof d.image === 'string' ? d.image : '',
        imageAlt: typeof d.imageAlt === 'string' ? d.imageAlt : '',
        imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
        imagePublicId: typeof d.imagePublicId === 'string' ? d.imagePublicId : '',
        order: typeof d.order === 'number' && Number.isFinite(d.order) ? d.order : 0,
      });
    });

    const items: MenuItemRecord[] = [];
    itemSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const section: MenuSection | null =
        d.section === 'drinks' ? 'drinks' : d.section === 'food' ? 'food' : null;
      const categoryId = typeof d.categoryId === 'string' ? d.categoryId : '';
      const name = typeof d.name === 'string' ? d.name : '';
      const price = typeof d.price === 'string' ? d.price : '';
      if (!section || !categoryId || !name || !price) return;

      items.push({
        id: docSnap.id,
        section,
        categoryId,
        name,
        description: typeof d.description === 'string' ? d.description : '',
        price,
        order: typeof d.order === 'number' && Number.isFinite(d.order) ? d.order : 0,
        photoKey: typeof d.photoKey === 'string' ? d.photoKey : '',
      });
    });

    if (categories.length === 0) {
      const local = buildLocalMenuSnapshot();
      return {
        categories: sortCategories(local.categories),
        items: sortMenuItems(local.items),
        source: 'local',
      };
    }

    return {
      categories: sortCategories(categories),
      items: sortMenuItems(items),
      source: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${CATEGORIES_COLLECTION},${MENU_ITEMS_COLLECTION}`);
  }
}

/**
 * Idempotently migrates all local categories (21) and menu items (120) to Firestore.
 * Uses deterministic document IDs and skips existing documents so duplicates are impossible.
 */
export async function migrateLocalMenuToFirestore(): Promise<MigrationResult> {
  const user = requireAdminUser();
  const local = buildLocalMenuSnapshot();

  try {
    const [existingCatSnap, existingItemSnap] = await Promise.all([
      getDocs(query(collection(db, CATEGORIES_COLLECTION), limit(MENU_QUERY_LIMIT))),
      getDocs(query(collection(db, MENU_ITEMS_COLLECTION), limit(MENU_QUERY_LIMIT))),
    ]);

    const existingCatIds = new Set<string>();
    existingCatSnap.forEach((d) => existingCatIds.add(d.id));

    const existingItemIds = new Set<string>();
    existingItemSnap.forEach((d) => existingItemIds.add(d.id));

    const missingCategories = local.categories.filter((c) => !existingCatIds.has(c.id));
    const missingItems = local.items.filter((i) => !existingItemIds.has(i.id));

    if (missingCategories.length === 0 && missingItems.length === 0) {
      return {
        categoriesAdded: 0,
        categoriesSkipped: local.categories.length,
        itemsAdded: 0,
        itemsSkipped: local.items.length,
        totalLocalCategories: local.categories.length,
        totalLocalItems: local.items.length,
      };
    }

    // Firestore writeBatch limit is 500 ops; 21 + 120 = 141 ops fits safely in a single atomic batch
    // (chunked defensively in case the menu grows beyond 400 records).
    const ops: Array<{ refPath: string; id: string; payload: Record<string, unknown> }> = [];

    for (const cat of missingCategories) {
      const err = validateCategoryInput(cat);
      if (err) throw new Error(`Migration validation failed for category "${cat.title}": ${err}`);
      ops.push({
        refPath: CATEGORIES_COLLECTION,
        id: cat.id,
        payload: {
          section: cat.section,
          title: cat.title.trim(),
          description: cat.description.trim(),
          image: cat.image.trim(),
          imageAlt: cat.imageAlt.trim(),
          order: cat.order,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        },
      });
    }

    for (const item of missingItems) {
      const err = validateMenuItemInput(item);
      if (err) throw new Error(`Migration validation failed for item "${item.name}": ${err}`);
      ops.push({
        refPath: MENU_ITEMS_COLLECTION,
        id: item.id,
        payload: {
          section: item.section,
          categoryId: item.categoryId,
          name: item.name.trim(),
          description: item.description.trim(),
          price: item.price.trim(),
          order: item.order,
          photoKey: item.photoKey,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        },
      });
    }

    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + CHUNK_SIZE)) {
        batch.set(doc(db, op.refPath, op.id), op.payload);
      }
      await batch.commit();
    }

    return {
      categoriesAdded: missingCategories.length,
      categoriesSkipped: local.categories.length - missingCategories.length,
      itemsAdded: missingItems.length,
      itemsSkipped: local.items.length - missingItems.length,
      totalLocalCategories: local.categories.length,
      totalLocalItems: local.items.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${CATEGORIES_COLLECTION},${MENU_ITEMS_COLLECTION}`);
  }
}

export async function createCategory(params: {
  section: MenuSection;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  order: number;
  existingIds: Set<string>;
}): Promise<CategoryRecord> {
  const user = requireAdminUser();
  const id = buildCategoryIdSlug(params.section, params.title, params.existingIds);
  const record: CategoryRecord = {
    id,
    section: params.section,
    title: params.title.trim(),
    description: params.description.trim(),
    image: (params.image ?? '').trim(),
    imageAlt: (params.imageAlt ?? '').trim(),
    order: params.order,
  };

  const err = validateCategoryInput(record);
  if (err) throw new Error(err);

  const path = `${CATEGORIES_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, CATEGORIES_COLLECTION, id), {
      section: record.section,
      title: record.title,
      description: record.description,
      image: record.image,
      imageAlt: record.imageAlt,
      order: record.order,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(params: {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  order: number;
  section: MenuSection;
}): Promise<CategoryRecord> {
  const user = requireAdminUser();
  const record: CategoryRecord = {
    id: params.id,
    section: params.section,
    title: params.title.trim(),
    description: params.description.trim(),
    image: params.image.trim(),
    imageAlt: params.imageAlt.trim(),
    order: params.order,
  };

  const err = validateCategoryInput(record);
  if (err) throw new Error(err);

  const path = `${CATEGORIES_COLLECTION}/${params.id}`;
  try {
    await updateDoc(doc(db, CATEGORIES_COLLECTION, params.id), {
      title: record.title,
      description: record.description,
      image: record.image,
      imageAlt: record.imageAlt,
      order: record.order,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Updates only the category's custom imageUrl (and optional Cloudinary imagePublicId)
 * in Firestore /categories/{categoryId}, without touching order, title, description, or items.
 */
export async function saveCategoryImage(params: {
  category: CategoryRecord;
  imageUrl: string;
  imagePublicId?: string;
}): Promise<{ imageUrl: string; imagePublicId: string }> {
  const user = requireAdminUser();
  const cleanUrl = params.imageUrl.trim();
  const cleanPublicId = (params.imagePublicId ?? '').trim();

  if (cleanUrl.length > MENU_LIMITS.categoryImageMax || !MENU_PATTERNS.optionalImageUrl.test(cleanUrl)) {
    throw new Error('Category image URL must start with https://, /assets/, or /src/assets/ and contain no spaces.');
  }
  if (
    cleanPublicId.length > MENU_LIMITS.categoryImagePublicIdMax ||
    !MENU_PATTERNS.optionalPublicId.test(cleanPublicId)
  ) {
    throw new Error('Cloudinary public ID is invalid.');
  }

  const path = `${CATEGORIES_COLLECTION}/${params.category.id}`;
  try {
    await setDoc(
      doc(db, CATEGORIES_COLLECTION, params.category.id),
      {
        section: params.category.section,
        title: params.category.title.trim(),
        description: params.category.description.trim(),
        image: params.category.image.trim(),
        imageAlt: params.category.imageAlt.trim() || params.category.title.trim(),
        imageUrl: cleanUrl,
        imagePublicId: cleanPublicId,
        order: params.category.order,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      },
      { merge: true }
    );
    return { imageUrl: cleanUrl, imagePublicId: cleanPublicId };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Removes a custom uploaded category image by clearing imageUrl and imagePublicId.
 * Preserves the original default asset path in `image` (or shows a placeholder if none exists).
 */
export async function removeCategoryImage(category: CategoryRecord): Promise<void> {
  await saveCategoryImage({
    category,
    imageUrl: '',
    imagePublicId: '',
  });
}

/**
 * Deletes a category and optionally all items belonging to it in a single atomic batch.
 */
export async function deleteCategoryWithItems(
  categoryId: string,
  itemIdsInCategory: string[]
): Promise<void> {
  requireAdminUser();
  const path = `${CATEGORIES_COLLECTION}/${categoryId}`;
  try {
    if (itemIdsInCategory.length === 0) {
      await deleteDoc(doc(db, CATEGORIES_COLLECTION, categoryId));
      return;
    }

    const batch = writeBatch(db);
    for (const itemId of itemIdsInCategory) {
      batch.delete(doc(db, MENU_ITEMS_COLLECTION, itemId));
    }
    batch.delete(doc(db, CATEGORIES_COLLECTION, categoryId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Persists new display order for a list of categories in one batch write.
 */
export async function reorderCategories(
  orderedCategories: Array<{ id: string; order: number }>
): Promise<void> {
  const user = requireAdminUser();
  try {
    const batch = writeBatch(db);
    for (const entry of orderedCategories) {
      batch.update(doc(db, CATEGORIES_COLLECTION, entry.id), {
        order: entry.order,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, CATEGORIES_COLLECTION);
  }
}

export async function createMenuItem(params: {
  section: MenuSection;
  categoryId: string;
  name: string;
  description: string;
  price: string;
  order: number;
  existingIds: Set<string>;
}): Promise<MenuItemRecord> {
  const user = requireAdminUser();
  const cleanName = params.name.trim();
  const id = buildNewMenuItemDocId(
    params.section,
    params.categoryId,
    cleanName,
    params.existingIds
  );
  const record: MenuItemRecord = {
    id,
    section: params.section,
    categoryId: params.categoryId,
    name: cleanName,
    description: params.description.trim(),
    price: params.price.trim(),
    order: params.order,
    photoKey: buildItemPhotoLookupKey(params.section, params.categoryId, cleanName),
  };

  const err = validateMenuItemInput(record);
  if (err) throw new Error(err);

  const path = `${MENU_ITEMS_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, MENU_ITEMS_COLLECTION, id), {
      section: record.section,
      categoryId: record.categoryId,
      name: record.name,
      description: record.description,
      price: record.price,
      order: record.order,
      photoKey: record.photoKey,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMenuItem(params: {
  id: string;
  section: MenuSection;
  categoryId: string;
  name: string;
  description: string;
  price: string;
  order: number;
  photoKey: string;
}): Promise<MenuItemRecord> {
  const user = requireAdminUser();
  const record: MenuItemRecord = {
    id: params.id,
    section: params.section,
    categoryId: params.categoryId,
    name: params.name.trim(),
    description: params.description.trim(),
    price: params.price.trim(),
    order: params.order,
    photoKey: params.photoKey,
  };

  const err = validateMenuItemInput(record);
  if (err) throw new Error(err);

  const path = `${MENU_ITEMS_COLLECTION}/${params.id}`;
  try {
    await updateDoc(doc(db, MENU_ITEMS_COLLECTION, params.id), {
      categoryId: record.categoryId,
      name: record.name,
      description: record.description,
      price: record.price,
      order: record.order,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  requireAdminUser();
  const path = `${MENU_ITEMS_COLLECTION}/${itemId}`;
  try {
    await deleteDoc(doc(db, MENU_ITEMS_COLLECTION, itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Persists new display order for a list of menu items in one batch write.
 */
export async function reorderMenuItems(
  orderedItems: Array<{ id: string; order: number }>
): Promise<void> {
  const user = requireAdminUser();
  try {
    const batch = writeBatch(db);
    for (const entry of orderedItems) {
      batch.update(doc(db, MENU_ITEMS_COLLECTION, entry.id), {
        order: entry.order,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, MENU_ITEMS_COLLECTION);
  }
}
