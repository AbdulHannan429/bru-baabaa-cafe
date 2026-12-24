import optimizedManifest from '../data/optimizedImageManifest.json';

type ImageVariant = 'thumb' | 'wheel' | 'stage' | 'popup';

interface ManifestEntry {
  full: string;
  thumb: string | null;
}

const MANIFEST = optimizedManifest as Record<string, ManifestEntry>;

const TARGET_CLOUDINARY_WIDTH: Record<ImageVariant, number> = {
  thumb: 128,
  wheel: 360,
  stage: 640,
  popup: 680,
};

const TARGET_CLOUDINARY_QUALITY: Record<ImageVariant, 'eco' | 'good'> = {
  thumb: 'eco',
  wheel: 'good',
  stage: 'good',
  popup: 'good',
};

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';
const CLOUDINARY_DELIVERY_HOST = 'res.cloudinary.com';

/**
 * Ensures image URLs only use HTTPS or approved root-relative asset paths,
 * blocking javascript:, data:, vbscript:, http:, and protocol-relative URLs.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || /[\s"<>\\]/.test(trimmed)) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isCloudinaryDeliveryUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === CLOUDINARY_DELIVERY_HOST &&
      parsed.pathname.includes(CLOUDINARY_UPLOAD_SEGMENT)
    );
  } catch {
    return false;
  }
}

/**
 * Injects Cloudinary automatic format (AVIF/WebP), quality, and width caps
 * into delivery URLs without mutating the canonical URL saved in Firestore.
 */
export function optimizeCloudinaryUrl(
  url: string,
  width: number,
  quality: 'eco' | 'good' = 'good'
): string {
  if (!isCloudinaryDeliveryUrl(url)) {
    return url;
  }
  const idx = url.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + CLOUDINARY_UPLOAD_SEGMENT.length);
  const rest = url.slice(idx + CLOUDINARY_UPLOAD_SEGMENT.length);

  // Skip if URL already contains explicit f_auto / q_auto transformation segment
  if (/^(?:[a-z]+_[^/,]+,)*f_auto/.test(rest)) {
    return url;
  }

  return `${prefix}f_auto,q_auto:${quality},w_${width},c_limit/${rest}`;
}

/**
 * Returns the fastest appropriate image URL for a given display slot.
 * - Bundled assets -> pre-generated crisp WebP (thumb or full)
 * - Cloudinary URLs -> on-the-fly AVIF/WebP + quality + mobile width limit
 * - Other safe HTTPS / asset URLs -> passed through safely unchanged
 * - Unsafe schemes -> rejected (returns null)
 */
export function getOptimizedImageUrl(
  src: string | null | undefined,
  variant: ImageVariant
): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed) return null;

  const manifestEntry = MANIFEST[trimmed];
  if (manifestEntry) {
    if (variant === 'thumb' && manifestEntry.thumb) {
      return manifestEntry.thumb;
    }
    return manifestEntry.full;
  }

  if (!isSafeImageUrl(trimmed)) {
    return null;
  }

  if (isCloudinaryDeliveryUrl(trimmed)) {
    return optimizeCloudinaryUrl(
      trimmed,
      TARGET_CLOUDINARY_WIDTH[variant],
      TARGET_CLOUDINARY_QUALITY[variant]
    );
  }

  return trimmed;
}

/**
 * Returns a fast low-res fallback/placeholder URL when opening the popup
 * so customers see the drink immediately while the high-res image finishes decoding.
 */
export function getThumbPlaceholderUrl(src: string | null | undefined): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  const manifestEntry = MANIFEST[trimmed];
  if (manifestEntry?.thumb) {
    return manifestEntry.thumb;
  }
  if (isCloudinaryDeliveryUrl(trimmed)) {
    return optimizeCloudinaryUrl(
      trimmed,
      TARGET_CLOUDINARY_WIDTH.thumb,
      TARGET_CLOUDINARY_QUALITY.thumb
    );
  }
  return null;
}
