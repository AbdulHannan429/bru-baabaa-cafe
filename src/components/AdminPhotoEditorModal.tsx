import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Coffee,
  Image as ImageIcon,
  RotateCcw,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { formatDrinkDisplayPrice } from '../data/wheelDrinkMenu';
import {
  formatFileSize,
  uploadImageToCloudinary,
  validateImageFile,
} from '../lib/cloudinaryUpload';
import {
  type ItemPhotoOverrideMapEntry,
  type MenuSection,
  type PhotoFit,
  SCHEMA_LIMITS,
  validateItemPhotoInput,
} from '../lib/itemPhotoSchema';

export interface EditableMenuItemTarget {
  section: MenuSection;
  categoryId: string;
  categoryTitle: string;
  categoryDescription: string;
  itemName: string;
  price: string;
  bundledPhoto: {
    src: string;
    alt: string;
    fit: PhotoFit;
  } | null;
  override: ItemPhotoOverrideMapEntry | null;
}

interface AdminPhotoEditorModalProps {
  target: EditableMenuItemTarget | null;
  onClose: () => void;
  onSave: (payload: {
    section: MenuSection;
    categoryId: string;
    itemName: string;
    imageUrl: string;
    imageAlt: string;
    imageFit: PhotoFit;
    existingDocId: string | null;
  }) => Promise<void>;
  onDeleteOverride: (docId: string) => Promise<void>;
}

