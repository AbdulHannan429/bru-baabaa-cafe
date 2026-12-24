export const CLOUDINARY_CLOUD_NAME = 'fa0bk58d';
export const CLOUDINARY_UPLOAD_PRESET = 'rootss';
export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const MAX_UPLOAD_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId?: string;
  width?: number;
  height?: number;
  format?: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates that a chosen file is JPG, JPEG, PNG, or WebP and within MAX_UPLOAD_FILE_SIZE_BYTES.
 * Returns a plain-language error string when invalid, or null when valid.
 */
export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mime = file.type.toLowerCase();
  const hasValidMime =
    mime === '' ||
    ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]);

  if (!hasValidExt || !hasValidMime) {
    return 'Please choose a JPG, JPEG, PNG, or WebP image file.';
  }
  if (file.size <= 0) {
    return 'This file appears to be empty. Please choose another image.';
  }
  if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
    return `Image is too large (${formatFileSize(file.size)}). Please choose a file under 10 MB.`;
  }
  return null;
}

/**
 * Uploads a single validated image file directly from the browser to Cloudinary
 * using an unsigned upload preset (never uses an API secret).
 */
export function uploadImageToCloudinary(
  file: File,
  options?: {
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  }
): Promise<CloudinaryUploadResult> {
  const fileError = validateImageFile(file);
  if (fileError) {
    return Promise.reject(new Error(fileError));
  }

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const onAbort = () => {
      xhr.abort();
      reject(new Error('Upload cancelled.'));
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        reject(new Error('Upload cancelled.'));
        return;
      }
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    const cleanup = () => {
      if (options?.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
    };

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        options?.onProgress?.(percent);
      }
    });

    xhr.addEventListener('load', () => {
      cleanup();
      let payload: Record<string, unknown> | null = null;
      try {
        payload = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        const secureUrl =
          payload && typeof payload.secure_url === 'string'
            ? payload.secure_url.trim()
            : '';

        if (!secureUrl || !secureUrl.startsWith('https://')) {
          reject(new Error('Upload finished, but Cloudinary did not return a valid secure image URL.'));
          return;
        }

        options?.onProgress?.(100);
        resolve({
          secureUrl,
          publicId:
            typeof payload?.public_id === 'string'
              ? payload.public_id.trim()
              : undefined,
          width: typeof payload?.width === 'number' ? payload.width : undefined,
          height: typeof payload?.height === 'number' ? payload.height : undefined,
          format: typeof payload?.format === 'string' ? payload.format : undefined,
        });
        return;
      }

      const rawError =
        payload &&
        payload.error &&
        typeof payload.error === 'object' &&
        typeof (payload.error as { message?: unknown }).message === 'string'
          ? (payload.error as { message: string }).message
          : '';

      if (rawError.toLowerCase().includes('whitelisted for unsigned')) {
        reject(
          new Error(
            'Cloudinary upload preset "rootss" is not enabled for unsigned uploads yet. In Cloudinary Settings → Upload → Upload presets, edit "rootss" and set Signing Mode to Unsigned.'
          )
        );
        return;
      }

      reject(
        new Error(
          rawError || `Image upload failed (HTTP ${xhr.status}). Please try again.`
        )
      );
    });

    xhr.addEventListener('error', () => {
      cleanup();
      reject(new Error('Network error while uploading image to Cloudinary. Please check your connection and try again.'));
    });

    xhr.addEventListener('abort', () => {
      cleanup();
    });

    xhr.open('POST', CLOUDINARY_UPLOAD_URL);
    xhr.send(formData);
  });
}
