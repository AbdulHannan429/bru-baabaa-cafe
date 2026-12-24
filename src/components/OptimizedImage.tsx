import React, { useEffect, useRef, useState } from 'react';

interface OptimizedImageProps {
  src: string;
  fallbackSrc?: string | null;
  placeholderSrc?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  draggable?: boolean;
  onError?: () => void;
  showSkeleton?: boolean;
}

/**
 * Progressive image loader with subtle warm cream skeleton, instant cached-frame
 * rendering (zero flicker), optional low-res placeholder overlay, and safe fallback.
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  fallbackSrc,
  placeholderSrc,
  alt,
  className = 'block h-full w-full object-cover',
  containerClassName = 'relative h-full w-full overflow-hidden',
  loading = 'lazy',
  fetchPriority = 'auto',
  draggable = false,
  onError,
  showSkeleton = true,
}) => {
  const [activeSrc, setActiveSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);
  const [placeholderLoaded, setPlaceholderLoaded] = useState(false);
  const [placeholderFailed, setPlaceholderFailed] = useState(false);
  const [triedFallback, setTriedFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const placeholderRef = useRef<HTMLImageElement | null>(null);

  // Sync state whenever the target src changes
  useEffect(() => {
    setActiveSrc(src);
    setTriedFallback(false);
    setFailed(false);
    // Avoid opacity flash if browser already holds this image decoded in cache
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  useEffect(() => {
    setPlaceholderFailed(false);
    if (
      placeholderRef.current &&
      placeholderRef.current.complete &&
      placeholderRef.current.naturalWidth > 0
    ) {
      setPlaceholderLoaded(true);
    } else {
      setPlaceholderLoaded(false);
    }
  }, [placeholderSrc]);

  const handleLoad = () => {
    setLoaded(true);
  };

  const handleError = () => {
    if (!triedFallback && fallbackSrc && fallbackSrc !== activeSrc) {
      setTriedFallback(true);
      setActiveSrc(fallbackSrc);
      return;
    }
    setFailed(true);
    onError?.();
  };

  if (failed) {
    return null;
  }

  const showPlaceholderImg = Boolean(placeholderSrc && !placeholderFailed && !loaded);
  const needsSkeleton = showSkeleton && !loaded && (!showPlaceholderImg || !placeholderLoaded);

  return (
    <div className={containerClassName}>
      {needsSkeleton && (
        <span
          aria-hidden="true"
          className="bbw-img-skeleton absolute inset-0 block"
        />
      )}
      {showPlaceholderImg && (
        <img
          ref={placeholderRef}
          src={placeholderSrc ?? undefined}
          alt=""
          aria-hidden="true"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => setPlaceholderLoaded(true)}
          onError={() => setPlaceholderFailed(true)}
          className={`${className} absolute inset-0 transition-opacity duration-200 ease-out ${
            placeholderLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        draggable={draggable}
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} transition-opacity duration-300 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
