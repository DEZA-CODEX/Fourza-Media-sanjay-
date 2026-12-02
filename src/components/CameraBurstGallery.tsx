import { useCallback, useEffect, useRef, useState } from 'react';
import { Aperture, ArrowUpRight, Camera, Sparkles } from 'lucide-react';
import { handleDriveImageError, toOptimizedImageUrl } from '../data/driveMedia';
import type { GalleryItem } from '../data/gallery';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { navigate } from '../lib/router';

type CameraBurstGalleryProps = {
  items: GalleryItem[];
  compactHeader?: boolean;
};

const BURST_ORDER = [0, 1, 4, 2, 5, 3, 6, 7];

export default function CameraBurstGallery({ items, compactHeader = false }: CameraBurstGalleryProps) {
  const frames = items.slice(0, 8);
  const sectionRef = useRef<HTMLElement | null>(null);
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const lensOriginRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const beamLeftRef = useRef<HTMLDivElement | null>(null);
  const beamRightRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const deltasRef = useRef<{ x: number; y: number }[] | null>(null);
  const [hasPlayed, setHasPlayed] = useState(false);

  const cancelRunning = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
  }, []);

  const measureDeltas = useCallback(() => {
    const lens = lensOriginRef.current;
    const cards = cardRefs.current.filter((el): el is HTMLAnchorElement => Boolean(el));
    if (!lens || cards.length === 0) return null;

    gsap.set(cards, { clearProps: 'transform' });

    const lensRect = lens.getBoundingClientRect();
    const lensX = lensRect.left + lensRect.width / 2;
    const lensY = lensRect.top + lensRect.height / 2;

    const deltas = cards.map((card) => {
      const rect = card.getBoundingClientRect();
      return {
        x: lensX - (rect.left + rect.width / 2),
        y: lensY - (rect.top + rect.height / 2),
      };
    });

    deltasRef.current = deltas;
    return deltas;
  }, []);

  const resetHidden = useCallback(() => {
    cancelRunning();
    const cards = cardRefs.current.filter((el): el is HTMLAnchorElement => Boolean(el));
    gsap.set(cards, { opacity: 0, scale: 0.01, pointerEvents: 'none', clearProps: 'filter' });
    if (flashRef.current) {
      gsap.set(flashRef.current, { opacity: 0, scale: 0.5, xPercent: -50, yPercent: -50 });
    }
    if (beamLeftRef.current) gsap.set(beamLeftRef.current, { opacity: 0, scale: 0.4 });
    if (beamRightRef.current) gsap.set(beamRightRef.current, { opacity: 0, scale: 0.4 });
  }, [cancelRunning]);

  const playBurst = useCallback(() => {
    const camera = cameraRef.current;
    const flash = flashRef.current;
    const beamLeft = beamLeftRef.current;
    const beamRight = beamRightRef.current;
    const cards = cardRefs.current.filter((el): el is HTMLAnchorElement => Boolean(el));
    if (!camera || cards.length === 0) return;

    if (prefersReducedMotion()) {
      gsap.set(cards, { opacity: 1, clearProps: 'transform,filter', pointerEvents: 'auto' });
      setHasPlayed(true);
      return;
    }

    cancelRunning();
    const deltas = deltasRef.current || measureDeltas();
    if (!deltas || deltas.length !== cards.length) return;

    setHasPlayed(true);
    const tl = gsap.timeline();

    // 1. Camera shutter recoil & settle
    tl.to(camera, { scale: 1.07, y: -4, duration: 0.28, ease: 'power3.out' }, 0)
      .to(camera, { scale: 1, y: 0, duration: 0.5, ease: 'power2.inOut' }, 0.28);

    // 2. Shutter radial flash burst
    if (flash) {
      tl.fromTo(
        flash,
        { opacity: 0, scale: 0.5, xPercent: -50, yPercent: -50 },
        { opacity: 1, scale: 3.4, duration: 0.24, ease: 'expo.out' },
        0.1,
      ).to(flash, { opacity: 0, scale: 1.5, duration: 0.62, ease: 'power2.out' }, 0.34);
    }

    // 3. Left & right golden light projection beams
    const beams = [beamLeft, beamRight].filter((el): el is HTMLDivElement => Boolean(el));
    if (beams.length > 0) {
      tl.fromTo(
        beams,
        { opacity: 0, scale: 0.4 },
        { opacity: 0.72, scale: 1, duration: 0.62, ease: 'power3.out' },
        0.14,
      ).to(beams, { opacity: 0.16, duration: 1.3, ease: 'sine.inOut' }, 0.76);
    }

    // 4. Staggered GSAP burst from the camera lens center outward to each frame's grid slot (pure GPU transforms)
    cards.forEach((card, idx) => {
      const tilt = (idx % 2 === 0 ? -12 : 12) + (idx - 3.5) * 3;
      const d = deltas[idx];
      gsap.set(card, {
        x: d.x,
        y: d.y,
        scale: 0.05,
        rotation: tilt,
        opacity: 0,
        pointerEvents: 'none',
        transformOrigin: 'center center',
        force3D: true,
      });
    });

    BURST_ORDER.filter((cardIndex) => cardIndex < cards.length).forEach((cardIndex, step) => {
      const card = cards[cardIndex];
      if (!card) return;
      tl.to(
        card,
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: 0.95,
          ease: 'expo.out',
          onComplete: () => {
            gsap.set(card, { clearProps: 'transform', pointerEvents: 'auto' });
          },
        },
        0.16 + step * 0.1,
      );
    });

    timelineRef.current = tl;
  }, [cancelRunning, measureDeltas]);

  useEffect(() => {
    let timeout: number | null = null;
    const onResize = () => {
      if (timeout) window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        deltasRef.current = null;
      }, 200);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (timeout) window.clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (prefersReducedMotion()) {
      playBurst();
      return;
    }

    resetHidden();
    const ctx = gsap.context(() => {
      const headerEls = section.querySelectorAll('[data-gsap="burst-header"]');
      if (headerEls.length > 0) {
        gsap.fromTo(
          headerEls,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          },
        );
      }

      ScrollTrigger.create({
        trigger: section,
        start: 'top 78%',
        once: true,
        onEnter: () => playBurst(),
      });
    }, sectionRef);

    return () => {
      ctx.revert();
      cancelRunning();
    };
  }, [cancelRunning, playBurst, resetHidden]);

  const renderCard = (item: GalleryItem | undefined, index: number) => {
    if (!item) return null;
    return (
      <a
        key={`${item.src}-${index}`}
        href="/gallery"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          navigate('/gallery', { scrollTop: true });
        }}
        ref={(el) => {
          cardRefs.current[index] = el;
        }}
        className="group relative block overflow-hidden border border-white/15 bg-zinc-950 p-1.5 transition-colors duration-300 hover:border-brand/70 gpu-layer will-change-transform"
      >
        <div className="relative aspect-[16/11] w-full overflow-hidden bg-zinc-900">
          <img
            src={toOptimizedImageUrl(item.thumbnail ?? item.src, 900)}
            alt={item.alt}
            width={640}
            height={440}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleDriveImageError}
            draggable={false}
            style={{ objectPosition: item.position || 'center center' }}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08] select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-45" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/12 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <span className="absolute right-2.5 top-2.5 flex h-7 w-7 translate-y-1 items-center justify-center rounded-full bg-black/75 text-brand opacity-0 transition-[transform,opacity] duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
          <div className="absolute inset-x-0 bottom-0 p-3 text-left">
            <span className="block text-[8.5px] font-semibold uppercase tracking-[0.2em] text-brand">
              {item.category}
            </span>
            <p className="mt-0.5 truncate text-xs font-medium text-white/90 transition-colors group-hover:text-white">
              {item.alt}
            </p>
          </div>
        </div>
      </a>
    );
  };

  const leftColumn = frames.length <= 5 ? frames.slice(0, 2) : frames.slice(1, 4);
  const topCenter = frames.length <= 5 ? frames[2] : frames[0];
  const rightColumn = frames.length <= 5 ? frames.slice(3, 5) : frames.slice(4, 7);
  const bottomCenter = frames.length <= 5 ? undefined : frames[7];

  return (
    <section
      ref={sectionRef}
      id="gallery-preview"
      style={{ contain: 'layout style' }}
      className="relative overflow-hidden py-20 sm:py-24 lg:py-32 select-none"
      aria-label="Captured Through Our Lens photo burst showcase"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,138,0,0.11)_0%,rgba(44,63,66,0.10)_30%,transparent_58%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="mb-10 flex flex-col gap-6 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
          <div data-gsap="burst-header">
            <p className="section-kicker">
              {compactHeader ? 'Interactive shutter burst · Fourza lens' : 'Captured through our lens · 03'}
            </p>
            {compactHeader ? (
              <h3 className="mt-4 font-display text-[clamp(1.85rem,3.6vw,3.1rem)] font-bold uppercase leading-[0.98] tracking-[-0.03em] text-white">
                Explore frames in <span className="text-brand">full burst.</span>
              </h3>
            ) : (
              <h2 className="section-title mt-5 max-w-3xl">
                Life, in <span className="text-brand">frames.</span>
              </h2>
            )}
          </div>
          <a
            href="/gallery"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigate('/gallery', { scrollTop: true });
            }}
            data-gsap="burst-header"
            className="group inline-flex items-center gap-3 self-start border-b border-brand/60 pb-2 text-[11px] uppercase tracking-[0.2em] text-white/80 transition-colors hover:text-brand sm:self-auto"
          >
            View Full Gallery
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 items-center justify-center gap-5 lg:grid-cols-12 lg:gap-7">
          {/* Left column */}
          <div className="order-2 flex flex-col gap-4 sm:gap-5 lg:order-1 lg:col-span-4">
            {leftColumn.map((item, idx) => renderCard(item, frames.length <= 5 ? idx : idx + 1))}
          </div>

          {/* Center column: top frame + interactive shutter emblem + optional bottom frame */}
          <div className="order-1 flex flex-col items-center justify-center gap-4 sm:gap-5 lg:order-2 lg:col-span-4">
            <div className="w-full">{renderCard(topCenter, frames.length <= 5 ? 2 : 0)}</div>

            <div className="relative my-2 flex flex-col items-center justify-center sm:my-3">
              <div
                ref={cameraRef}
                role="button"
                tabIndex={0}
                onClick={playBurst}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playBurst();
                  }
                }}
                title="Click to replay shutter burst"
                aria-label="Replay Fourza shutter burst animation"
                className="group relative flex h-44 w-44 cursor-pointer items-center justify-center overflow-visible rounded-full border border-white/15 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black shadow-[0_18px_45px_rgba(0,0,0,0.85),0_0_32px_rgba(255,138,0,0.14)] transition-transform duration-300 hover:scale-[1.05] hover:border-brand/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:h-48 sm:w-48"
              >
                {/* Outer lens rings */}
                <div className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-brand/30 transition-transform duration-700 group-hover:rotate-45" />
                <div className="pointer-events-none absolute inset-6 rounded-full border border-white/10 bg-black/80 shadow-inner" />

                {/* Lens origin with pulsing amber dot */}
                <div
                  ref={lensOriginRef}
                  className="relative z-30 flex h-20 w-20 items-center justify-center rounded-full border border-brand/45 bg-[radial-gradient(circle_at_35%_35%,rgba(255,138,0,0.32),rgba(10,10,10,0.95)_70%)] shadow-[0_0_20px_rgba(255,138,0,0.24)]"
                >
                  <Aperture className="relative z-10 h-9 w-9 text-brand transition-transform duration-700 group-hover:rotate-90" />
                </div>

                {/* Shutter flash radial glow */}
                <div
                  ref={flashRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-40 h-72 w-72 rounded-full opacity-0 mix-blend-screen"
                  style={{
                    transform: 'translate(-50%, -50%) scale(0.5)',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,214,140,0.95) 35%, rgba(255,138,0,0.55) 65%, transparent 80%)',
                  }}
                />

                {/* Left & right golden light projection beams */}
                <div
                  ref={beamLeftRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-1/2 top-1/2 z-0 hidden h-72 w-96 -translate-y-1/2 origin-right opacity-0 lg:block"
                  style={{
                    background:
                      'radial-gradient(ellipse at 100% 50%, rgba(255, 138, 0, 0.38) 0%, rgba(255, 195, 120, 0.14) 55%, transparent 80%)',
                  }}
                />
                <div
                  ref={beamRightRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-0 hidden h-72 w-96 -translate-y-1/2 origin-left opacity-0 lg:block"
                  style={{
                    background:
                      'radial-gradient(ellipse at 0% 50%, rgba(255, 138, 0, 0.38) 0%, rgba(255, 195, 120, 0.14) 55%, transparent 80%)',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={playBurst}
                className="relative z-20 -mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand/55 bg-zinc-950 px-4 py-1.5 text-[9px] font-mono font-semibold uppercase tracking-[0.2em] text-white shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95 sm:text-[10px]"
              >
                <Camera className="h-3.5 w-3.5 text-brand transition-colors group-hover:text-black" />
                <span>{hasPlayed ? 'Replay Shutter Burst' : 'Fourza Lens'}</span>
                <Sparkles className="h-3 w-3 text-brand" />
              </button>
            </div>

            {bottomCenter && <div className="w-full">{renderCard(bottomCenter, 7)}</div>}
          </div>

          {/* Right column */}
          <div className="order-3 flex flex-col gap-4 sm:gap-5 lg:col-span-4">
            {rightColumn.map((item, idx) => renderCard(item, frames.length <= 5 ? idx + 3 : idx + 4))}
          </div>
        </div>
      </div>
    </section>
  );
}
