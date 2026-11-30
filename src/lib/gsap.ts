import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

gsap.config({
  force3D: true,
});

gsap.defaults({
  ease: 'power3.out',
  duration: 0.8,
  force3D: true,
});

ScrollTrigger.config({
  ignoreMobileResize: true,
});

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { gsap, ScrollTrigger };
