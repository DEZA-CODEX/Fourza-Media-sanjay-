import { useCallback, useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import type { Service } from '../data/services';
import { gsap, prefersReducedMotion } from '../lib/gsap';

type FeaturedCoverflowCarouselProps = {
  items: Service[];
};

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let offset = index - activeIndex;
  const half = total / 2;
  if (offset > half) offset -= total;
  if (offset < -half) offset += total;
  return offset;
}

function getSlotTransform(offset: number) {
  const abs = Math.abs(offset);
  const sign = offset === 0 ? 0 : offset > 0 ? 1 : -1;

  if (abs === 0) {
    return {
      xPercent: 0,
      y: 0,
      z: 90,
      rotateY: 0,
      scale: 1,
      autoAlpha: 1,
      zIndex: 30,
    };
  }
  if (abs === 1) {
    return {
      xPercent: sign * 76,
      y: 16,
      z: -45,
      rotateY: sign * -22,
      scale: 0.87,
      autoAlpha: 0.78,
      zIndex: 20,
    };
  }
  if (abs === 2) {
    return {
      xPercent: sign * 142,
      y: 34,
      z: -170,
      rotateY: sign * -36,
      scale: 0.74,
      autoAlpha: 0.38,
      zIndex: 10,
    };
  }
  return {
    xPercent: sign * 185,
    y: 48,
    z: -260,
    rotateY: sign * -44,
    scale: 0.64,
    autoAlpha: 0,
    zIndex: 1,
  };
}

