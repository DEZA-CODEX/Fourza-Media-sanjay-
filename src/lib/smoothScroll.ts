import Lenis from 'lenis';
import { gsap, prefersReducedMotion, ScrollTrigger } from './gsap';

let activeLenis: Lenis | null = null;

export function getSmoothScroller(): Lenis | null {
  return activeLenis;
}

export function smoothScrollTo(target: string | HTMLElement | number, offset = -84): void {
  if (activeLenis) {
    activeLenis.scrollTo(target, { offset, duration: 1.05 });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (el) {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }
}

export function startSmoothScroll(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  // Keep native touch scrolling on phones/tablets — Lenis smooths desktop wheel notches
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  if (coarsePointer) {
    return () => {};
  }

  const lenis = new Lenis({
    lerp: 0.11,
    wheelMultiplier: 1.05,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false,
  });

  activeLenis = lenis;

  const onScroll = () => ScrollTrigger.update();
  lenis.on('scroll', onScroll);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  // Automatically pause Lenis whenever a lightbox or menu locks body scroll
  const syncBodyLock = () => {
    if (document.body.style.overflow === 'hidden') {
      lenis.stop();
    } else {
      lenis.start();
    }
  };
  const bodyObserver = new MutationObserver(syncBodyLock);
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });
  syncBodyLock();

  return () => {
    bodyObserver.disconnect();
    gsap.ticker.remove(onTick);
    lenis.off('scroll', onScroll);
    lenis.destroy();
    if (activeLenis === lenis) {
      activeLenis = null;
    }
  };
}
