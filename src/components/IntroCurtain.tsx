import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BRAND_IDENTITY } from '../assets/brandAssets';

export interface IntroCurtainProps {
  visible: boolean;
  progress: number; // 0 to 1
  onSkip: () => void;
}

/**
 * Branded editorial opening curtain for Bru Baabaa.
 * Sits over the live warming Three.js scene with a warm espresso-translucent veil,
 * custom SVG emblem stroke reveal, masked wordmark typography, and hairline progress rule.
 */
export const IntroCurtain: React.FC<IntroCurtainProps> = ({
  visible,
  progress,
  onSkip,
}) => {
  const clampedProgress = Math.max(0.06, Math.min(1, progress));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Opening Bru Baabaa Specialty Café"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-between px-6 py-8 sm:px-10 sm:py-10 text-[#FAF6EF] select-none bg-[#120C08]"
        >
          {/* Top quiet edition mark */}
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono-price text-[11px] uppercase tracking-[0.24em] text-[#E0B98C]/78"
          >
            {BRAND_IDENTITY.subtitle}
          </motion.div>

          {/* Center Brand Reveal */}
          <div className="flex flex-col items-center text-center">
            {/* Hand-drawn pouring cup mark matching Navbar & print menus */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[#E0B98C]/35 bg-transparent"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7 text-[#FBF7F0]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <motion.path
                  d="M7 5v2M10 4v3M13 5v2M16 4v3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
                />
                <motion.path
                  d="M6 10h11v2a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-2Z"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.75, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.path
                  d="M8 17l-1.5 3M15 17l1.5 3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.35, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>

            {/* Masked Wordmark Reveal */}
            <div className="overflow-hidden px-2">
              <motion.h1
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.68, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="font-editorial text-[clamp(2.8rem,7vw,4.75rem)] font-semibold leading-none tracking-tight text-[#FBF7F0] lowercase"
              >
                {BRAND_IDENTITY.name}
              </motion.h1>
            </div>

            {/* Subtle Script Tagline */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="font-script mt-2 text-2xl sm:text-3xl text-[#DFC6A6]"
            >
              Made with Love
            </motion.p>

            {/* Branded Hairline Crema Progress Rule (No generic spinning loader) */}
            <div className="mt-8 w-44 sm:w-56">
              <div className="h-[1.5px] w-full overflow-hidden rounded-full bg-[#FBF7F0]/18">
                <motion.div
                  className="h-full w-full origin-left bg-[#DFC6A6]"
                  initial={{ scaleX: 0.08 }}
                  animate={{ scaleX: clampedProgress }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between font-mono-price text-[10px] uppercase tracking-[0.18em] text-[#FBF7F0]/55 tabular-nums">
                <span>Preparing Menu</span>
                <span>{Math.round(clampedProgress * 100)}%</span>
              </div>
            </div>
          </div>

          {/* Bottom Skip Affordance for Immediate Access */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[40px] px-4 font-mono-price text-[11px] uppercase tracking-[0.18em] text-[#FBF7F0]/60 transition-colors hover:text-[#FBF7F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC6A6] cursor-pointer"
            >
              Skip intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