export default function FeaturedCoverflowCarousel({ items }: FeaturedCoverflowCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);

  const touchStartX = useRef<number | null>(null);
  const mouseStartX = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const prevOffsetsRef = useRef<number[]>([]);
  const mountedRef = useRef(false);

  const total = items.length;

  const prev = useCallback(() => {
    setActiveIndex((current) => (current === 0 ? total - 1 : current - 1));
  }, [total]);

  const next = useCallback(() => {
    setActiveIndex((current) => (current === total - 1 ? 0 : current + 1));
  }, [total]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 2-second continuous auto-scroll (stable interval without recreating on every slide tick)
  useEffect(() => {
    if (total <= 1 || isPaused || !isInView) return;
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(next, 2000);
    return () => window.clearInterval(timer);
  }, [isInView, isPaused, next, total]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isInView) return;
      if (event.key === 'ArrowLeft') prev();
      if (event.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInView, next, prev]);

  // GSAP header reveal on scroll
  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-gsap="carousel-reveal"]', {
        y: 34,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [total]);

  // True GSAP 3D Coverflow sliding choreography whenever activeIndex changes
  useEffect(() => {
    if (total === 0) return;
    const reduced = prefersReducedMotion();
    const isInitial = !mountedRef.current;
    mountedRef.current = true;

    const nextOffsets: number[] = [];

    items.forEach((_, idx) => {
      const cardEl = cardRefs.current[idx];
      if (!cardEl) return;

      const offset = getCircularOffset(idx, activeIndex, total);
      nextOffsets[idx] = offset;
      const target = getSlotTransform(offset);
      const prevOffset = prevOffsetsRef.current[idx];
      const wrappedAround = prevOffset !== undefined && Math.abs(offset - prevOffset) > 2;

      // Skip work for cards that stay completely off-stage
      if (!isInitial && Math.abs(offset) > 2 && prevOffset !== undefined && Math.abs(prevOffset) > 2) {
        return;
      }

      gsap.killTweensOf(cardEl);

      if (isInitial || reduced) {
        gsap.set(cardEl, {
          xPercent: target.xPercent,
          y: target.y,
          z: target.z,
          rotateY: target.rotateY,
          scale: target.scale,
          autoAlpha: target.autoAlpha,
          zIndex: target.zIndex,
          force3D: true,
        });
      } else if (wrappedAround) {
        // Teleport invisibly on the hidden side before smoothly sliding into the visible ring
        const entrySign = offset >= 0 ? 1 : -1;
        const hiddenStart = getSlotTransform(entrySign * 3);
        gsap.set(cardEl, {
          xPercent: hiddenStart.xPercent,
          y: hiddenStart.y,
          z: hiddenStart.z,
          rotateY: hiddenStart.rotateY,
          scale: hiddenStart.scale,
          autoAlpha: 0,
          zIndex: target.zIndex,
          force3D: true,
        });
        if (Math.abs(offset) <= 2) {
          gsap.to(cardEl, {
            xPercent: target.xPercent,
            y: target.y,
            z: target.z,
            rotateY: target.rotateY,
            scale: target.scale,
            autoAlpha: target.autoAlpha,
            duration: 0.85,
            ease: 'expo.out',
            overwrite: 'auto',
          });
        }
      } else {
        gsap.set(cardEl, { zIndex: target.zIndex });
        gsap.to(cardEl, {
          xPercent: target.xPercent,
          y: target.y,
          z: target.z,
          rotateY: target.rotateY,
          scale: target.scale,
          autoAlpha: target.autoAlpha,
          duration: 0.85,
          ease: 'expo.out',
          overwrite: 'auto',
        });
      }

      // Active center card: cinematic image zoom-settle, content stagger, and golden sheen sweep
      if (offset === 0 && !reduced && !isInitial) {
        const imgEl = imgRefs.current[idx];
        const sheenEl = sheenRefs.current[idx];
        const contentEls = cardEl.querySelectorAll('[data-gsap-card-text]');

        if (imgEl) {
          gsap.fromTo(
            imgEl,
            { scale: 1.1 },
            { scale: 1, duration: 1.35, ease: 'power3.out', overwrite: 'auto' },
          );
        }

        if (contentEls.length > 0) {
          gsap.fromTo(
            contentEls,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, delay: 0.12, ease: 'power3.out', overwrite: 'auto' },
          );
        }

        if (sheenEl) {
          gsap.fromTo(
            sheenEl,
            { xPercent: -130, opacity: 0.75 },
            { xPercent: 140, opacity: 0, duration: 0.95, delay: 0.1, ease: 'power2.inOut', overwrite: 'auto' },
          );
        }
      }
    });

    prevOffsetsRef.current = nextOffsets;
  }, [activeIndex, items, total]);

  const handleTouchStart = (event: TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    setIsPaused(false);
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - event.changedTouches[0].clientX;
    if (delta > 40) next();
    else if (delta < -40) prev();
    touchStartX.current = null;
  };

  const handleMouseDown = (event: MouseEvent) => {
    setIsPaused(true);
    mouseStartX.current = event.clientX;
  };

  const handleMouseUp = (event: MouseEvent) => {
    if (mouseStartX.current !== null) {
      const delta = mouseStartX.current - event.clientX;
      if (delta > 50) next();
      else if (delta < -50) prev();
      mouseStartX.current = null;
    }
    setIsPaused(false);
  };

  if (total === 0) return null;

  return (
    <section
      id="selected-work"
      ref={sectionRef}
      className="relative overflow-hidden py-20 sm:py-24 lg:py-32 select-none"
      aria-label="Featured Portfolio Stories Carousel"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="mb-10 flex flex-col gap-6 sm:mb-12 md:flex-row md:items-end md:justify-between">
          <div data-gsap="carousel-reveal" className="max-w-3xl">
            <p className="section-kicker">Selected portfolio · 02</p>
            <h2 className="section-title mt-5">
              Stories worth <span className="text-brand">staying for.</span>
            </h2>
          </div>
          <div data-gsap="carousel-reveal" className="flex items-center gap-4">
            <a
              href="/portfolio"
              className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/65 transition-colors hover:text-brand"
            >
              All services
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous featured story"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next featured story"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* True 3D GSAP Perspective Coverflow Stage */}
      <div
        data-cursor="drag"
        style={{ perspective: '1400px', transformStyle: 'preserve-3d' }}
        className="relative flex h-[430px] w-full cursor-grab items-center justify-center px-4 active:cursor-grabbing sm:h-[510px] md:h-[560px] lg:h-[600px]"
        onMouseLeave={() => {
          mouseStartX.current = null;
          setIsPaused(false);
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
      >
        {items.map((service, idx) => {
          const offset = getCircularOffset(idx, activeIndex, total);
          const isCenter = offset === 0;
          const isAdjacent = Math.abs(offset) === 1;
          const isVisible = Math.abs(offset) <= 2;

          return (
            <div
              key={service.slug}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              role="button"
              tabIndex={isCenter ? 0 : -1}
              aria-hidden={!isVisible}
              onClick={() => {
                if (isCenter) {
                  window.location.href = `/portfolio/${service.slug}`;
                } else {
                  setActiveIndex(idx);
                }
              }}
              onKeyDown={(e) => {
                if (isCenter && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  window.location.href = `/portfolio/${service.slug}`;
                }
              }}
              className={`group absolute bottom-0 top-0 my-auto h-[370px] w-[265px] cursor-pointer overflow-hidden border bg-zinc-950 gpu-layer will-change-transform select-none sm:h-[460px] sm:w-[340px] md:h-[510px] md:w-[390px] lg:h-[550px] lg:w-[430px] ${
                isCenter
                  ? 'border-brand/65 ring-1 ring-brand/25 shadow-[0_18px_42px_rgba(0,0,0,0.85)]'
                  : 'border-white/12 shadow-[0_10px_24px_rgba(0,0,0,0.55)]'
              } ${!isVisible ? 'pointer-events-none' : ''}`}
            >
              <img
                ref={(el) => {
                  imgRefs.current[idx] = el;
                }}
                src={service.image}
                alt={service.title}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={handleDriveImageError}
                loading={isCenter || isAdjacent ? 'eager' : 'lazy'}
                decoding="async"
                style={{ objectPosition: service.imagePosition || 'center center' }}
                className="h-full w-full object-cover select-none transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Diagonal golden sheen sweep triggered on center arrival */}
              <div
                ref={(el) => {
                  sheenRefs.current[idx] = el;
                }}
                aria-hidden="true"
                style={{
                  opacity: 0,
                  background:
                    'linear-gradient(110deg, transparent 25%, rgba(255, 195, 110, 0.28) 50%, transparent 75%)',
                }}
                className="pointer-events-none absolute inset-0 z-10"
              />

              <div
                className={`absolute inset-0 transition-opacity duration-500 ${
                  isCenter
                    ? 'bg-gradient-to-t from-black/95 via-black/38 to-black/15 opacity-90 group-hover:opacity-95'
                    : 'bg-black/62 group-hover:bg-black/40'
                }`}
              />

              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="border border-brand/35 bg-black/80 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-brand">
                    {service.category}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-white/55">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="my-auto text-center">
                  <h3
                    data-gsap-card-text
                    className={`font-display font-bold uppercase tracking-[-0.04em] text-white transition-all duration-300 ${
                      isCenter
                        ? 'text-3xl leading-[0.94] drop-shadow-md sm:text-4xl'
                        : 'text-2xl leading-[0.95] opacity-85 sm:text-3xl'
                    }`}
                  >
                    {service.title}
                  </h3>
                  <p
                    data-gsap-card-text
                    className="mx-auto mt-3 line-clamp-2 max-w-xs text-xs leading-relaxed text-white/75 sm:text-sm"
                  >
                    {service.summary}
                  </p>
                </div>

                <div className="flex items-center justify-center">
                  <span
                    data-gsap-card-text
                    className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition-all duration-300 ${
                      isCenter
                        ? 'bg-brand text-black shadow-[0_6px_24px_rgba(255,138,0,0.35)] hover:scale-105 hover:bg-white group-hover:-translate-y-0.5'
                        : 'border border-white/25 bg-black/60 text-white opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    View the story
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Mobile overlay arrows */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          aria-label="Previous slide"
          className="absolute left-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition-all active:scale-95 hover:border-brand hover:text-brand sm:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          aria-label="Next slide"
          className="absolute right-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition-all active:scale-95 hover:border-brand hover:text-brand sm:hidden"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Animated expanding pill pagination dots */}
      <div className="mt-8 flex items-center justify-center gap-2.5" role="tablist" aria-label="Featured stories pagination">
        {items.map((item, idx) => (
          <button
            key={item.slug}
            type="button"
            role="tab"
            aria-selected={activeIndex === idx}
            aria-label={`Go to slide ${idx + 1}: ${item.title}`}
            onClick={() => setActiveIndex(idx)}
            className={`relative h-2 cursor-pointer overflow-hidden rounded-full transition-all duration-500 ${
              activeIndex === idx
                ? 'w-10 bg-white/20 shadow-[0_0_12px_rgba(255,138,0,0.45)]'
                : 'w-2 bg-white/20 hover:bg-white/45'
            }`}
          >
            {activeIndex === idx && (
              <span
                key={`progress-${activeIndex}`}
                className="block h-full w-full origin-left bg-brand"
                style={{ animation: 'carouselProgress2s 2s linear forwards' }}
              />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
