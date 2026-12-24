import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatFileSize,
  uploadImageToCloudinary,
  validateImageFile,
} from '../../lib/cloudinaryUpload';
import {
  buildItemPhotoLookupKey,
  type ItemPhotoOverrideMapEntry,
  type MenuSection,
  type PhotoFit,
  SCHEMA_LIMITS,
} from '../../lib/itemPhotoSchema';
import {
  type ItemPhotoOverridesMap,
  saveItemPhotoOverride,
} from '../../lib/itemPhotoService';
import type { CategoryRecord, MenuItemRecord } from '../../lib/menuSchema';

interface AdminBulkPhotoUploaderProps {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  overrides: ItemPhotoOverridesMap;
  onOverrideSaved: (lookupKey: string, entry: ItemPhotoOverrideMapEntry) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

interface QueuedUploadItem {
  queueId: string;
  file: File;
  previewUrl: string;
  assignedItemId: string; // '' until explicitly selected by admin (never auto-assigned!)
  imageFit: PhotoFit;
  imageAlt: string;
  progress: number;
  status: 'idle' | 'uploading' | 'saving' | 'saved' | 'error';
  errorMsg: string | null;
}

export const AdminBulkPhotoUploader: React.FC<AdminBulkPhotoUploaderProps> = ({
  categories,
  items,
  overrides,
  onOverrideSaved,
  onNotify,
}) => {
  const [queue, setQueue] = useState<QueuedUploadItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  // Clean up object URLs on unmount
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const itemById = useMemo(() => {
    const map: Record<string, MenuItemRecord> = {};
    for (const item of items) {
      map[item.id] = item;
    }
    return map;
  }, [items]);

  const groupedOptions = useMemo(() => {
    const buildSectionGroups = (section: MenuSection) =>
      categories
        .filter((c) => c.section === section)
        .map((cat) => ({
          category: cat,
          items: items
            .filter((i) => i.categoryId === cat.id)
            .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
        }))
        .filter((g) => g.items.length > 0);

    return {
      drinks: buildSectionGroups('drinks'),
      food: buildSectionGroups('food'),
    };
  }, [categories, items]);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBatchError(null);

    const rejected: string[] = [];
    const additions: QueuedUploadItem[] = [];

    Array.from(fileList).forEach((file, idx) => {
      const err = validateImageFile(file);
      if (err) {
        rejected.push(`${file.name}: ${err}`);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      additions.push({
        queueId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl,
        assignedItemId: '',
        imageFit: 'contain',
        imageAlt: '',
        progress: 0,
        status: 'idle',
        errorMsg: null,
      });
    });

    if (additions.length > 0) {
      setQueue((prev) => [...prev, ...additions]);
    }
    if (rejected.length > 0) {
      setBatchError(rejected.join(' '));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateQueueItem = (queueId: string, patch: Partial<QueuedUploadItem>) => {
    setQueue((prev) =>
      prev.map((row) => (row.queueId === queueId ? { ...row, ...patch } : row))
    );
  };

  const removeQueueItem = (queueId: string) => {
    setQueue((prev) => {
      const target = prev.find((r) => r.queueId === queueId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((r) => r.queueId !== queueId);
    });
  };

  const clearCompleted = () => {
    setQueue((prev) => {
      const keep: QueuedUploadItem[] = [];
      for (const row of prev) {
        if (row.status === 'saved') {
          URL.revokeObjectURL(row.previewUrl);
          previewUrlsRef.current.delete(row.previewUrl);
        } else {
          keep.push(row);
        }
      }
      return keep;
    });
  };

  const handleAssignItem = (queueId: string, nextItemId: string) => {
    const selectedItem = nextItemId ? itemById[nextItemId] : null;
    updateQueueItem(queueId, {
      assignedItemId: nextItemId,
      imageFit: selectedItem?.section === 'food' ? 'cover' : 'contain',
      imageAlt: selectedItem ? selectedItem.name : '',
      errorMsg: null,
    });
  };

  const handleUploadAll = async () => {
    const readyRows = queue.filter(
      (row) => row.assignedItemId && (row.status === 'idle' || row.status === 'error')
    );

    if (readyRows.length === 0) {
      setBatchError('Please assign at least one uploaded photo to a menu item before saving.');
      return;
    }

    // Warn on duplicate target assignment within the same batch
    const seenTargets = new Set<string>();
    for (const row of readyRows) {
      if (seenTargets.has(row.assignedItemId)) {
        const dupName = itemById[row.assignedItemId]?.name ?? 'an item';
        setBatchError(
          `Multiple images are assigned to "${dupName}". Please assign each image to a different menu item.`
        );
        return;
      }
      seenTargets.add(row.assignedItemId);
    }

    setBatchError(null);
    setIsRunning(true);
    let savedCount = 0;
    let failedCount = 0;

    for (const row of readyRows) {
      const targetItem = itemById[row.assignedItemId];
      if (!targetItem) continue;

      updateQueueItem(row.queueId, {
        status: 'uploading',
        progress: 4,
        errorMsg: null,
      });

      try {
        const uploadResult = await uploadImageToCloudinary(row.file, {
          onProgress: (percent) => updateQueueItem(row.queueId, { progress: percent }),
        });

        updateQueueItem(row.queueId, { status: 'saving', progress: 100 });

        const currentLookupKey = buildItemPhotoLookupKey(
          targetItem.section,
          targetItem.categoryId,
          targetItem.name
        );
        const existingOverride =
          overrides[currentLookupKey] ??
          (targetItem.photoKey ? overrides[targetItem.photoKey] : undefined);

        const saveSection = existingOverride?.section ?? targetItem.section;
        const saveCategoryId = existingOverride?.categoryId ?? targetItem.categoryId;
        const saveItemName = existingOverride?.itemName ?? targetItem.name;

        const savedEntry = await saveItemPhotoOverride({
          section: saveSection,
          categoryId: saveCategoryId,
          itemName: saveItemName,
          imageUrl: uploadResult.secureUrl,
          imageAlt: row.imageAlt.trim() || targetItem.name,
          imageFit: row.imageFit,
          existingDocId: existingOverride?.docId ?? null,
        });

        const savedLookupKey = buildItemPhotoLookupKey(
          savedEntry.section,
          savedEntry.categoryId,
          savedEntry.itemName
        );
        onOverrideSaved(savedLookupKey, savedEntry);
        updateQueueItem(row.queueId, { status: 'saved', progress: 100 });
        savedCount += 1;
      } catch (err) {
        failedCount += 1;
        updateQueueItem(row.queueId, {
          status: 'error',
          errorMsg: err instanceof Error ? err.message : 'Upload failed.',
        });
      }
    }

    setIsRunning(false);
    if (savedCount > 0 && failedCount === 0) {
      onNotify(`Uploaded and saved ${savedCount} ${savedCount === 1 ? 'photo' : 'photos'}.`);
    } else if (savedCount > 0) {
      onNotify(`Saved ${savedCount} photos; ${failedCount} failed — please retry.`, 'error');
    } else {
      onNotify('No photos were saved. Check the error message on each row.', 'error');
    }
  };

  const readyCount = queue.filter(
    (r) => r.assignedItemId && (r.status === 'idle' || r.status === 'error')
  ).length;
  const savedCount = queue.filter((r) => r.status === 'saved').length;
  const unassignedCount = queue.filter((r) => !r.assignedItemId && r.status !== 'saved').length;

  return (
    <div className="flex flex-col gap-5">
      <div className="border-b border-[var(--bbw-line)] pb-5">
        <h1 className="font-playfair m-0 text-[32px] sm:text-[36px] font-bold leading-[1.1] text-[var(--bbw-ink)]">
          Bulk Photo Upload
        </h1>
        <p className="mt-1.5 mb-0 text-[15px] text-[var(--bbw-cocoa)]">
          Select multiple photos together, then assign each image individually to its exact drink or dish before uploading to Cloudinary and saving to the menu.
        </p>
      </div>

      {/* Dropzone */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        disabled={isRunning}
        onChange={(e) => addFiles(e.target.files)}
        className="sr-only"
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isRunning) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (!isRunning) addFiles(e.dataTransfer.files);
        }}
        className={`rounded-3xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
          isDragOver
            ? 'border-[var(--bbw-caramel)] bg-[var(--bbw-soft)]'
            : 'border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50 hover:border-[#c8ad84]'
        }`}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-caramel)]">
          <Upload className="h-5.5 w-5.5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="m-0 text-[16px] font-bold text-[var(--bbw-ink)]">
          Drop multiple menu photos here
        </p>
        <p className="m-0 mt-1 text-[13.5px] text-[var(--bbw-cocoa)]">
          JPG, JPEG, PNG, or WebP · Max 10 MB per image · Nothing uploads until you assign each item
        </p>
        <button
          type="button"
          disabled={isRunning}
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[14px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
        >
          Choose images
        </button>
      </div>

      {batchError && (
        <p
          role="alert"
          className="m-0 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-4 py-3 text-[13.5px] text-[#7c2d12]"
        >
          {batchError}
        </p>
      )}

      {/* Action bar when queue has files */}
      {queue.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--bbw-line)] bg-white px-4 py-3">
          <p className="m-0 text-[13.5px] text-[var(--bbw-cocoa)] tabular-nums">
            <strong className="text-[var(--bbw-ink)]">{queue.length}</strong> queued ·{' '}
            <strong className="text-[var(--bbw-ink)]">{readyCount}</strong> assigned & ready
            {unassignedCount > 0 ? ` · ${unassignedCount} unassigned` : ''}
            {savedCount > 0 ? ` · ${savedCount} saved` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {savedCount > 0 && (
              <button
                type="button"
                disabled={isRunning}
                onClick={clearCompleted}
                className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-4 text-[13px] font-bold text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
              >
                Clear saved
              </button>
            )}
            <button
              type="button"
              disabled={isRunning || readyCount === 0}
              onClick={handleUploadAll}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-5 text-[13.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isRunning
                ? 'Uploading & saving…'
                : `Upload & save ${readyCount} ${readyCount === 1 ? 'photo' : 'photos'}`}
            </button>
          </div>
        </div>
      )}

