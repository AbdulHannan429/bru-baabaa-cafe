import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { BRAND_IDENTITY, HERO_BEVERAGE_MEDIA } from '../assets/brandAssets';
import { HERO_BEVERAGES } from '../data/menuData';
import { useHorizontalSwipe } from '../utils/touchGestures';
import { playUiTick } from '../utils/uiSound';
import { gsap, initGSAP } from '../animations/gsapSetup';

export interface HeroShowcaseProps {
  onExploreMenu: () => void;
  introRevealed: boolean;
  scenePaused?: boolean;
  onSceneReady?: () => void;
}

/**
 * Photorealistic luxury campaign hero replacing primitive 3D beverage meshes.
 * Features full-bleed medium-format studio photography, subtle optical mouse parallax,
 * GSAP scroll depth, smooth horizontal swipe switching, and a refined animated swipe cue.
 */
export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  onExploreMenu,
  introRevealed,
  onSceneReady,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [firstImgLoaded, setFirstImgLoaded] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const photoStageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const readySignaledRef = useRef(false);

  const activeDrink = HERO_BEVERAGES[activeIndex];
  const activeMedia = HERO_BEVERAGE_MEDIA[activeDrink.id];

  const signalReady = useCallback(() => {
    if (readySignaledRef.current) return;
    readySignaledRef.current = true;
    setFirstImgLoaded(true);
    onSceneReady?.();
  }, [onSceneReady]);

  // Preload adjacent campaign photographs so switching pours feels instantaneous
  useEffect(() => {
    HERO_BEVERAGES.forEach((drink) => {
      const img = new Image();
      img.src = HERO_BEVERAGE_MEDIA[drink.id].src;
    });
    const fallback = window.setTimeout(signalReady, 900);
    return () => window.clearTimeout(fallback);
  }, [signalReady]);

  // Subtle GPU-composited optical camera parallax on desktop mouse move
  useEffect(() => {
    const stage = photoStageRef.current;
    if (!stage || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let active = false;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      stage.style.transform = `perspective(1400px) translate3d(${currentX * -14}px, ${
        currentY * -9
      }px, 0) rotateY(${currentX * 1.4}deg) rotateX(${currentY * -1.0}deg) scale(1.045)`;
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(tick);
      } else {
        active = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
      if (!active) {
        active = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!active) {
        active = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // Controlled scroll depth transition from Hero into Kitchen
  useEffect(() => {
    initGSAP();
    const section = sectionRef.current;
    const overlay = overlayRef.current;
    if (!section || !overlay) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.to(overlay, {
        y: -38,
        opacity: 0.55,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.75,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const wrapped = (nextIndex + HERO_BEVERAGES.length) % HERO_BEVERAGES.length;
      if (wrapped !== activeIndex) playUiTick();
      setDirection(nextIndex >= activeIndex ? 1 : -1);
      setActiveIndex(wrapped);
    },
    [activeIndex]
  );

  const handleNext = useCallback(() => {
    playUiTick();
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % HERO_BEVERAGES.length);
  }, []);

  const handlePrev = useCallback(() => {
    playUiTick();
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + HERO_BEVERAGES.length) % HERO_BEVERAGES.length);
  }, []);

  const { dragOffsetPx, bindSwipe } = useHorizontalSwipe({
    thresholdPx: 44,
    onSwipeLeft: handleNext,
    onSwipeRight: handlePrev,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!introRevealed) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [introRevealed, handleNext, handlePrev]);

  return (
    <section
      ref={sectionRef}
      id="showcase"
      {...bindSwipe}
      aria-label="Signature beverage showcase"
      className="relative z-10 min-h-[100svh] w-full overflow-hidden bg-[#120C08] text-[#F7F2EA] select-none touch-pan-y cursor-grab active:cursor-grabbing"
    >
      {/* Full-bleed Photorealistic Campaign Stage with Subtle 3D Optical Parallax */}
      <div
        ref={photoStageRef}
        className="absolute inset-0 will-change-transform"
        style={{
          transform: 'perspective(1400px) scale(1.045)',
        }}
      >
        <AnimatePresence mode="sync" custom={direction}>
          <motion.div
            key={activeDrink.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 28 + dragOffsetPx * 0.15, scale: 1.035 }}
            animate={{
              opacity: 1,
              x: dragOffsetPx * 0.25,
              scale: 1,
              transition: { duration: 0.78, ease: [0.16, 1, 0.3, 1] },
            }}
            exit={{
              opacity: 0,
              x: direction * -22,
              transition: { duration: 0.52, ease: [0.4, 0, 0.2, 1] },
            }}
            className="absolute inset-0"
          >
            <img
              src={activeMedia.src}
              alt={activeMedia.alt}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
              draggable={false}
              onLoad={signalReady}
              onError={signalReady}
              className={`bb-hero-img h-full w-full object-cover transition-opacity duration-500 ${
                firstImgLoaded || activeIndex > 0 ? 'opacity-100' : 'opacity-0'
              }`}
              style={
                {
                  '--desk-pos': activeMedia.desktopPosition,
                  '--mob-pos': activeMedia.mobilePosition,
                } as React.CSSProperties
              }
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Measured Editorial Contrast Scrims (preserving full photo luminance on right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0F0906]/92 via-[#0F0906]/64 to-[#0F0906]/12 lg:via-[#0F0906]/48 lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0F0906]/78 via-[#0F0906]/30 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#0F0906]/92 via-[#0F0906]/52 to-transparent"
      />

      {/* Editorial Canvas Overlay */}
      <div
        ref={overlayRef}
        className="relative z-20 mx-auto flex min-h-[100svh] w-full max-w-[1360px] flex-col justify-between px-6 pt-24 pb-7 sm:px-10 lg:px-14 sm:pt-28 sm:pb-9 will-change-transform"
      >
        {/* Top Folio Metadata Rule */}
        <motion.div
          initial={false}
          animate={{ opacity: introRevealed ? 1 : 0, y: introRevealed ? 0 : 10 }}
          transition={{ duration: 0.6, delay: introRevealed ? 0.12 : 0, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-between gap-4 border-b border-[#F7F2EA]/16 pb-3.5 text-[11px] font-mono-price uppercase tracking-[0.2em] text-[#E6DACB]/82"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="truncate">{BRAND_IDENTITY.subtitle}</span>
            <span className="hidden md:inline text-[#F7F2EA]/28" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline font-script text-[1.3rem] normal-case tracking-normal text-[#E5C9A8]">
              Made with Love
            </span>
          </div>

          <span className="whitespace-nowrap shrink-0 text-[#E6DACB]/76">
            {activeDrink.serveStyle}
          </span>
        </motion.div>

        {/* Middle Campaign Headline & Pricing */}
        <motion.div
          initial={false}
          animate={{ opacity: introRevealed ? 1 : 0, y: introRevealed ? 0 : 22 }}
          transition={{ duration: 0.72, delay: introRevealed ? 0.2 : 0, ease: [0.16, 1, 0.3, 1] }}
          className="my-auto grid grid-cols-1 lg:grid-cols-12 items-end lg:items-center gap-6 py-8 sm:py-10"
        >
          <div className="lg:col-span-6 xl:col-span-5 max-w-[35rem]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeDrink.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -16 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center gap-3 font-mono-price text-[11px] uppercase tracking-[0.22em] text-[#E0B98C]">
                  <span>{activeDrink.category}</span>
                  <span className="h-px w-7 bg-[#E0B98C]/45" aria-hidden="true" />
                  <span className="tabular-nums text-[#F7F2EA]/75">
                    0{activeIndex + 1} / 0{HERO_BEVERAGES.length}
                  </span>
                </div>

                <h1 className="font-editorial mt-4 text-[clamp(2.75rem,5.8vw,5.15rem)] font-medium leading-[0.94] tracking-[-0.02em] text-[#FAF6EF] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.3)]">
                  {activeDrink.name}
                </h1>

                <div className="mt-6 flex items-baseline gap-4 border-y border-[#F7F2EA]/18 py-3.5 max-w-[21rem]">
                  <span className="font-mono-price text-2xl sm:text-[1.75rem] font-medium text-[#FAF6EF] tabular-nums">
                    ₹{activeDrink.price}
                  </span>
                  <span className="font-mono-price text-[10px] uppercase tracking-[0.16em] text-[#E6DACB]/72">
                    Inclusive of taxes
                  </span>
                </div>

                <p className="mt-4 font-mono-price text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#E6DACB]/76">
                  {BRAND_IDENTITY.drinkTagline}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      onExploreMenu();
                    }}
                    className="bb-press group inline-flex h-12 items-center gap-3 rounded-[2px] bg-[#FAF6EF] px-7 font-mono-price text-[11px] font-medium uppercase tracking-[0.18em] text-[#17100B] hover:bg-[#E7D5BD] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FAF6EF]"
                  >
                    <span>Explore Menu</span>
                    <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5" />
                  </button>

                  {/* Refined Animated Swipe-to-Switch-Pour Indicator */}
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Swipe or click to switch featured pour"
                    className="bb-press group inline-flex items-center gap-2.5 text-[#E6DACB]/82 hover:text-[#FAF6EF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E0B98C]"
                  >
                    <motion.span
                      aria-hidden="true"
                      animate={{ x: [0, 4, 0] }}
                      transition={{
                        duration: 2.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#F7F2EA]/26 text-[#E0B98C]"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                    </motion.span>
                    <span className="font-mono-price text-[10px] uppercase tracking-[0.2em]">
                      Swipe to switch pour
                    </span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Bottom Hairline Numbered Pour Selector */}
        <motion.div
          initial={false}
          animate={{ opacity: introRevealed ? 1 : 0, y: introRevealed ? 0 : 14 }}
          transition={{ duration: 0.65, delay: introRevealed ? 0.3 : 0, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#F7F2EA]/16 pt-3.5"
        >
          <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto pb-1 sm:pb-0">
            {HERO_BEVERAGES.map((drink, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={drink.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`bb-press relative pb-2.5 flex items-baseline gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E0B98C] ${
                    isActive ? 'text-[#FAF6EF]' : 'text-[#E6DACB]/56 hover:text-[#FAF6EF]/90'
                  }`}
                >
                  <span className="font-mono-price text-[10px] tracking-[0.14em] tabular-nums opacity-75">
                    0{idx + 1}
                  </span>
                  <span className={`text-xs sm:text-[13px] ${isActive ? 'font-semibold' : 'font-normal'}`}>
                    {drink.name}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="hero-drink-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#E0B98C]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous pour"
              className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#F7F2EA]/24 bg-transparent text-[#FAF6EF] hover:bg-[#FAF6EF] hover:text-[#17100B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EF]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next pour"
              className="bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#F7F2EA]/24 bg-transparent text-[#FAF6EF] hover:bg-[#FAF6EF] hover:text-[#17100B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EF]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
