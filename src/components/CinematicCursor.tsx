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

  const glowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelWrapRef = useRef<HTMLDivElement | null>(null);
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
    const glow = glowRef.current;
    const ring = ringRef.current;
    const labelWrap = labelWrapRef.current;
    const labelText = labelTextRef.current;
    const dot = dotRef.current;
    const ripple = rippleRef.current;
    if (!glow || !ring || !labelWrap || !labelText || !dot || !ripple) return;

    // GPU-composited positioning only — zero width/height layout thrash and zero backdrop-blur readback
    gsap.set([glow, ring, labelWrap, dot, ripple], {
      xPercent: -50,
      yPercent: -50,
      opacity: 0,
      force3D: true,
    });

    const moveDotX = gsap.quickTo(dot, 'x', { duration: 0.06, ease: 'power3.out' });
    const moveDotY = gsap.quickTo(dot, 'y', { duration: 0.06, ease: 'power3.out' });

    const moveRingX = gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
    const moveRingY = gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });

    const moveLabelX = gsap.quickTo(labelWrap, 'x', { duration: 0.28, ease: 'power3.out' });
    const moveLabelY = gsap.quickTo(labelWrap, 'y', { duration: 0.28, ease: 'power3.out' });

    const moveGlowX = gsap.quickTo(glow, 'x', { duration: 0.55, ease: 'power2.out' });
    const moveGlowY = gsap.quickTo(glow, 'y', { duration: 0.55, ease: 'power2.out' });

    const applyMode = (nextMode: CursorMode) => {
      if (modeRef.current === nextMode) return;
      modeRef.current = nextMode;

      if (nextMode === 'text') {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1;
        gsap.to([ring, dot, labelWrap], { opacity: 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(glow, { opacity: 0.3, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
        return;
      }

      if (visibleRef.current) {
        gsap.to(glow, { opacity: 1, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
      }

      if (nextMode === 'view' || nextMode === 'drag') {
        labelText.textContent = nextMode === 'view' ? 'VIEW' : 'DRAG';
        ringBaseScaleRef.current = 1.95;
        gsap.to(ring, {
          scale: 1.95,
          opacity: visibleRef.current ? 1 : 0,
          borderColor: 'rgba(255, 138, 0, 0.9)',
          backgroundColor: 'rgba(10, 10, 10, 0.78)',
          duration: 0.24,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelWrap, { opacity: visibleRef.current ? 1 : 0, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(dot, { opacity: 0, scale: 0.2, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
      } else if (nextMode === 'pointer') {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1.45;
        gsap.to(ring, {
          scale: 1.45,
          opacity: visibleRef.current ? 1 : 0,
          borderColor: 'rgba(255, 138, 0, 0.95)',
          backgroundColor: 'rgba(255, 138, 0, 0.12)',
          duration: 0.22,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelWrap, { opacity: 0, duration: 0.15, overwrite: 'auto' });
        gsap.to(dot, {
          opacity: visibleRef.current ? 1 : 0,
          scale: 0.65,
          duration: 0.2,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      } else {
        labelText.textContent = '';
        ringBaseScaleRef.current = 1;
        gsap.to(ring, {
          scale: 1,
          opacity: visibleRef.current ? 0.9 : 0,
          borderColor: 'rgba(255, 138, 0, 0.65)',
          backgroundColor: 'rgba(255, 138, 0, 0)',
          duration: 0.24,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(labelWrap, { opacity: 0, duration: 0.15, overwrite: 'auto' });
        gsap.to(dot, {
          opacity: visibleRef.current ? 1 : 0,
          scale: 1,
          duration: 0.2,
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
      moveLabelX(clientX);
      moveLabelY(clientY);
      moveGlowX(clientX);
      moveGlowY(clientY);

      if (!visibleRef.current) {
        visibleRef.current = true;
        gsap.to(glow, { opacity: 1, duration: 0.3, ease: 'power2.out' });
        if (modeRef.current !== 'text') {
          gsap.to(ring, { opacity: 0.9, duration: 0.22, ease: 'power2.out' });
          gsap.to(dot, { opacity: modeRef.current === 'view' || modeRef.current === 'drag' ? 0 : 1, duration: 0.18 });
        }
      }

      if (event.target !== lastTargetRef.current) {
        lastTargetRef.current = event.target;
        applyMode(detectCursorMode(event.target));
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (modeRef.current === 'text') return;
      gsap.to(ring, {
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
        { scale: 2.2, opacity: 0, duration: 0.48, ease: 'expo.out' },
      );
    };

    const onPointerUp = () => {
      if (modeRef.current === 'text') return;
      gsap.to(ring, {
        scale: ringBaseScaleRef.current,
        duration: 0.26,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to(dot, {
        scale: modeRef.current === 'pointer' ? 0.65 : modeRef.current === 'default' ? 1 : 0.2,
        duration: 0.2,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    const onMouseLeave = () => {
      visibleRef.current = false;
      lastTargetRef.current = null;
      gsap.to([glow, ring, labelWrap, dot], { opacity: 0, duration: 0.22, ease: 'power2.out' });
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
      gsap.killTweensOf([glow, ring, labelWrap, dot, ripple]);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* Soft warm spotlight aura trailing gently behind the cursor */}
      <div
        ref={glowRef}
        className="fixed left-0 top-0 h-[190px] w-[190px] rounded-full will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(255, 138, 0, 0.085) 0%, rgba(255, 138, 0, 0.02) 45%, transparent 72%)',
        }}
      />

      {/* Click shutter ripple */}
      <div
        ref={rippleRef}
        className="fixed left-0 top-0 h-10 w-10 rounded-full border border-brand/80 will-change-transform"
      />

      {/* Trailing inertia viewfinder ring (GPU scale only — no backdrop-blur or layout width/height) */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-9 w-9 rounded-full border border-brand/65 will-change-transform"
      />

      {/* Unscaled crisp label centered inside the morphed viewfinder ring */}
      <div
        ref={labelWrapRef}
        className="fixed left-0 top-0 flex items-center justify-center will-change-transform"
      >
        <span
          ref={labelTextRef}
          className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-brand select-none"
        />
      </div>

      {/* High-precision inner brand dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-brand will-change-transform"
        style={{ boxShadow: '0 0 10px rgba(255, 138, 0, 0.85)' }}
      />
    </div>
  );
}