      {/* Queue rows */}
      <div className="flex flex-col gap-3">
        {queue.map((row) => {
          const isSaved = row.status === 'saved';
          const isBusy = row.status === 'uploading' || row.status === 'saving';
          return (
            <div
              key={row.queueId}
              className="grid grid-cols-1 md:grid-cols-[88px_minmax(0,1fr)] gap-4 rounded-2xl border border-[var(--bbw-line)] bg-white p-4"
            >
              <div
                className={`h-24 w-full md:h-[88px] md:w-[88px] overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
                  row.imageFit === 'contain' ? 'bg-white p-1' : 'bg-[var(--bbw-soft)]'
                }`}
              >
                <img
                  src={row.previewUrl}
                  alt={row.file.name}
                  className={`block h-full w-full ${
                    row.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                  }`}
                />
              </div>

              <div className="flex flex-col gap-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[14.5px] font-bold text-[var(--bbw-ink)]">
                      {row.file.name}
                    </p>
                    <p className="m-0 text-[12.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {formatFileSize(row.file.size)}
                    </p>
                  </div>
                  {!isBusy && (
                    <button
                      type="button"
                      onClick={() => removeQueueItem(row.queueId)}
                      aria-label={`Remove ${row.file.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--bbw-line)] text-[var(--bbw-cocoa)] hover:border-[#c67b63]/50 hover:bg-[#fdf2ee] hover:text-[#8a3a22] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-2.5">
                  <select
                    value={row.assignedItemId}
                    disabled={isBusy || isSaved}
                    onChange={(e) => handleAssignItem(row.queueId, e.target.value)}
                    aria-label={`Assign ${row.file.name} to menu item`}
                    className="min-h-[42px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3 text-[13.5px] font-bold text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 disabled:opacity-60 cursor-pointer"
                  >
                    <option value="">Select menu item to assign…</option>
                    {groupedOptions.drinks.map(({ category, items: catItems }) => (
                      <optgroup key={category.id} label={`Drinks — ${category.title}`}>
                        {catItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.price})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    {groupedOptions.food.map(({ category, items: catItems }) => (
                      <optgroup key={category.id} label={`Food — ${category.title}`}>
                        {catItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.price})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>

                  <select
                    value={row.imageFit}
                    disabled={isBusy || isSaved}
                    onChange={(e) =>
                      updateQueueItem(row.queueId, {
                        imageFit: e.target.value === 'cover' ? 'cover' : 'contain',
                      })
                    }
                    aria-label={`Photo framing for ${row.file.name}`}
                    className="min-h-[42px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3 text-[13.5px] font-bold text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none disabled:opacity-60 cursor-pointer"
                  >
                    <option value="contain">Studio White</option>
                    <option value="cover">Full-Bleed</option>
                  </select>
                </div>

                <input
                  type="text"
                  disabled={isBusy || isSaved}
                  value={row.imageAlt}
                  maxLength={SCHEMA_LIMITS.imageAltMax}
                  onChange={(e) =>
                    updateQueueItem(row.queueId, { imageAlt: e.target.value })
                  }
                  placeholder="Optional alt text (defaults to the assigned item name)"
                  className="min-h-[38px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/35 px-3 text-[13.5px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/55 focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none disabled:opacity-60"
                />

                {isBusy && (
                  <div>
                    <div className="flex items-center justify-between text-[12px] font-bold text-[var(--bbw-ink)] mb-1">
                      <span>
                        {row.status === 'uploading'
                          ? 'Uploading to Cloudinary…'
                          : 'Saving to menu…'}
                      </span>
                      <span className="tabular-nums">{row.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bbw-soft)] border border-[var(--bbw-line)]/80">
                      <div
                        className="h-full rounded-full bg-[var(--bbw-caramel)] transition-all duration-150"
                        style={{ width: `${row.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {row.status === 'saved' && (
                  <p className="m-0 flex items-center gap-1.5 text-[13px] font-bold text-[#2f5228]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Saved to {itemById[row.assignedItemId]?.name ?? 'menu item'}
                    </span>
                  </p>
                )}

                {row.status === 'error' && row.errorMsg && (
                  <p className="m-0 flex items-start gap-1.5 text-[13px] text-[#8a3a22]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{row.errorMsg}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
