import React, { useEffect, useRef, useState } from 'react';
import { CategoryVisual } from '../assets/brandAssets';
import { MenuItemImageEntry } from '../assets/menuItemImages';

export interface ItemPlateVisualProps {
  visual: CategoryVisual;
  entry: MenuItemImageEntry;
  aspectClass?: string;
  loading?: 'eager' | 'lazy';
  hoverZoom?: boolean;
  showCaptionInsideSpecimen?: boolean;
  children?: React.ReactNode;
}

const CategorySpecimenEtching: React.FC<{
  motif: CategoryVisual['plateTheme']['motif'];
  color: string;
}> = ({ motif, color }) => {
  switch (motif) {
    case 'espresso':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <ellipse cx="132" cy="54" rx="22" ry="30" transform="rotate(24 132 54)" opacity="0.24" />
          <path d="M126 26 C133 44, 128 58, 138 80" opacity="0.3" />
          <ellipse cx="156" cy="86" rx="11" ry="16" transform="rotate(-18 156 86)" opacity="0.18" />
        </svg>
      );
    case 'citrus':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <circle cx="140" cy="58" r="32" opacity="0.22" />
          <circle cx="140" cy="58" r="25" opacity="0.16" />
          <path d="M140 33v50M115 58h50M122 40l36 36M158 40l-36 36" opacity="0.16" />
        </svg>
      );
    case 'tea':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <path d="M116 74 Q116 50 140 50 Q164 50 164 74 Z" opacity="0.22" />
          <path d="M108 74h64M128 42c-2-5 2-9 0-14M140 40c-2-5 2-9 0-14M152 42c-2-5 2-9 0-14" opacity="0.18" />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <circle cx="132" cy="48" r="13" opacity="0.22" />
          <circle cx="152" cy="66" r="15" opacity="0.16" />
          <circle cx="122" cy="76" r="10" opacity="0.18" />
        </svg>
      );
    case 'foam':
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <path d="M106 78 C116 60, 134 60, 144 78 C154 60, 170 60, 178 78" opacity="0.2" />
          <path d="M112 54 C120 38, 140 38, 148 54" opacity="0.16" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 120" className="h-full w-full" fill="none" stroke={color} strokeWidth="0.9" aria-hidden="true">
          <path d="M100 102 C122 74, 140 48, 166 20" opacity="0.22" />
          <ellipse cx="128" cy="68" rx="19" ry="7.5" transform="rotate(-38 128 68)" opacity="0.18" />
          <ellipse cx="150" cy="48" rx="15" ry="6.5" transform="rotate(22 150 48)" opacity="0.18" />
        </svg>
      );
  }
};

/**
 * Renders either an item's dedicated 1-to-1 commercial studio photograph or,
 * when awaiting its own shoot, a refined letterpress specimen plate with zero
 * duplicate photo reuse and zero broken image states.
 */
export const ItemPlateVisual: React.FC<ItemPlateVisualProps> = ({
  visual,
  entry,
  aspectClass = 'aspect-[4/3]',
  loading = 'lazy',
  hoverZoom = true,
  showCaptionInsideSpecimen = true,
  children,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [entry.src]);

  const hasPhoto = Boolean(entry.src) && !imgFailed;

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden rounded-[inherit]`}
      style={{ backgroundColor: visual.plateTheme.from }}
    >
      {hasPhoto && !imgLoaded && (
        <div
          aria-hidden="true"
          className="bb-image-shimmer pointer-events-none absolute inset-0 z-[1]"
        />
      )}

      {hasPhoto ? (
        <>
          <img
            ref={imgRef}
            src={entry.src!}
            alt={entry.alt}
            loading={loading}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgLoaded(false);
              setImgFailed(true);
            }}
            className={`h-full w-full object-cover object-center select-none transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            } ${hoverZoom ? 'group-hover:scale-[1.045]' : ''}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#17100B]/62 via-[#17100B]/18 to-transparent"
          />
        </>
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-5 sm:p-6"
          style={{
            background: `linear-gradient(155deg, ${visual.plateTheme.from} 0%, ${visual.plateTheme.to} 100%)`,
            color: visual.plateTheme.ink,
          }}
        >
          {/* Letterpress hairline frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border"
            style={{ borderColor: `${visual.plateTheme.ink}18` }}
          />

          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-[62%]"
            aria-hidden="true"
          >
            <CategorySpecimenEtching
              motif={visual.plateTheme.motif}
              color={visual.plateTheme.accent}
            />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5 pl-0.5">
            <span
              className="font-mono-price text-[10px] uppercase tracking-[0.2em]"
              style={{ color: visual.plateTheme.accent }}
            >
              {visual.title}
            </span>
          </div>

          {showCaptionInsideSpecimen && (
            <div className="relative z-10 max-w-[78%] pb-1 pl-0.5">
              <div className="font-editorial text-[1.6rem] sm:text-[1.8rem] font-medium leading-[1.04] tracking-[-0.01em]">
                {entry.itemName}
              </div>
              <div className="mt-2 font-mono-price text-[9px] uppercase tracking-[0.18em] opacity-52">
                Studio image pending
              </div>
            </div>
          )}
        </div>
      )}

      {children}
    </div>
  );
};
