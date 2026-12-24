import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AUTHORIZED_ADMIN_EMAILS,
  buildItemPhotoDocId,
  buildItemPhotoLookupKey,
  ITEM_PHOTOS_COLLECTION,
  ITEM_PHOTOS_QUERY_LIMIT,
  type ItemPhotoOverrideMapEntry,
  type MenuSection,
  type PhotoFit,
  validateItemPhotoInput,
} from './itemPhotoSchema';

export type ItemPhotoOverridesMap = Record<string, ItemPhotoOverrideMapEntry>;

/**
 * Verifies whether the current signed-in Firebase user has admin rights.
 * Checks the verified bootstrapped admin email first (0 DB reads),
 * then falls back to /admins/{uid} RBAC document lookup.
 */
export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const email = user.email?.toLowerCase() ?? '';
  if (email && AUTHORIZED_ADMIN_EMAILS.includes(email)) return true;

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * One-time bounded catalog fetch of saved item photo overrides.
 * Publicly readable, non-PII, capped at ITEM_PHOTOS_QUERY_LIMIT (200).
 */
export async function fetchItemPhotoOverrides(): Promise<ItemPhotoOverridesMap> {
  const path = ITEM_PHOTOS_COLLECTION;
  try {
    const q = query(collection(db, path), limit(ITEM_PHOTOS_QUERY_LIMIT));
    const snapshot = await getDocs(q);
    const map: ItemPhotoOverridesMap = {};

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const section = data.section === 'food' ? 'food' : data.section === 'drinks' ? 'drinks' : null;
      const categoryId = typeof data.categoryId === 'string' ? data.categoryId : '';
      const itemName = typeof data.itemName === 'string' ? data.itemName : '';
      const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : '';
      const imageAlt = typeof data.imageAlt === 'string' ? data.imageAlt : itemName;
      const imageFit: PhotoFit = data.imageFit === 'contain' ? 'contain' : 'cover';

      if (!section || !categoryId || !itemName || !imageUrl) return;

      const lookupKey = buildItemPhotoLookupKey(section, categoryId, itemName);
      map[lookupKey] = {
        docId: docSnap.id,
        section,
        categoryId,
        itemName,
        imageUrl,
        imageAlt,
        imageFit,
      };
    });

    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Creates or updates a single menu item's photo override in Firestore.
 * Uses strict schema validation synchronized with firestore.rules.
 */
export async function saveItemPhotoOverride(params: {
  section: MenuSection;
  categoryId: string;
  itemName: string;
  imageUrl: string;
  imageAlt: string;
  imageFit: PhotoFit;
  existingDocId?: string | null;
}): Promise<ItemPhotoOverrideMapEntry> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in as an admin before saving.');
  }

  const validationError = validateItemPhotoInput({
    section: params.section,
    categoryId: params.categoryId,
    itemName: params.itemName,
    imageUrl: params.imageUrl,
    imageAlt: params.imageAlt,
    imageFit: params.imageFit,
  });
  if (validationError) {
    throw new Error(validationError);
  }

  const cleanUrl = params.imageUrl.trim();
  const cleanAlt = params.imageAlt.trim() || params.itemName;
  const docId =
    params.existingDocId ||
    buildItemPhotoDocId(params.section, params.categoryId, params.itemName);
  const path = `${ITEM_PHOTOS_COLLECTION}/${docId}`;

  try {
    const docRef = doc(db, ITEM_PHOTOS_COLLECTION, docId);
    if (params.existingDocId) {
      await updateDoc(docRef, {
        imageUrl: cleanUrl,
        imageAlt: cleanAlt,
        imageFit: params.imageFit,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
    } else {
      await setDoc(docRef, {
        section: params.section,
        categoryId: params.categoryId,
        itemName: params.itemName,
        imageUrl: cleanUrl,
        imageAlt: cleanAlt,
        imageFit: params.imageFit,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
    }

    return {
      docId,
      section: params.section,
      categoryId: params.categoryId,
      itemName: params.itemName,
      imageUrl: cleanUrl,
      imageAlt: cleanAlt,
      imageFit: params.imageFit,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      params.existingDocId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

/**
 * Deletes a Firestore photo override so the menu item reverts to its bundled photo
 * or clean cream placeholder.
 */
export async function deleteItemPhotoOverride(docId: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in as an admin before deleting.');
  }
  const path = `${ITEM_PHOTOS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, ITEM_PHOTOS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
