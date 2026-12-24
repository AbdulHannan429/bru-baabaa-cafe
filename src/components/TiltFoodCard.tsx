import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FoodCategoryVisual } from '../assets/brandAssets';
import { useTilt3D } from '../utils/useTilt3D';
import { playUiOpen, playUiSelect } from '../utils/uiSound';
import { CategoryEditorialPlate } from './CategoryEditorialPlate';

export interface TiltFoodCardProps {
  visual: FoodCategoryVisual;
  isActive: boolean;
  onSelect: () => void;
  onInspectDetail?: () => void;
  className?: string;
}

/**
 * Editorial multi-plane 3D tilt gallery plate.
 * Uses crisp architectural matting, restrained shadows, and unflattened Z-depth
 * typography to let studio food photography take center stage.
 */
export const TiltFoodCard: React.FC<TiltFoodCardProps> = ({
  visual,
  isActive,
  onSelect,
  onInspectDetail,
  className = '',
}) => {
  const { containerRef, sheenRef, shadowRef, bindTilt } = useTilt3D<HTMLDivElement>({
    maxRotateX: 4.5,
    maxRotateY: 5.5,
    liftPx: 4,
    perspectivePx: 1200,
    damping: 0.15,
    shadowShiftPx: 12,
  });

  return (
    <div
      ref={containerRef}
      {...bindTilt}
      style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      className={`group relative flex flex-col touch-pan-y ${className}`}
    >
      {/* Subtle grounded shadow plane */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 bottom-1 top-3 bg-[#1A0E08] blur-lg opacity-[0.07]"
        style={{ transform: 'translate3d(0, 6px, -24px) scale(0.97)' }}
      />

      {/* Structural flat gallery plate (NO overflow-hidden so children stay 3D-layered) */}
      <div
        className={`relative flex flex-1 flex-col rounded-[3px] border bg-[#FBF7F0] transition-[border-color,background-color] duration-300 ease-out active:scale-[0.988] ${
          isActive
            ? 'border-[#24160F]'
            : 'border-[#24160F]/12 hover:border-[#24160F]/38'
        }`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <button
          type="button"
          onClick={() => {
            playUiSelect();
            onSelect();
          }}
          aria-pressed={isActive}
          className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Full-Bleed Crisp Editorial Photograph */}
          <div className="relative w-full" style={{ transformStyle: 'preserve-3d' }}>
            <div className="relative overflow-hidden rounded-t-[2px]">
              <div
                ref={sheenRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 opacity-0"
              />
              <CategoryEditorialPlate
                visual={visual}
                aspectClass="aspect-[4/3]"
                enableScrollReveal
                hoverZoom
              />
            </div>

            {/* Z-Elevated Folio Price Line */}
            <div
              className="pointer-events-none absolute bottom-2.5 left-4 right-4 z-30 flex items-center justify-between gap-2 text-[#FBF7F0]"
              style={{ transform: 'translateZ(26px)' }}
            >
              <span className="font-mono-price text-[11px] font-medium tracking-[0.06em] tabular-nums">
                {visual.priceRange}
              </span>
              <span className="font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#EFE6D8]">
                {isActive ? 'Showing' : visual.itemCountLabel}
              </span>
            </div>
          </div>

          {/* Open Editorial Caption */}
          <div
            className="flex flex-1 flex-col justify-between px-4 py-4 sm:px-5 sm:py-5"
            style={{ transform: 'translateZ(18px)' }}
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-editorial text-[1.6rem] font-medium leading-[1.06] tracking-tight text-[#24160F] transition-colors group-hover:text-[#8B4D24]">
                  {visual.title}
                </h3>
                {isActive && (
                  <span className="font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#8B4D24] shrink-0">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#24160F]/68 line-clamp-2">
                {visual.spotlightItem}
              </p>
            </div>
          </div>
        </button>

        {/* Quiet Hairline Detail Trigger */}
        {onInspectDetail && (
          <div
            className={`mx-4 sm:mx-5 border-t py-2.5 transition-colors ${
              isActive ? 'border-[#24160F]/20' : 'border-[#24160F]/10'
            }`}
            style={{ transform: 'translateZ(20px)' }}
          >
            <button
              type="button"
              onClick={() => {
                playUiOpen();
                onInspectDetail();
              }}
              className="bb-press inline-flex min-h-[34px] w-full items-center justify-between font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#24160F]/75 transition-colors hover:text-[#8B4D24] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24160F]"
            >
              <span>Inspect Plate</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
