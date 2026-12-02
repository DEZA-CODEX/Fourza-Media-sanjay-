import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/gsap';

type CursorMode = 'default' | 'pointer' | 'view' | 'drag' | 'text';

type CinematicCursorProps = {
  hideNativeCursor?: boolean;
};

function detectCursorMode(target: EventTarget | null): CursorMode {
  if (!(target instanceof Element)) return 'default';

  if (target.closest('input, textarea, select, [contenteditable="true"]')) {
    return 'text';
  }

  if (target.closest('.gallery-tile, .portfolio-card, [data-cursor="view"]')) {
    return 'view';
  }

  if (target.closest('a, button, [role="button"], label[for], [data-cursor="pointer"]')) {
    return 'pointer';
  }

  if (target.closest('[data-cursor="drag"], .cursor-grab, .cursor-grabbing')) {
    return 'drag';
  }

  return 'default';
}

export default function CinematicCursor({ hideNativeCursor = true }: CinematicCursorProps) {
  const [enabled, setEnabled] = useState(false);

  const ringWrapRef = useRef<HTMLDivElement | null>(null);
  const ringVisualRef = useRef<HTMLDivElement | null>(null);
  const labelTextRef = useRef<HTMLSpanElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<CursorMode>('default');
  const visibleRef = useRef(false);
  const lastTargetRef = useRef<EventTarget | null>(null);
  const ringBaseScaleRef = useRef(1);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    if (!finePointer || prefersReducedMotion()) return;
    setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (hideNativeCursor) {
      document.documentElement.classList.add('has-custom-cursor');
    } else {
      document.documentElement.classList.remove('has-custom-cursor');
    }
    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled, hideNativeCursor]);

  useEffect(() => {
    if (!enabled) return;
    const ringWrap = ringWrapRef.current;
    const ringVisual = ringVisualRef.current;
    const labelText = labelTextRef.current;
    const dot = dotRef.current;
    const ripple = rippleRef.current;
    if (!ringWrap || !ringVisual || !labelText || !dot || !ripple) return;

    // Minimal 2-layer GPU tracking (ring wrapper + precision dot) — zero giant translucent spotlight
    gsap.set([ringWrap, dot, ripple], {
      xPercent: -50,
      yPercent: -50,
      opacity: 0,
      force3D: true,
    });
    gsap.set(labelText, { opacity: 0 });

    const moveDotX = gsap.quickTo(dot, 'x', { duration: 0.05, ease: 'power3.out' });
    const moveDotY = gsap.quickTo(dot, 'y', { duration: 0.05, ease: 'power3.out' });

    const moveRingX = gsap.quickTo(ringWrap, 'x', { duration: 0.22, ease: 'power3.out' });
    const moveRingY = gsap.quickTo(ringWrap, 'y', { duration: 0.22, ease: 'power3.out' });

    const applyMode = (nextMode: CursorMode) => {
      if (modeRef.current === nextMode) return;
      modeRef.current = nextMode;

      if (nextMode === 'text') {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1;
        gsap.to([ringWrap, dot], { opacity: 0, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(labelText, { opacity: 0, duration: 0.14, overwrite: 'auto' });
        return;
      }

      if (nextMode === 'view' || nextMode === 'drag') {
        labelText.textContent = nextMode === 'view' ? 'VIEW' : 'DRAG';
        ringBaseScaleRef.current = 1.9;
        gsap.to(ringWrap, { opacity: visibleRef.current ? 1 : 0, duration: 0.18, overwrite: 'auto' });
        gsap.to(ringVisual, {
          scale: 1.9,
          borderColor: 'rgba(255, 138, 0, 0.9)',
          backgroundColor: 'rgba(10, 10, 10, 0.82)',
          duration: 0.22,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelText, { opacity: visibleRef.current ? 1 : 0, duration: 0.18, overwrite: 'auto' });
        gsap.to(dot, { opacity: 0, scale: 0.2, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
      } else if (nextMode === 'pointer') {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1.4;
        gsap.to(ringWrap, { opacity: visibleRef.current ? 1 : 0, duration: 0.18, overwrite: 'auto' });
        gsap.to(ringVisual, {
          scale: 1.4,
          borderColor: 'rgba(255, 138, 0, 0.95)',
          backgroundColor: 'rgba(255, 138, 0, 0.12)',
          duration: 0.2,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelText, { opacity: 0, duration: 0.12, overwrite: 'auto' });
        gsap.to(dot, {
          opacity: visibleRef.current ? 1 : 0,
          scale: 0.65,
          duration: 0.18,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      } else {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1;
        gsap.to(ringWrap, { opacity: visibleRef.current ? 0.9 : 0, duration: 0.18, overwrite: 'auto' });
        gsap.to(ringVisual, {
          scale: 1,
          borderColor: 'rgba(255, 138, 0, 0.65)',
          backgroundColor: 'rgba(255, 138, 0, 0)',
          duration: 0.22,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelText, { opacity: 0, duration: 0.12, overwrite: 'auto' });
        gsap.to(dot, {
          opacity: visibleRef.current ? 1 : 0,
          scale: 1,
          duration: 0.18,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const { clientX, clientY } = event;
      moveDotX(clientX);
      moveDotY(clientY);
      moveRingX(clientX);
      moveRingY(clientY);

      if (!visibleRef.current) {
        visibleRef.current = true;
        if (modeRef.current !== 'text') {
          gsap.to(ringWrap, { opacity: 0.9, duration: 0.2, ease: 'power2.out' });
          gsap.to(dot, { opacity: modeRef.current === 'view' || modeRef.current === 'drag' ? 0 : 1, duration: 0.16 });
        }
      }

      if (event.target !== lastTargetRef.current) {
        lastTargetRef.current = event.target;
        applyMode(detectCursorMode(event.target));
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (modeRef.current === 'text') return;
      gsap.to(ringVisual, {
        scale: ringBaseScaleRef.current * 0.84,
        duration: 0.12,
        ease: 'power2.out',
        overwrite: 'auto',
      });
      gsap.to(dot, { scale: 1.35, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });

      gsap.killTweensOf(ripple);
      gsap.fromTo(
        ripple,
        { x: event.clientX, y: event.clientY, scale: 0.4, opacity: 0.65 },
        { scale: 2.1, opacity: 0, duration: 0.42, ease: 'expo.out' },
      );
    };

    const onPointerUp = () => {
      if (modeRef.current === 'text') return;
      gsap.to(ringVisual, {
        scale: ringBaseScaleRef.current,
        duration: 0.22,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to(dot, {
        scale: modeRef.current === 'pointer' ? 0.65 : modeRef.current === 'default' ? 1 : 0.2,
        duration: 0.18,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    const onMouseLeave = () => {
      visibleRef.current = false;
      lastTargetRef.current = null;
      gsap.to([ringWrap, dot], { opacity: 0, duration: 0.2, ease: 'power2.out' });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      gsap.killTweensOf([ringWrap, ringVisual, labelText, dot, ripple]);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* Click shutter ripple */}
      <div
        ref={rippleRef}
        className="fixed left-0 top-0 h-10 w-10 rounded-full border border-brand/80 will-change-transform"
      />

      {/* Combined trailing viewfinder ring + centered crisp label (single moving GPU layer) */}
      <div
        ref={ringWrapRef}
        className="fixed left-0 top-0 flex h-9 w-9 items-center justify-center will-change-transform"
      >
        <div
          ref={ringVisualRef}
          className="absolute inset-0 rounded-full border border-brand/65 will-change-transform"
        />
        <span
          ref={labelTextRef}
          className="relative z-10 font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-brand select-none"
        />
      </div>

      {/* High-precision inner brand dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-brand will-change-transform"
      />
    </div>
  );
}