export const AdminPhotoEditorModal: React.FC<AdminPhotoEditorModalProps> = ({
  target,
  onClose,
  onSave,
  onDeleteOverride,
}) => {
  const [existingUrl, setExistingUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [imageAlt, setImageAlt] = useState('');
  const [imageFit, setImageFit] = useState<PhotoFit>('contain');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  // Revoke object URL whenever replaced or unmounted
  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  // Cancel any in-flight upload or pending close timer on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Reset form state whenever the edited item changes
  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!target) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      return;
    }

    if (target.override) {
      setExistingUrl(target.override.imageUrl);
      setImageAlt(target.override.imageAlt);
      setImageFit(target.override.imageFit);
    } else if (target.bundledPhoto) {
      setExistingUrl(target.bundledPhoto.src);
      setImageAlt(target.bundledPhoto.alt);
      setImageFit(target.bundledPhoto.fit);
    } else {
      setExistingUrl('');
      setImageAlt(target.itemName);
      setImageFit(target.section === 'drinks' ? 'contain' : 'cover');
    }

    setSelectedFile(null);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setUploadedUrl(null);
    setUploadProgress(0);
    setIsUploading(false);
    setIsSaving(false);
    setIsDeleting(false);
    setIsDragOver(false);
    setPreviewFailed(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [target]);

  const activePreviewUrl = localPreviewUrl ?? uploadedUrl ?? existingUrl;

  useEffect(() => {
    setPreviewFailed(false);
  }, [activePreviewUrl]);

  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading && !isSaving && !isDeleting) {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isDeleting, isSaving, isUploading, onClose, target]);

  const applyPickedFile = (file: File | undefined) => {
    if (!file) return;
    setSuccessMsg(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg(null);
    setUploadedUrl(null);
    setUploadProgress(0);
    setSelectedFile(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    applyPickedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isUploading || isSaving || isDeleting) return;
    const file = e.dataTransfer.files?.[0];
    applyPickedFile(file);
  };

  const handleClearSelectedFile = () => {
    setSelectedFile(null);
    setUploadedUrl(null);
    setUploadProgress(0);
    setErrorMsg(null);
    setSuccessMsg(null);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    let finalImageUrl = uploadedUrl ?? existingUrl;

    // 1. If a new file was selected (and not yet uploaded), upload directly to Cloudinary first
    if (selectedFile && !uploadedUrl) {
      const fileError = validateImageFile(selectedFile);
      if (fileError) {
        setErrorMsg(fileError);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsUploading(true);
      setUploadProgress(4);

      try {
        const result = await uploadImageToCloudinary(selectedFile, {
          onProgress: (percent) => setUploadProgress(percent),
          signal: controller.signal,
        });
        finalImageUrl = result.secureUrl;
        setUploadedUrl(result.secureUrl);
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to upload image. Please try again.';
        setErrorMsg(msg);
        setUploadProgress(0);
        return;
      } finally {
        setIsUploading(false);
        abortControllerRef.current = null;
      }
    }

    // 2. Ensure we have an image URL to save into Firestore
    if (!finalImageUrl) {
      setErrorMsg('Please select an image file from your device first.');
      return;
    }

    const validationError = validateItemPhotoInput({
      section: target.section,
      categoryId: target.categoryId,
      itemName: target.itemName,
      imageUrl: finalImageUrl,
      imageAlt,
      imageFit,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    // 3. Save Cloudinary secure_url (or updated framing/alt) into Firestore via existing service
    setIsSaving(true);
    try {
      await onSave({
        section: target.section,
        categoryId: target.categoryId,
        itemName: target.itemName,
        imageUrl: finalImageUrl,
        imageAlt,
        imageFit,
        existingDocId: target.override?.docId ?? null,
      });
      setSuccessMsg('Image uploaded and saved to menu.');
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        onClose();
      }, 450);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to save photo right now.';
      if (msg.toLowerCase().includes('quota exceeded')) {
        setErrorMsg(
          'Daily database quota reached. Please try again tomorrow after midnight Pacific.'
        );
      } else if (msg.toLowerCase().includes('permission')) {
        setErrorMsg('You do not have permission to save this photo.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!target?.override) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsDeleting(true);
    try {
      await onDeleteOverride(target.override.docId);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to remove saved photo.';
      if (msg.toLowerCase().includes('quota exceeded')) {
        setErrorMsg(
          'Daily database quota reached. Please try again tomorrow after midnight Pacific.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const hasValidPreviewCandidate =
    Boolean(activePreviewUrl) && !previewFailed;

  const PlaceholderIcon = target?.section === 'food' ? UtensilsCrossed : Coffee;
  const isContain = imageFit === 'contain';
  const busy = isUploading || isSaving || isDeleting;
  const hasNewFile = Boolean(selectedFile && !uploadedUrl);
  const canSave = Boolean(selectedFile || uploadedUrl || existingUrl);

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          key="admin-photo-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => !busy && onClose()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-photo-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2b1a12]/45 p-0 sm:p-5 backdrop-blur-[2px]"
        >
          <motion.div
            key="admin-photo-panel"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[780px] max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--bbw-line)] bg-white px-5 sm:px-7 pt-5 pb-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--bbw-line)] pb-4">
              <div>
                <p className="font-playfair m-0 italic text-[16px] text-[var(--bbw-caramel)]">
                  {target.categoryTitle}
                </p>
                <h2
                  id="admin-photo-modal-title"
                  className="font-playfair m-0 mt-0.5 text-[26px] sm:text-[28px] font-bold leading-[1.15] text-[var(--bbw-ink)]"
                >
                  {target.itemName}
                </h2>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                aria-label="Close photo editor"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-6"
            >
              {/* Left: Direct device upload & item settings */}
              <div className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="admin-image-file"
                    className="block text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)] mb-1.5"
                  >
                    Upload photo from device
                  </label>
                  <input
                    ref={fileInputRef}
                    id="admin-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    disabled={busy}
                    onChange={handleFileInputChange}
                    className="sr-only"
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!busy) setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleDrop}
                    className={`rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                      isDragOver
                        ? 'border-[var(--bbw-caramel)] bg-[var(--bbw-soft)]'
                        : 'border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 hover:border-[#c8ad84]'
                    }`}
                  >
                    <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-caramel)]">
                      <Upload className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    {selectedFile ? (
                      <>
                        <p className="m-0 text-[14px] font-bold text-[var(--bbw-ink)] break-all">
                          {selectedFile.name}
                        </p>
                        <p className="m-0 mt-0.5 text-[12.5px] text-[var(--bbw-cocoa)] tabular-nums">
                          {formatFileSize(selectedFile.size)}
                          {uploadedUrl ? ' · Uploaded' : ' · Ready to upload'}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-4 text-[13px] font-bold text-[var(--bbw-ink)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
                          >
                            Choose different image
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleClearSelectedFile}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-full px-3 text-[13px] font-bold text-[var(--bbw-cocoa)] transition-colors hover:text-[var(--bbw-ink)] disabled:opacity-50 cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="m-0 text-[14px] font-bold text-[var(--bbw-ink)]">
                          {existingUrl ? 'Replace current photo' : 'Select a photo to upload'}
                        </p>
                        <p className="m-0 mt-1 text-[12.5px] text-[var(--bbw-cocoa)]">
                          JPG, JPEG, PNG, or WebP · Max 10 MB
                        </p>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-3 inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--bbw-caramel)] bg-white px-5 text-[13.5px] font-bold text-[var(--bbw-ink)] transition-colors hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
                        >
                          Choose image file
                        </button>
                        <p className="m-0 mt-2 text-[11.5px] text-[var(--bbw-cocoa)]/80">
                          Or drag and drop an image here
                        </p>
                      </>
                    )}
                  </div>

                  {/* Upload progress bar */}
                  {(isUploading || (uploadProgress > 0 && uploadProgress < 100)) && (
                    <div className="mt-3" aria-live="polite">
                      <div className="flex items-center justify-between text-[12.5px] font-bold text-[var(--bbw-ink)] mb-1">
                        <span>Uploading photo…</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bbw-soft)] border border-[var(--bbw-line)]/80">
                        <div
                          className="h-full rounded-full bg-[var(--bbw-caramel)] transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <span className="block text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)] mb-1.5">
                    Photo framing (matches menu style)
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          value: 'contain',
                          label: 'Studio White',
                          hint: 'Uncropped white background',
                        },
                        {
                          value: 'cover',
                          label: 'Full-Bleed',
                          hint: 'Edge-to-edge café photo',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = imageFit === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={busy}
                          onClick={() => setImageFit(opt.value)}
                          className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-60 cursor-pointer ${
                            active
                              ? 'border-[var(--bbw-caramel)] bg-[var(--bbw-soft)] text-[var(--bbw-ink)] ring-1 ring-[var(--bbw-caramel)]'
                              : 'border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[#c8ad84]'
                          }`}
                        >
                          <span className="block text-[14px] font-bold leading-tight">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 block text-[12px] opacity-80">
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="admin-image-alt"
                      className="text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)]"
                    >
                      Image description (alt text)
                    </label>
                    <span className="text-[11.5px] text-[var(--bbw-cocoa)] tabular-nums">
                      {imageAlt.length} / {SCHEMA_LIMITS.imageAltMax}
                    </span>
                  </div>
                  <input
                    id="admin-image-alt"
                    type="text"
                    disabled={busy}
                    value={imageAlt}
                    maxLength={SCHEMA_LIMITS.imageAltMax}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder={`e.g. ${target.itemName} served in a glass`}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/45 px-3.5 text-[14.5px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/55 focus:border-[var(--bbw-caramel)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 disabled:opacity-60"
                  />
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="m-0 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-[#7c2d12]"
                  >
                    {errorMsg}
                  </p>
                )}

                {successMsg && (
                  <p
                    role="status"
                    className="m-0 flex items-center gap-2 rounded-xl border border-[#6e8f65]/40 bg-[#f2f7f0] px-3.5 py-2.5 text-[13.5px] font-bold text-[#2f5228]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{successMsg}</span>
                  </p>
                )}

                <div className="mt-1 flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--bbw-line)]/70">
                  <button
                    type="submit"
                    disabled={busy || !canSave}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[14.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {isUploading
                      ? `Uploading ${uploadProgress}%…`
                      : isSaving
                        ? 'Saving…'
                        : hasNewFile
                          ? 'Upload & save photo'
                          : 'Save changes'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-cocoa)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] disabled:opacity-55 cursor-pointer"
                  >
                    Cancel
                  </button>
                  {target.override && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleReset}
                      className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c67b63]/45 px-4 text-[13.5px] font-bold text-[#8a3a22] transition-colors hover:bg-[#fdf2ee] disabled:opacity-55 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {isDeleting
                          ? 'Removing…'
                          : target.bundledPhoto
                            ? 'Use built-in'
                            : 'Remove'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right: Dual Live Preview matching the exact Bru Baabaa UI pattern */}
              <div className="flex flex-col gap-4 rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/55 p-4">
                <div>
                  <p className="m-0 mb-2 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[var(--bbw-cocoa)]">
                    Menu Row Preview
                  </p>
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--bbw-line)] bg-white px-2.5 py-2">
                    {hasValidPreviewCandidate ? (
                      <div
                        className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
                          isContain ? 'bg-white p-0.5' : 'bg-[var(--bbw-soft)]'
                        }`}
                      >
                        <img
                          src={activePreviewUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() => setPreviewFailed(true)}
                          className={`block h-full w-full ${
                            isContain ? 'object-contain' : 'object-cover'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]/70">
                        <PlaceholderIcon className="h-4.5 w-4.5" strokeWidth={1.6} />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 items-baseline gap-2">
                      <span className="truncate text-[14.5px] text-[var(--bbw-ink)]">
                        {target.itemName}
                      </span>
                      <i className="bbw-leader" aria-hidden="true" />
                      <b className="shrink-0 text-[14px] font-bold text-[var(--bbw-ink)] tabular-nums">
                        {target.price}
                      </b>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="m-0 mb-2 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[var(--bbw-cocoa)]">
                    Popup Preview
                  </p>
                  <div className="rounded-2xl border border-[var(--bbw-line)] bg-white p-3.5 text-center">
                    {hasValidPreviewCandidate ? (
                      <div
                        className={`mx-auto mb-3 overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
                          isContain
                            ? 'aspect-square max-h-[170px] bg-white p-1'
                            : 'aspect-[4/3] bg-[var(--bbw-soft)]'
                        }`}
                      >
                        <img
                          src={activePreviewUrl}
                          alt={imageAlt || target.itemName}
                          referrerPolicy="no-referrer"
                          onError={() => setPreviewFailed(true)}
                          className={`block h-full w-full ${
                            isContain ? 'object-contain' : 'object-cover'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="mb-3 flex h-[150px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-4 text-[var(--bbw-cocoa)]">
                        {previewFailed ? (
                          <>
                            <ImageIcon
                              className="h-6 w-6 text-[#9c4c34] mb-1.5"
                              strokeWidth={1.6}
                            />
                            <span className="text-[12.5px] font-bold text-[#8a3a22]">
                              Could not load image
                            </span>
                            <span className="text-[11.5px] opacity-80 mt-0.5">
                              Please choose another photo
                            </span>
                          </>
                        ) : (
                          <>
                            <PlaceholderIcon
                              className="h-6 w-6 text-[var(--bbw-caramel)]/75 mb-1.5"
                              strokeWidth={1.6}
                            />
                            <span className="text-[12.5px]">No image selected yet</span>
                          </>
                        )}
                      </div>
                    )}
                    <p className="font-playfair m-0 text-[18px] font-bold leading-tight text-[var(--bbw-ink)]">
                      {target.itemName}
                    </p>
                    <p className="mt-1 mb-0 text-[14.5px] font-bold text-[var(--bbw-caramel)] tabular-nums">
                      {formatDrinkDisplayPrice(target.price)}
                    </p>
                  </div>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
