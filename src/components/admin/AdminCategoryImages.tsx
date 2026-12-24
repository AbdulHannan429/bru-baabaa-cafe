import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Image as ImageIcon,
  Trash2,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  formatFileSize,
  uploadImageToCloudinary,
  validateImageFile,
} from '../../lib/cloudinaryUpload';
import { getOptimizedImageUrl } from '../../lib/imageOptimizer';
import type { CategoryRecord } from '../../lib/menuSchema';
import { removeCategoryImage, saveCategoryImage } from '../../lib/menuService';
import { resolveCategoryImage } from '../../lib/photoResolver';

interface AdminCategoryImagesProps {
  categories: CategoryRecord[];
  catalogSource: 'firestore' | 'local';
  onCategoryImageUpdated: (
    categoryId: string,
    imageUrl: string,
    imagePublicId: string
  ) => void;
  onCatalogRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

interface RowUploadState {
  status: 'idle' | 'uploading' | 'saving' | 'removing' | 'success' | 'error';
  progress: number;
  message: string | null;
}

const ACCEPT_ATTR = [
  ...ALLOWED_IMAGE_EXTENSIONS,
  ...ALLOWED_IMAGE_MIME_TYPES,
].join(',');

export const AdminCategoryImages: React.FC<AdminCategoryImagesProps> = ({
  categories,
  catalogSource,
  onCategoryImageUpdated,
  onCatalogRefresh,
  onNotify,
}) => {
  const [rowStates, setRowStates] = useState<Record<string, RowUploadState>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [pendingCategory, setPendingCategory] = useState<CategoryRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const drinkCategories = categories.filter((c) => c.section === 'drinks');
  const foodCategories = categories.filter((c) => c.section === 'food');

  const updateRowState = (categoryId: string, next: RowUploadState) => {
    setRowStates((prev) => ({ ...prev, [categoryId]: next }));
  };

  const triggerFilePicker = (category: CategoryRecord) => {
    setPendingCategory(category);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetCategory = pendingCategory;
    e.target.value = '';
    setPendingCategory(null);

    if (!file || !targetCategory) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      updateRowState(targetCategory.id, {
        status: 'error',
        progress: 0,
        message: validationError,
      });
      onNotify(validationError, 'error');
      return;
    }

    updateRowState(targetCategory.id, {
      status: 'uploading',
      progress: 0,
      message: `Uploading ${file.name} (${formatFileSize(file.size)})…`,
    });

    try {
      const uploadResult = await uploadImageToCloudinary(file, {
        onProgress: (percent) => {
          updateRowState(targetCategory.id, {
            status: 'uploading',
            progress: percent,
            message: `Uploading to Cloudinary… ${percent}%`,
          });
        },
      });

      updateRowState(targetCategory.id, {
        status: 'saving',
        progress: 100,
        message: 'Saving to Firestore…',
      });

      const saved = await saveCategoryImage({
        category: targetCategory,
        imageUrl: uploadResult.secureUrl,
        imagePublicId: uploadResult.publicId ?? '',
      });

      setFailedImages((prev) => {
        const next = { ...prev };
        delete next[targetCategory.id];
        return next;
      });
      onCategoryImageUpdated(
        targetCategory.id,
        saved.imageUrl,
        saved.imagePublicId
      );
      void onCatalogRefresh();

      updateRowState(targetCategory.id, {
        status: 'success',
        progress: 100,
        message: 'Category image saved and live on the menu.',
      });
      onNotify(`Updated image for ${targetCategory.title}.`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not upload category image. Please try again.';
      updateRowState(targetCategory.id, {
        status: 'error',
        progress: 0,
        message: msg,
      });
      onNotify(msg, 'error');
    }
  };

  const handleRemoveImage = async (category: CategoryRecord) => {
    updateRowState(category.id, {
      status: 'removing',
      progress: 0,
      message: 'Removing custom image…',
    });

    try {
      await removeCategoryImage(category);
      setFailedImages((prev) => {
        const next = { ...prev };
        delete next[category.id];
        return next;
      });
      onCategoryImageUpdated(category.id, '', '');
      void onCatalogRefresh();

      updateRowState(category.id, {
        status: 'success',
        progress: 0,
        message: 'Custom image removed. Showing default / fallback card.',
      });
      onNotify(`Reset image for ${category.title}.`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not remove category image. Please try again.';
      updateRowState(category.id, {
        status: 'error',
        progress: 0,
        message: msg,
      });
      onNotify(msg, 'error');
    }
  };

  const renderSection = (
    title: string,
    sectionCategories: CategoryRecord[],
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  ) => (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex items-center gap-2 border-b border-[var(--bbw-line)] pb-2">
        <Icon
          className="h-4.5 w-4.5 text-[var(--bbw-caramel)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <h2 className="font-playfair m-0 text-[22px] font-bold text-[var(--bbw-ink)]">
          {title}
        </h2>
        <span className="ml-auto text-[12.5px] font-bold text-[var(--bbw-cocoa)] tabular-nums">
          {sectionCategories.length} categories
        </span>
      </div>

      {sectionCategories.length === 0 ? (
        <p className="rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50 px-4 py-5 text-[14px] text-[var(--bbw-cocoa)]">
          No categories found in this section.
        </p>
      ) : (
        <ul className="m-0 flex flex-col gap-2.5 p-0 list-none">
          {sectionCategories.map((cat) => {
            const resolved = resolveCategoryImage(
              cat.id,
              cat.image,
              cat.imageAlt,
              cat.imageUrl
            );
            const displaySrc = getOptimizedImageUrl(resolved.image, 'wheel');
            const showImg = Boolean(displaySrc && !failedImages[cat.id]);
            const hasCustomUrl = Boolean(cat.imageUrl?.trim());
            const state = rowStates[cat.id] ?? {
              status: 'idle',
              progress: 0,
              message: null,
            };
            const isBusy =
              state.status === 'uploading' ||
              state.status === 'saving' ||
              state.status === 'removing';

            return (
              <li
                key={cat.id}
                className="flex flex-col gap-3 rounded-2xl border border-[var(--bbw-line)] bg-white p-3.5 sm:p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                  {/* Live category thumbnail */}
                  <div
                    className={`h-18 w-18 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
                      cat.section === 'drinks'
                        ? 'bg-white p-1'
                        : 'bg-[var(--bbw-soft)]'
                    } flex items-center justify-center`}
                  >
                    {showImg && displaySrc ? (
                      <img
                        src={displaySrc}
                        alt={resolved.imageAlt || cat.title}
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [cat.id]: true,
                          }))
                        }
                        className={`block h-full w-full ${
                          cat.section === 'drinks'
                            ? 'object-contain'
                            : 'object-cover'
                        }`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="font-playfair text-[30px] font-bold leading-none text-[var(--bbw-caramel)]"
                      >
                        {cat.title.charAt(0) || '+'}
                      </span>
                    )}
                  </div>

                  {/* Category name & image source label */}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-playfair m-0 text-[19px] font-bold leading-tight text-[var(--bbw-ink)]">
                      {cat.title}
                    </h3>
                    <p className="m-0 mt-1 text-[13px] text-[var(--bbw-cocoa)]">
                      {hasCustomUrl
                        ? 'Custom uploaded photo (Cloudinary)'
                        : resolved.sourceKind === 'default'
                          ? 'Default category photo'
                          : 'No image — showing fallback card'}
                    </p>
                  </div>

                  {/* Upload / Replace + Remove actions (no reordering) */}
                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => triggerFilePicker(cat)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--bbw-ink)] px-4 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {state.status === 'uploading'
                          ? `Uploading ${state.progress}%`
                          : state.status === 'saving'
                            ? 'Saving…'
                            : 'Upload / Replace image'}
                      </span>
                    </button>

                    {hasCustomUrl && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveImage(cat)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--bbw-line)] bg-white px-3.5 text-[13px] font-bold text-[#7c2d12] transition-colors hover:border-[#c67b63] hover:bg-[#fdf2ee] disabled:opacity-55 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar while uploading */}
                {(state.status === 'uploading' || state.status === 'saving') && (
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={state.progress}
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--bbw-soft)] border border-[var(--bbw-line)]"
                  >
                    <div
                      className="h-full bg-[var(--bbw-caramel)] transition-[width] duration-150"
                      style={{ width: `${Math.max(4, state.progress)}%` }}
                    />
                  </div>
                )}

                {/* Inline feedback message */}
                {state.message && (
                  <p
                    role={state.status === 'error' ? 'alert' : 'status'}
                    className={`m-0 flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] ${
                      state.status === 'error'
                        ? 'border border-[#c67b63]/45 bg-[#fdf2ee] text-[#7c2d12]'
                        : state.status === 'success'
                          ? 'border border-[#6e8f65]/40 bg-[#f2f7f0] text-[#2f5228]'
                          : 'bg-[var(--bbw-soft)] text-[var(--bbw-cocoa)]'
                    }`}
                  >
                    {state.status === 'success' && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{state.message}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-6">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="border-b border-[var(--bbw-line)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-playfair m-0 text-[32px] sm:text-[36px] font-bold leading-[1.1] text-[var(--bbw-ink)]">
            Category Images
          </h1>
          <p className="mt-1.5 mb-0 text-[15px] text-[var(--bbw-cocoa)]">
            Upload or replace the image shown on the 3D category wheel and the large active-category stage. Accepts JPG, JPEG, PNG, or WebP up to 10 MB.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-3.5 py-2 text-[12.5px] font-bold text-[var(--bbw-cocoa)] shrink-0">
          <ImageIcon className="h-3.5 w-3.5 text-[var(--bbw-caramel)]" aria-hidden="true" />
          <span className="tabular-nums">
            {categories.filter((c) => Boolean(c.imageUrl?.trim())).length} custom · {categories.length} total
          </span>
        </div>
      </div>

      {catalogSource === 'local' && (
        <p className="m-0 rounded-xl border border-[var(--bbw-caramel)]/40 bg-[var(--bbw-soft)] px-4 py-3 text-[13.5px] text-[var(--bbw-ink)]">
          Showing built-in category defaults. Uploading an image will save it directly to Firestore so the live menu displays it immediately.
        </p>
      )}

      {renderSection('Drink Categories', drinkCategories, Coffee)}
      {renderSection('Food Categories', foodCategories, UtensilsCrossed)}
    </div>
  );
};
