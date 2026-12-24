import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

/**
 * Registers GSAP plugins and sets hardware-accelerated defaults once.
 */
export function initGSAP(): typeof gsap {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({
      ease: 'power3.out',
      duration: 0.7,
      force3D: true,
    });
    registered = true;
  }
  return gsap;
}

/**
 * Animates an element cleanly on scroll entry using GPU-composited properties.
 */
export function createScrollReveal(
  target: gsap.TweenTarget,
  triggerEl: Element | null
): gsap.core.Tween | null {
  if (!triggerEl || typeof window === 'undefined') return null;
  initGSAP();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return gsap.fromTo(
    target,
    { autoAlpha: 0, y: 20 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.65,
      clearProps: 'transform',
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top 86%',
        once: true,
      },
    }
  );
}

/**
 * Staggers a collection of cards into view with smooth GPU-composited motion.
 */
export function createStaggerReveal(
  target: gsap.TweenTarget,
  triggerEl: Element | null,
  stagger = 0.08
): gsap.core.Tween | null {
  if (!triggerEl || typeof window === 'undefined') return null;
  initGSAP();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return gsap.fromTo(
    target,
    { autoAlpha: 0, y: 26, scale: 0.98 },
    {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 0.7,
      stagger,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top 84%',
        once: true,
      },
    }
  );
}

/**
 * Scrubs subtle vertical parallax travel on imagery or floating editorial elements.
 */
export function createParallaxDrift(
  target: gsap.TweenTarget,
  triggerEl: Element | null,
  yDistance = 32
): gsap.core.Tween | null {
  if (!triggerEl || typeof window === 'undefined') return null;
  initGSAP();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return gsap.fromTo(
    target,
    { y: -yDistance * 0.5 },
    {
      y: yDistance * 0.5,
      ease: 'none',
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.9,
      },
    }
  );
}

/**
 * Dimensional image reveal on scroll entry using GPU-only transform + opacity.
 */
export function createImageDepthReveal(
  target: gsap.TweenTarget,
  triggerEl: Element | null,
  stagger = 0.09
): gsap.core.Tween | null {
  if (!triggerEl || typeof window === 'undefined') return null;
  initGSAP();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return gsap.fromTo(
    target,
    { autoAlpha: 0.15, scale: 1.09, y: 14 },
    {
      autoAlpha: 1,
      scale: 1,
      y: 0,
      duration: 0.85,
      stagger,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top 86%',
        once: true,
      },
    }
  );
}

export { gsap, ScrollTrigger };


