import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { UtensilsCrossed } from 'lucide-react';
import { CategoryVisual } from '../assets/brandAssets';

export interface CategoryEditorialPlateProps {
  visual: CategoryVisual;
  aspectClass?: string;
  enableScrollReveal?: boolean;
  hoverZoom?: boolean;
  priority?: boolean;
  children?: React.ReactNode;
}

const BotanicalMotifSvg: React.FC<{
  motif: CategoryVisual['plateTheme']['motif'];
  color: string;
}> = ({ motif, color }) => {
  switch (motif) {
    case 'espresso':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <ellipse cx="128" cy="54" rx="20" ry="28" transform="rotate(24 128 54)" opacity="0.28" />
          <path d="M122 28 C129 45, 124 58, 134 78" opacity="0.34" />
          <ellipse cx="154" cy="84" rx="12" ry="18" transform="rotate(-18 154 84)" opacity="0.2" />
          <path d="M152 68 C155 78, 151 87, 157 98" opacity="0.26" />
        </svg>
      );
    case 'citrus':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <circle cx="138" cy="58" r="34" opacity="0.24" />
          <circle cx="138" cy="58" r="28" opacity="0.18" />
          <path d="M138 30v56M110 58h56M118 38l40 40M158 38l-40 40" opacity="0.18" />
        </svg>
      );
    case 'tea':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <path d="M114 72 Q114 48 138 48 Q162 48 162 72 Z" opacity="0.24" />
          <path d="M106 72h64M126 40c-2-5 2-9 0-14M138 38c-2-5 2-9 0-14M150 40c-2-5 2-9 0-14" opacity="0.2" />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <circle cx="130" cy="48" r="13" opacity="0.24" />
          <circle cx="150" cy="66" r="16" opacity="0.18" />
          <circle cx="120" cy="76" r="10" opacity="0.2" />
        </svg>
      );
    case 'foam':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <path d="M104 78 C114 60, 132 60, 142 78 C152 60, 168 60, 176 78" opacity="0.22" />
          <path d="M110 54 C118 38, 138 38, 146 54" opacity="0.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.95" aria-hidden="true">
          <path d="M98 102 C120 74, 138 48, 164 20" opacity="0.24" />
          <ellipse cx="126" cy="68" rx="20" ry="8" transform="rotate(-38 126 68)" opacity="0.2" />
          <ellipse cx="148" cy="48" rx="16" ry="7" transform="rotate(22 148 48)" opacity="0.2" />
        </svg>
      );
  }
};

/**
 * Editorial visual media container for both Food and Drink categories.
 * Renders studio photography with restrained veil reveals, or letterpress stationery
 * plates with botanical etchings for secondary drink categories.
 */
export const CategoryEditorialPlate: React.FC<CategoryEditorialPlateProps> = ({
  visual,
  aspectClass = 'aspect-[16/9]',
  enableScrollReveal = true,
  hoverZoom = true,
  priority = false,
  children,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    const node = imgRef.current;
    if (node && node.complete && node.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [visual.src]);

  const hasPhoto = Boolean(visual.src) && !imgFailed;

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden rounded-[inherit]`}
      style={{
        backgroundColor: visual.plateTheme.from,
      }}
    >
      {/* Subtle warm linen shimmer while photography decodes on slow networks */}
      {hasPhoto && !imgLoaded && (
        <div
          aria-hidden="true"
          className="bb-image-shimmer pointer-events-none absolute inset-0 z-[1]"
        />
      )}

      {hasPhoto ? (
        <motion.div
          className="h-full w-full"
          initial={enableScrollReveal ? { scale: 1.07, opacity: 0.84 } : false}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.16 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          <img
            ref={imgRef}
            src={visual.src}
            alt={visual.alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgLoaded(false);
              setImgFailed(true);
            }}
            className={`h-full w-full object-cover transition-[transform,opacity] duration-700 ease-out ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            } ${hoverZoom ? 'group-hover:scale-[1.05]' : ''}`}
          />
        </motion.div>
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-5 sm:p-6"
          style={{ color: visual.plateTheme.ink }}
        >
          {/* Letterpress stationery specimen hairline frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 border"
            style={{ borderColor: `${visual.plateTheme.ink}18` }}
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span
              className="font-mono-price text-[10px] uppercase tracking-[0.2em]"
              style={{ color: visual.plateTheme.accent }}
            >
              {visual.itemCountLabel}
            </span>
            <span className="font-mono-price text-[10px] tabular-nums opacity-65">
              {visual.priceRange}
            </span>
          </div>

          <div className="relative z-10 max-w-[70%]">
            <div className="font-editorial text-[1.65rem] sm:text-[1.85rem] font-medium leading-[1.05] tracking-tight">
              {visual.title}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed opacity-68 line-clamp-2">
              {visual.spotlightItem}
            </p>
          </div>

          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-[56%] ${
              hoverZoom
                ? 'transition-transform duration-700 ease-out group-hover:scale-[1.05] group-hover:-translate-x-1'
                : ''
            }`}
          >
            <BotanicalMotifSvg
              motif={visual.plateTheme.motif}
              color={visual.plateTheme.accent}
            />
          </div>

          {imgFailed && (
            <UtensilsCrossed className="absolute right-5 top-5 h-4 w-4 opacity-30" />
          )}
        </div>
      )}

      {/* Compositor-only linen veil reveal on scroll */}
      {enableScrollReveal && hasPhoto && (
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 1 }}
          whileInView={{ scaleY: 0 }}
          viewport={{ once: true, amount: 0.16 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 origin-top"
          style={{ backgroundColor: visual.plateTheme.from }}
        />
      )}

      {/* Restrained lower scrim for legibility of overlaid plate captions */}
      {hasPhoto && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1A0E08]/62 via-[#1A0E08]/16 to-transparent"
        />
      )}

      {children}
    </div>
  );
};
