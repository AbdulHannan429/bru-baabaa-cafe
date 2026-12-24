import optimizedManifest from '../data/optimizedImageManifest.json';

type ImageVariant = 'thumb' | 'wheel' | 'stage' | 'popup';

interface ManifestEntry {
  full: string;
  thumb: string | null;
}

const MANIFEST = optimizedManifest as Record<string, ManifestEntry>;

const TARGET_CLOUDINARY_WIDTH: Record<ImageVariant, number> = {
  thumb: 168,
  wheel: 420,
  stage: 720,
  popup: 840,
};

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';

/**
 * Injects Cloudinary automatic format (AVIF/WebP), quality, and width caps
 * into delivery URLs without mutating the canonical URL saved in Firestore.
 */
export function optimizeCloudinaryUrl(url: string, width: number): string {
  if (!url.includes('res.cloudinary.com') || !url.includes(CLOUDINARY_UPLOAD_SEGMENT)) {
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

  return `${prefix}f_auto,q_auto:good,w_${width},c_limit/${rest}`;
}

/**
 * Returns the fastest appropriate image URL for a given display slot.
 * - Bundled assets -> pre-generated crisp WebP (168px thumb or 420–720px full)
 * - Cloudinary URLs -> on-the-fly AVIF/WebP + quality + mobile width limit
 * - All other URLs -> passed through safely unchanged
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

  if (trimmed.includes('res.cloudinary.com')) {
    return optimizeCloudinaryUrl(trimmed, TARGET_CLOUDINARY_WIDTH[variant]);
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
  if (trimmed.includes('res.cloudinary.com')) {
    return optimizeCloudinaryUrl(trimmed, TARGET_CLOUDINARY_WIDTH.thumb);
  }
  return null;
}
