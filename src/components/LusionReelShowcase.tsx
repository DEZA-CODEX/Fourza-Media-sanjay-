import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { handleDriveImageError, toOptimizedImageUrl } from '../data/driveMedia';
import type { GalleryItem } from '../data/gallery';
import { gsap, prefersReducedMotion } from '../lib/gsap';
import { navigate } from '../lib/router';

type LusionReelShowcaseProps = {
  items: GalleryItem[];
};

const RIBBON_PRIMARY_PATH =
  'M -90 25 C 75 265, 235 280, 365 95 C 500 -95, 835 -55, 995 110 C 1140 260, 1305 80, 1525 145';

const RIBBON_SECONDARY_PATH =
  'M -60 145 C 205 190, 365 345, 340 570 C 315 795, 485 910, 770 888 C 1045 868, 1260 870, 1510 945';

function CrosshairRow({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none mx-auto grid w-full max-w-[1440px] grid-cols-4 px-6 sm:px-10 ${className}`}
    >
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className={`flex ${
            idx === 0
              ? 'justify-start'
              : idx === 3
                ? 'justify-end'
                : idx === 1
                  ? 'justify-center pr-8'
                  : 'justify-center pl-8'
          }`}
        >
          <svg
            data-gsap="crosshair-mark"
            width="13"
            height="13"
            viewBox="0 0 14 14"
            fill="none"
            className="text-white/35"
          >
            <path d="M7 1V13M1 7H13" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
          </svg>
        </div>
      ))}
    </div>
  );
}

/**
 * Isolated memoized 2-layer reel media crossfade so slide changes NEVER trigger
 * parent ScrollTrigger / SVG / sticky layout re-renders, and at most 2 <img> layers
 * live inside the 3D-warped stage at any moment.
 */
const ReelMediaLayers = memo(function ReelMediaLayers({
  frames,
  activeIndex,
  prevIndex,
}: {
  frames: GalleryItem[];
  activeIndex: number;
  prevIndex: number | null;
}) {
  const activeFrame = frames[activeIndex];
  const prevFrame = prevIndex !== null && prevIndex !== activeIndex ? frames[prevIndex] : null;
  if (!activeFrame) return null;

  return (
    <>
      {prevFrame && (
        <img
          key={`prev-${prevFrame.src}`}
          src={toOptimizedImageUrl(prevFrame.thumbnail ?? prevFrame.src, 900)}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleDriveImageError}
          draggable={false}
          width={900}
          height={562}
          style={{ objectPosition: prevFrame.position || 'center center' }}
          className="absolute inset-0 z-0 h-full w-full object-cover select-none"
        />
      )}
      <img
        key={`active-${activeFrame.src}`}
        src={toOptimizedImageUrl(activeFrame.thumbnail ?? activeFrame.src, 900)}
        alt={activeFrame.alt}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={handleDriveImageError}
        draggable={false}
        width={900}
        height={562}
        style={{ objectPosition: activeFrame.position || 'center center' }}
        className="absolute inset-0 z-10 h-full w-full object-cover animate-fade-in select-none"
      />
    </>
  );
});

export default function LusionReelShowcase({ items }: LusionReelShowcaseProps) {
  const reelFrames = useMemo(() => {
    const seen = new Set<string>();
    const unique: GalleryItem[] = [];
    for (const item of items) {
      const key = item.thumbnail ?? item.src;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
      if (unique.length >= 10) break;
    }
    return unique;
  }, [items]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const reelCardRef = useRef<HTMLDivElement | null>(null);
  const dockSlotRef = useRef<HTMLDivElement | null>(null);
  const playWordRef = useRef<HTMLSpanElement | null>(null);
  const playPillRef = useRef<HTMLSpanElement | null>(null);
  const reelWordRef = useRef<HTMLSpanElement | null>(null);
  const overlayScrimRef = useRef<HTMLDivElement | null>(null);
  const dockedBadgeRef = useRef<HTMLDivElement | null>(null);
  const kickerRef = useRef<HTMLDivElement | null>(null);
  const headlineLine1Ref = useRef<HTMLSpanElement | null>(null);
  const headlineLine2Ref = useRef<HTMLSpanElement | null>(null);
  const editorialBlockRef = useRef<HTMLDivElement | null>(null);
  const ribbonPrimaryWrapRef = useRef<SVGGElement | null>(null);
  const ribbonSecondaryWrapRef = useRef<SVGGElement | null>(null);
  const primaryPathRef = useRef<SVGPathElement | null>(null);
  const secondaryPathRef = useRef<SVGPathElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);
  const isScrollingRef = useRef(false);

  const [slideState, setSlideState] = useState<{ current: number; prev: number | null }>({
    current: 0,
    prev: null,
  });
  const [isInView, setIsInView] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPaused, setLightboxPaused] = useState(false);
  const [hiResLoadedSrc, setHiResLoadedSrc] = useState<string | null>(null);

  const totalFrames = reelFrames.length;
  const safeSlide = totalFrames > 0 ? slideState.current % totalFrames : 0;
  const prevSlide = slideState.prev !== null && totalFrames > 0 ? slideState.prev % totalFrames : null;

  // Pause auto-cycling whenever offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { rootMargin: '120px 0px', threshold: 0.02 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Avoid React slide re-renders while the user is actively scrolling for locked 60/120fps
  useEffect(() => {
    let settleTimer: number | null = null;
    const onScroll = () => {
      isScrollingRef.current = true;
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        isScrollingRef.current = false;
      }, 180);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
    };
  }, []);

  // Preload next thumbnail silently so transitions are always 0ms instant
  useEffect(() => {
    if ((!isInView && !lightboxOpen) || totalFrames <= 1) return;
    const nextItem = reelFrames[(safeSlide + 1) % totalFrames];
    const url = lightboxOpen ? nextItem?.src : (nextItem?.thumbnail ?? nextItem?.src);
    if (!url) return;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  }, [isInView, lightboxOpen, reelFrames, safeSlide, totalFrames]);

  // Smooth reel cut cadence (2.1s preview, 3s fullscreen)
  useEffect(() => {
    if (totalFrames <= 1) return;
    if (!lightboxOpen && (!isInView || prefersReducedMotion())) return;
    if (lightboxOpen && lightboxPaused) return;

    const intervalMs = lightboxOpen ? 3000 : 2100;
    const id = window.setInterval(() => {
      if (!lightboxOpen && isScrollingRef.current) return;
      setSlideState((s) => ({
        prev: s.current % totalFrames,
        current: (s.current + 1) % totalFrames,
      }));
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [isInView, lightboxOpen, lightboxPaused, totalFrames]);

  const goPrevSlide = useCallback(() => {
    if (totalFrames <= 1) return;
    setSlideState((s) => ({
      prev: s.current % totalFrames,
      current: (s.current - 1 + totalFrames) % totalFrames,
    }));
  }, [totalFrames]);

  const goNextSlide = useCallback(() => {
    if (totalFrames <= 1) return;
    setSlideState((s) => ({
      prev: s.current % totalFrames,
      current: (s.current + 1) % totalFrames,
    }));
  }, [totalFrames]);

  const jumpToSlide = useCallback(
    (idx: number) => {
      if (totalFrames <= 0) return;
      setSlideState((s) => ({ prev: s.current % totalFrames, current: idx % totalFrames }));
    },
    [totalFrames],
  );

  const openReelPlayer = useCallback(() => {
    setLightboxPaused(false);
    setLightboxOpen(true);
  }, []);

  const closeReelPlayer = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  // Keyboard navigation + body scroll lock for fullscreen showreel modal
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeReelPlayer();
      else if (event.key === 'ArrowLeft') goPrevSlide();
      else if (event.key === 'ArrowRight') goNextSlide();
      else if (event.key === ' ') {
        event.preventDefault();
        setLightboxPaused((p) => !p);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeReelPlayer, goNextSlide, goPrevSlide, lightboxOpen]);

  // GSAP ScrollTrigger — GPU-composited transforms + lightweight 2-path SVG sweep
  useEffect(() => {
    if (totalFrames === 0 || !sectionRef.current) return;

    const reduced = prefersReducedMotion();
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const runway = runwayRef.current;
      const stage = stickyStageRef.current;
      const card = reelCardRef.current;
      const dock = dockSlotRef.current;
      const primaryPath = primaryPathRef.current;
      const secondaryPath = secondaryPathRef.current;
      if (!runway || !stage || !card || !dock) return;

      const primaryLen = primaryPath?.getTotalLength() ?? 2200;
      const secondaryLen = secondaryPath?.getTotalLength() ?? 2400;

      const getMorphMetrics = () => {
        const stageRect = stage.getBoundingClientRect();
        const dockRect = dock.getBoundingClientRect();
        const cardCenterX = stageRect.left + stageRect.width / 2;
        const cardCenterY = stageRect.top + stageRect.height / 2;
        const dockCenterX = dockRect.left + dockRect.width / 2;
        const dockCenterY = dockRect.top + dockRect.height / 2;
        const baseW = card.offsetWidth || 1;
        const baseH = card.offsetHeight || 1;
        const scale = Math.min(dockRect.width / baseW, dockRect.height / baseH);
        return {
          x: dockCenterX - cardCenterX,
          y: dockCenterY - cardCenterY,
          scale: Math.max(0.28, Math.min(0.65, scale)),
        };
      };

      if (reduced) {
        const m = getMorphMetrics();
        gsap.set(card, { x: m.x, y: m.y, scale: m.scale });
        if (playWordRef.current) gsap.set(playWordRef.current, { opacity: 0 });
        if (playPillRef.current) gsap.set(playPillRef.current, { opacity: 0 });
        if (reelWordRef.current) gsap.set(reelWordRef.current, { opacity: 0 });
        if (overlayScrimRef.current) gsap.set(overlayScrimRef.current, { opacity: 0.25 });
        if (dockedBadgeRef.current) gsap.set(dockedBadgeRef.current, { opacity: 1, y: 0 });
        if (kickerRef.current) gsap.set(kickerRef.current, { opacity: 1, y: 0 });
        if (headlineLine1Ref.current) gsap.set(headlineLine1Ref.current, { yPercent: 0, opacity: 1 });
        if (headlineLine2Ref.current) gsap.set(headlineLine2Ref.current, { yPercent: 0, opacity: 1 });
        if (editorialBlockRef.current) gsap.set(editorialBlockRef.current, { opacity: 1, y: 0 });
        if (primaryPath) gsap.set(primaryPath, { strokeDasharray: primaryLen, strokeDashoffset: primaryLen });
        if (secondaryPath) gsap.set(secondaryPath, { strokeDasharray: secondaryLen, strokeDashoffset: 0 });
        return;
      }

      // Pure transform/opacity baseline — NO animated borderRadius so card stays 100% on GPU compositor
      gsap.set(card, {
        x: 0,
        y: 0,
        scale: 1,
        rotateX: 0,
        rotateY: 0,
        rotateZ: 0,
        skewX: 0,
        transformPerspective: 1500,
        transformOrigin: 'center center',
        force3D: true,
      });

      if (playWordRef.current) gsap.set(playWordRef.current, { x: 0, opacity: 1 });
      if (playPillRef.current) gsap.set(playPillRef.current, { scale: 1, opacity: 1 });
      if (reelWordRef.current) gsap.set(reelWordRef.current, { x: 0, opacity: 1 });
      if (overlayScrimRef.current) gsap.set(overlayScrimRef.current, { opacity: 0.52 });
      if (dockedBadgeRef.current) gsap.set(dockedBadgeRef.current, { opacity: 0, y: 12 });

      if (kickerRef.current) gsap.set(kickerRef.current, { opacity: 0, y: 18 });
      if (headlineLine1Ref.current) gsap.set(headlineLine1Ref.current, { yPercent: 112, opacity: 0 });
      if (headlineLine2Ref.current) gsap.set(headlineLine2Ref.current, { yPercent: 112, opacity: 0 });
      if (editorialBlockRef.current) gsap.set(editorialBlockRef.current, { opacity: 0, y: 36 });

      if (primaryPath) gsap.set(primaryPath, { strokeDasharray: primaryLen, strokeDashoffset: primaryLen });
      if (secondaryPath) gsap.set(secondaryPath, { strokeDasharray: secondaryLen, strokeDashoffset: secondaryLen });
      if (ribbonPrimaryWrapRef.current) gsap.set(ribbonPrimaryWrapRef.current, { y: 0, opacity: 1 });
      if (ribbonSecondaryWrapRef.current) gsap.set(ribbonSecondaryWrapRef.current, { y: 20, opacity: 0.96 });

      const crosshairs = stage.querySelectorAll('[data-gsap="crosshair-mark"]');

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: runway,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          invalidateOnRefresh: true,
        },
      });

      // Phase 1: PLAY (▶) REEL parts cleanly
      if (playWordRef.current) {
        tl.to(playWordRef.current, { x: -44, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.05);
      }
      if (playPillRef.current) {
        tl.to(playPillRef.current, { scale: 0.62, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.06);
      }
      if (reelWordRef.current) {
        tl.to(reelWordRef.current, { x: 44, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.05);
      }
      if (overlayScrimRef.current) {
        tl.to(overlayScrimRef.current, { opacity: 0.24, duration: 0.3, ease: 'power1.inOut' }, 0.1);
      }

      // Phase 2: Primary top sweeping ribbon + 3D perspective bend
      if (primaryPath) {
        tl.to(primaryPath, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.inOut' }, 0.05);
      }
      if (ribbonPrimaryWrapRef.current) {
        tl.to(ribbonPrimaryWrapRef.current, { y: -115, opacity: 0.16, duration: 0.42, ease: 'power2.inOut' }, 0.42);
      }

      tl.to(
        card,
        {
          x: () => getMorphMetrics().x * 0.44,
          y: () => getMorphMetrics().y * 0.52,
          scale: 0.72,
          rotateX: 15,
          rotateY: -12,
          rotateZ: -6,
          skewX: -2.5,
          duration: 0.42,
          ease: 'power2.inOut',
        },
        0.08,
      );

      if (crosshairs.length > 0) {
        tl.to(crosshairs, { rotation: 90, duration: 0.6, stagger: 0.02, ease: 'power1.inOut' }, 0.12);
      }

      // Phase 3: Unwind 3D warp & land pixel-exact on bottom-left dock slot
      tl.to(
        card,
        {
          x: () => getMorphMetrics().x,
          y: () => getMorphMetrics().y,
          scale: () => getMorphMetrics().scale,
          rotateX: 0,
          rotateY: 0,
          rotateZ: 0,
          skewX: 0,
          duration: 0.36,
          ease: 'power3.out',
        },
        0.5,
      );

      if (secondaryPath) {
        tl.to(secondaryPath, { strokeDashoffset: 0, duration: 0.52, ease: 'power2.inOut' }, 0.34);
      }
      if (ribbonSecondaryWrapRef.current) {
        tl.to(ribbonSecondaryWrapRef.current, { y: -16, duration: 0.5, ease: 'sine.inOut' }, 0.38);
      }

      if (kickerRef.current) {
        tl.to(kickerRef.current, { opacity: 1, y: 0, duration: 0.22, ease: 'power3.out' }, 0.44);
      }
      if (headlineLine1Ref.current) {
        tl.to(headlineLine1Ref.current, { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, 0.47);
      }
      if (headlineLine2Ref.current) {
        tl.to(headlineLine2Ref.current, { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, 0.54);
      }
      if (editorialBlockRef.current) {
        tl.to(editorialBlockRef.current, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }, 0.58);
      }
      if (dockedBadgeRef.current) {
        tl.to(dockedBadgeRef.current, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.7);
      }

      tl.to({}, { duration: 0.14 }, 0.86);
    });

    mm.add('(max-width: 1023px)', () => {
      const mobileWrap = mobileWrapRef.current;
      if (!mobileWrap || reduced) return;

      const revealEls = mobileWrap.querySelectorAll('[data-gsap="mobile-reel-reveal"]');
      if (revealEls.length > 0) {
        gsap.fromTo(
          revealEls,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: mobileWrap,
              start: 'top 82%',
              once: true,
            },
          },
        );
      }
    });

    return () => mm.revert();
  }, [totalFrames]);

  if (totalFrames === 0) return null;

  const activeItem = reelFrames[safeSlide];

  return (
    <>
      <section
        ref={sectionRef}
        id="showreel"
        aria-label="Fourza Media interactive showreel"
        className="relative bg-black select-none"
      >
        {/* ================= DESKTOP (>= 1024px): LUSION STICKY 3D SCROLL-MORPH RUNWAY ================= */}
        <div ref={runwayRef} className="relative hidden h-[240vh] lg:block">
          <div
            ref={stickyStageRef}
            style={{ contain: 'layout paint' }}
            className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden bg-black"
          >
            {/* Subtle dark studio ambient lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,138,0,0.08)_0%,rgba(44,63,66,0.09)_30%,transparent_56%)]"
            />

            {/* Top architectural + crosshair rail */}
            <div className="relative z-10 pt-20">
              <CrosshairRow />
            </div>

            {/* Lightweight 2-path Sweeping Fourza #FF8A00 Ribbon (75% less SVG rasterization) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            >
              <defs>
                <linearGradient id="fourzaRibbonGradPrimary" x1="0%" y1="0%" x2="100%" y2="30%">
                  <stop offset="0%" stopColor="#FF6A00" />
                  <stop offset="50%" stopColor="#FF8A00" />
                  <stop offset="82%" stopColor="#FFB347" />
                  <stop offset="100%" stopColor="#FF7A00" />
                </linearGradient>
                <linearGradient id="fourzaRibbonGradSecondary" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FF8A00" />
                  <stop offset="45%" stopColor="#FF6A00" />
                  <stop offset="78%" stopColor="#FFA938" />
                  <stop offset="100%" stopColor="#FF8A00" />
                </linearGradient>
              </defs>

              <g ref={ribbonPrimaryWrapRef}>
                <path
                  ref={primaryPathRef}
                  d={RIBBON_PRIMARY_PATH}
                  fill="none"
                  stroke="url(#fourzaRibbonGradPrimary)"
                  strokeWidth="24"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              <g ref={ribbonSecondaryWrapRef}>
                <path
                  ref={secondaryPathRef}
                  d={RIBBON_SECONDARY_PATH}
                  fill="none"
                  stroke="url(#fourzaRibbonGradSecondary)"
                  strokeWidth="26"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>

            {/* Editorial Split Grid (Top 2-line Headline + Bottom-Left Dock Anchor + Bottom-Right Copy & Pill CTA) */}
            <div className="pointer-events-none absolute inset-0 z-20 mx-auto flex h-full w-full max-w-7xl flex-col justify-between px-8 pb-10 pt-20 xl:px-10 xl:pb-12 xl:pt-24">
              <div>
                <div ref={kickerRef} className="mb-2.5 lg:pl-[14%]">
                  <p className="section-kicker">Captured through our lens · 03</p>
                </div>
                <h2 className="font-display text-[clamp(2.4rem,5.3vw,5.15rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em] text-white">
                  <span className="block overflow-hidden lg:pl-[14%]">
                    <span ref={headlineLine1Ref} className="block will-change-transform">
                      Life, in <span className="text-brand">frames.</span>
                    </span>
                  </span>
                  <span className="mt-1 block overflow-hidden">
                    <span ref={headlineLine2Ref} className="block will-change-transform">
                      In pure motion.
                    </span>
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-12 items-end gap-10">
                <div className="col-span-5 flex items-end">
                  <div
                    ref={dockSlotRef}
                    aria-hidden="true"
                    className="aspect-[16/10] w-[min(100%,58vh)]"
                  />
                </div>

                <div
                  ref={editorialBlockRef}
                  className="pointer-events-auto col-span-6 col-start-7 pb-2 will-change-transform"
                >
                  <p className="max-w-xl text-[0.98rem] leading-[1.7] text-white/75 xl:text-[1.1rem] xl:leading-[1.75]">
                    We combine cinematography, candid storytelling, event coverage, and visual direction to craft
                    frames that feel alive and unmistakable. From grand college stages to intimate celebrations, every
                    shot is engineered to hold attention.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <a
                      href="/gallery"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        navigate('/gallery', { scrollTop: true });
                      }}
                      className="group inline-flex items-center gap-3.5 rounded-full border border-white/20 bg-zinc-950/90 px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
                    >
                      <span className="h-2 w-2 rounded-full bg-brand transition-colors duration-300 group-hover:bg-black" />
                      <span>View Full Gallery</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>

                    <button
                      type="button"
                      onClick={openReelPlayer}
                      className="group inline-flex cursor-pointer items-center gap-2.5 border-b border-white/25 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70 transition-colors hover:border-brand hover:text-brand"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-brand" />
                      <span>Open Reel Player</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Center Morphing 3D Perspective Showreel Card (GPU transform only — no animated borderRadius or giant blur shadow) */}
            <div
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
              style={{ perspective: '1500px' }}
            >
              <div
                ref={reelCardRef}
                role="button"
                tabIndex={0}
                onClick={openReelPlayer}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openReelPlayer();
                  }
                }}
                aria-label="Play Fourza Media full-screen showreel"
                className="group pointer-events-auto relative aspect-[16/10] w-[min(88vw,112vh,1160px)] cursor-pointer overflow-hidden rounded-[28px] border border-white/15 bg-zinc-950 shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand will-change-transform"
              >
                <ReelMediaLayers frames={reelFrames} activeIndex={safeSlide} prevIndex={prevSlide} />

                <div
                  ref={overlayScrimRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.34)_0%,rgba(0,0,0,0.68)_100%)]"
                />

                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-6 px-6 sm:gap-10">
                  <span
                    ref={playWordRef}
                    className="font-display text-[clamp(2.2rem,5.6vw,5.4rem)] font-bold uppercase tracking-[0.06em] text-white will-change-transform"
                  >
                    PLAY
                  </span>

                  <span ref={playPillRef} className="inline-flex will-change-transform">
                    <span className="flex h-16 w-24 items-center justify-center rounded-full bg-white text-black shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:bg-brand sm:h-20 sm:w-28">
                      <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
                    </span>
                  </span>

                  <span
                    ref={reelWordRef}
                    className="font-display text-[clamp(2.2rem,5.6vw,5.4rem)] font-bold uppercase tracking-[0.06em] text-white will-change-transform"
                  >
                    REEL
                  </span>
                </div>

                {/* Docked state micro-HUD badge */}
                <div
                  ref={dockedBadgeRef}
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-6 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-9"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-2.5 text-lg font-mono font-semibold uppercase tracking-[0.22em] text-brand">
                      <Sparkles className="h-5 w-5 shrink-0" />
                      {activeItem?.category ?? 'FOURZA REEL'}
                    </span>
                    <p className="mt-1.5 max-w-xl truncate text-2xl font-medium text-white">
                      {activeItem?.alt ?? 'Fourza Media visual reel'}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-3 rounded-full border border-white/30 bg-black/85 px-6 py-3 text-base font-mono font-semibold uppercase tracking-[0.18em] text-white">
                    <Play className="h-5 w-5 fill-brand text-brand" />
                    PLAY REEL
                  </span>
                </div>

                {/* Live reel frame progress rail */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex h-[3px] gap-1 bg-black/40 px-1"
                >
                  {reelFrames.map((frame, idx) => (
                    <div key={`${frame.src}-bar-${idx}`} className="h-full flex-1 overflow-hidden bg-white/15">
                      <div
                        className={`h-full bg-brand ${
                          idx < safeSlide ? 'w-full opacity-90' : idx === safeSlide ? 'w-full opacity-100' : 'w-0'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom architectural + crosshair rail */}
            <div className="relative z-10 pb-6">
              <CrosshairRow />
            </div>
          </div>
        </div>

        {/* ================= MOBILE & TABLET (< 1024px): CLEAN RESPONSIVE LUSION FLOW ================= */}
        <div ref={mobileWrapRef} className="relative overflow-hidden py-16 sm:py-20 lg:hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 800 540"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          >
            <path
              d="M -40 45 C 120 210, 260 40, 440 160 C 610 275, 670 390, 860 320"
              fill="none"
              stroke="#FF8A00"
              strokeWidth="16"
              strokeLinecap="round"
            />
          </svg>

          <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8">
            <div data-gsap="mobile-reel-reveal" className="mb-5">
              <CrosshairRow className="px-0" />
            </div>

            <div
              data-gsap="mobile-reel-reveal"
              role="button"
              tabIndex={0}
              onClick={openReelPlayer}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openReelPlayer();
                }
              }}
              aria-label="Play Fourza Media full-screen showreel"
              className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-xl"
            >
              <ReelMediaLayers frames={reelFrames} activeIndex={safeSlide} prevIndex={prevSlide} />
              <div className="pointer-events-none absolute inset-0 z-20 bg-black/45" />
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-4 px-4">
                <span className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-white sm:text-4xl">
                  PLAY
                </span>
                <span className="flex h-12 w-16 items-center justify-center rounded-full bg-white text-black shadow-lg sm:h-14 sm:w-20">
                  <Play className="ml-0.5 h-5 w-5 fill-current sm:h-6 sm:w-6" />
                </span>
                <span className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-white sm:text-4xl">
                  REEL
                </span>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex h-[3px] gap-1 bg-black/50 px-1">
                {reelFrames.map((frame, idx) => (
                  <div key={`${frame.src}-mbar-${idx}`} className="h-full flex-1 bg-white/15">
                    <div className={`h-full bg-brand ${idx <= safeSlide ? 'w-full' : 'w-0'}`} />
                  </div>
                ))}
              </div>
            </div>

            <div data-gsap="mobile-reel-reveal" className="mt-10">
              <p className="section-kicker">Captured through our lens · 03</p>
              <h2 className="mt-4 font-display text-[clamp(2.3rem,9vw,3.6rem)] font-bold uppercase leading-[0.94] tracking-[-0.03em] text-white">
                Life, in <span className="text-brand">frames.</span>
                <span className="mt-1 block">In pure motion.</span>
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base sm:leading-8">
                We combine cinematography, candid storytelling, event coverage, and visual direction to craft frames
                that feel alive and unmistakable.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href="/gallery"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigate('/gallery', { scrollTop: true });
                  }}
                  className="group inline-flex items-center gap-3 rounded-full border border-white/20 bg-zinc-950/90 px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-brand hover:bg-brand hover:text-black"
                >
                  <span className="h-2 w-2 rounded-full bg-brand group-hover:bg-black" />
                  <span>View Full Gallery</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={openReelPlayer}
                  className="inline-flex cursor-pointer items-center gap-2 border-b border-white/25 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75 hover:border-brand hover:text-brand"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-brand" />
                  Open Reel Player
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FULL-SCREEN FOURZA SHOWREEL LIGHTBOX PLAYER ================= */}
      {lightboxOpen && activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fourza Media Showreel Player"
          className="fixed inset-0 z-[120] flex flex-col justify-between bg-black/[0.97] p-4 animate-fade-in sm:p-8"
          onClick={closeReelPlayer}
        >
          <div className="mx-auto w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex gap-1.5">
              {reelFrames.map((frame, idx) => (
                <button
                  key={`${frame.src}-lb-${idx}`}
                  type="button"
                  onClick={() => jumpToSlide(idx)}
                  aria-label={`Jump to reel frame ${idx + 1}`}
                  className="h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={`h-full rounded-full bg-brand ${
                      idx < safeSlide ? 'w-full opacity-75' : idx === safeSlide ? 'w-full' : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-brand">
                  Fourza Reel · {String(safeSlide + 1).padStart(2, '0')} / {String(totalFrames).padStart(2, '0')}
                </p>
                <p className="mt-0.5 text-sm font-medium text-white sm:text-base">{activeItem.alt}</p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLightboxPaused((p) => !p)}
                  aria-label={lightboxPaused ? 'Resume showreel playback' : 'Pause showreel playback'}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-[10px] font-mono uppercase tracking-[0.18em] text-white/85 transition-colors hover:border-brand hover:text-brand"
                >
                  {lightboxPaused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{lightboxPaused ? 'Play' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={closeReelPlayer}
                  aria-label="Close showreel player"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-brand hover:bg-brand hover:text-black"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <div
            className="relative mx-auto my-4 flex h-[72vh] w-full max-w-6xl items-center justify-center overflow-hidden rounded-2xl border border-white/12 bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeItem.thumbnail ?? activeItem.src}
              alt={activeItem.alt}
              referrerPolicy="no-referrer"
              onError={handleDriveImageError}
              className="h-full w-full object-contain select-none"
            />
            {activeItem.src !== activeItem.thumbnail && (
              <img
                key={activeItem.src}
                src={activeItem.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onLoad={() => setHiResLoadedSrc(activeItem.src)}
                onError={handleDriveImageError}
                className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 select-none ${
                  hiResLoadedSrc === activeItem.src ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {totalFrames > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrevSlide}
                  aria-label="Previous reel frame"
                  className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white transition-colors hover:border-brand hover:bg-brand hover:text-black sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNextSlide}
                  aria-label="Next reel frame"
                  className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white transition-colors hover:border-brand hover:bg-brand hover:text-black sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          <div
            className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="rounded-full border border-brand/40 bg-brand/10 px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-brand">
              {activeItem.category}
            </span>
            <a
              href="/gallery"
              onClick={(e) => {
                closeReelPlayer();
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigate('/gallery', { scrollTop: true });
              }}
              className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80 transition-colors hover:text-brand"
            >
              <span>Explore All Gallery Frames</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      )}
    </>
  );
}
