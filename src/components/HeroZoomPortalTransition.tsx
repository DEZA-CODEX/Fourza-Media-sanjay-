import { useEffect, useRef, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { navigate } from '../lib/router';
import { smoothScrollTo } from '../lib/smoothScroll';

export type HeroStatItem = {
  value: string;
  target: number | null;
  suffix: string;
  label: string;
};

type HeroZoomPortalTransitionProps = {
  stats: HeroStatItem[];
};

const AMBIENT_STARS = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 19 + 7) % 96}%`,
  top: `${(i * 29 + 11) % 92}%`,
  size: i % 3 === 0 ? 3 : 2,
  opacity: 0.25 + (i % 4) * 0.14,
}));

/**
 * Crisp tall condensed grotesque SVG wordmark ("ENTER / FOURZA") in Anton matching lenis.dev.
 * The vertical stem of "T" in ENTER sits at (50.7%, 29%) so zooming into that transformOrigin
 * expands cleanly into a centered vertical white pillar before flooding the viewport.
 */
function EnterFourzaWordmark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 320"
      aria-hidden="true"
      className={className}
      fill="#F6F6F4"
    >
      <text
        x="300"
        y="142"
        textAnchor="middle"
        fontFamily="var(--font-condensed)"
        fontSize="152"
        letterSpacing="4"
      >
        ENTER
      </text>
      <text
        x="300"
        y="294"
        textAnchor="middle"
        fontFamily="var(--font-condensed)"
        fontSize="152"
        letterSpacing="4"
      >
        FOURZA
      </text>
    </svg>
  );
}

export default function HeroZoomPortalTransition({ stats }: HeroZoomPortalTransitionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const topLeftHeadlineRef = useRef<HTMLDivElement | null>(null);
  const bottomRightHeadlineRef = useRef<HTMLDivElement | null>(null);
  const portalWordmarkRef = useRef<HTMLDivElement | null>(null);
  const floodCurtainRef = useRef<HTMLDivElement | null>(null);
  const manifestoLayerRef = useRef<HTMLDivElement | null>(null);
  const manifestoItemsRef = useRef<HTMLDivElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sectionRef.current) return;

    const reduced = prefersReducedMotion();
    const mm = gsap.matchMedia();

    // Desktop (>= 1024px): Sticky scroll-scrubbed lenis.dev zoom-through letter portal
    mm.add('(min-width: 1024px)', () => {
      const runway = runwayRef.current;
      const sticky = stickyRef.current;
      const topLeft = topLeftHeadlineRef.current;
      const bottomRight = bottomRightHeadlineRef.current;
      const wordmark = portalWordmarkRef.current;
      const curtain = floodCurtainRef.current;
      const manifestoLayer = manifestoLayerRef.current;
      const manifestoItems = manifestoItemsRef.current;
      if (!runway || !sticky || !wordmark || !curtain || !manifestoLayer) return;

      if (reduced) {
        if (topLeft) gsap.set(topLeft, { opacity: 0 });
        if (bottomRight) gsap.set(bottomRight, { opacity: 0 });
        gsap.set(wordmark, { opacity: 0 });
        gsap.set(curtain, { scaleX: 1, opacity: 1 });
        gsap.set(manifestoLayer, { autoAlpha: 1 });
        return;
      }

      // Explicit StrictMode-safe baseline
      if (topLeft) gsap.set(topLeft, { x: 0, y: 0, opacity: 1, force3D: true });
      if (bottomRight) gsap.set(bottomRight, { x: 0, y: 0, opacity: 1, force3D: true });
      gsap.set(wordmark, {
        scale: 0.1,
        opacity: 0,
        transformOrigin: '50.7% 29%',
        force3D: true,
      });
      gsap.set(curtain, {
        scaleX: 0.34,
        opacity: 0,
        transformOrigin: '50% 50%',
        force3D: true,
      });
      gsap.set(manifestoLayer, { autoAlpha: 0, y: 24, force3D: true });

      const revealChildren = manifestoItems
        ? manifestoItems.querySelectorAll('[data-gsap="manifesto-item"]')
        : [];
      if (revealChildren.length > 0) {
        gsap.set(revealChildren, { y: 24, opacity: 0, force3D: true });
      }

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: runway,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.15,
          invalidateOnRefresh: true,
        },
      });

      // Phase 1 (0.00 -> 0.24): Corner headlines part steadily as ENTER FOURZA grows cleanly into readable focus
      if (topLeft) {
        tl.to(topLeft, { x: -34, y: -24, opacity: 0, duration: 0.24, ease: 'power1.inOut' }, 0.04);
      }
      if (bottomRight) {
        tl.to(bottomRight, { x: 34, y: 24, opacity: 0, duration: 0.24, ease: 'power1.inOut' }, 0.04);
      }

      // Phase 2 (0.02 -> 0.68): Controlled scroll-proportional zoom (slow scroll = slow zoom, fast scroll = fast zoom)
      tl.to(wordmark, { opacity: 1, duration: 0.08, ease: 'none' }, 0.02)
        .to(wordmark, { scale: 1.15, duration: 0.22, ease: 'none' }, 0.02)
        .to(wordmark, { scale: 4.8, duration: 0.22, ease: 'power1.in' }, 0.24)
        .to(wordmark, { scale: 18, duration: 0.22, ease: 'power1.in' }, 0.46);

      // Phase 3 (0.65 -> 0.79): Centered white T-stem pillar expands smoothly to flood 100% of screen
      tl.to(curtain, { opacity: 1, duration: 0.03, ease: 'none' }, 0.65)
        .to(wordmark, { opacity: 0, duration: 0.04, ease: 'none' }, 0.67)
        .to(
          curtain,
          {
            scaleX: 1,
            duration: 0.14,
            ease: 'power2.inOut',
          },
          0.66,
        );

      // Phase 4 (0.78 -> 0.92): Bright gallery-white Fourza editorial manifesto + stats + CTAs reveal crisply
      tl.to(
        manifestoLayer,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.12,
          ease: 'power2.out',
        },
        0.78,
      );

      if (revealChildren.length > 0) {
        tl.to(
          revealChildren,
          {
            y: 0,
            opacity: 1,
            duration: 0.12,
            stagger: 0.025,
            ease: 'power2.out',
          },
          0.79,
        );
      }

      // Phase 5 (0.92 -> 1.00): Clean hold breath before transitioning into Our Craft
      tl.to({}, { duration: 0.08 }, 0.92);
    });

    // Mobile & Tablet (< 1024px): Crisp fast non-sticky reveal
    mm.add('(max-width: 1023px)', () => {
      const mobileWrap = mobileWrapRef.current;
      if (!mobileWrap || reduced) return;

      const items = mobileWrap.querySelectorAll('[data-gsap="mobile-manifesto"]');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: mobileWrap,
              start: 'top 84%',
              once: true,
            },
          },
        );
      }
    });

    // Ensure triggers below refresh cleanly once mounted
    const rafId = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, []);

  const handlePortfolioClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate('/portfolio', { scrollTop: true });
  };

  const handleContactClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    smoothScrollTo('#contact', -84);
  };

  return (
    <header
      ref={sectionRef}
      aria-label="Fourza Media Manifesto Introduction"
      className="relative bg-black select-none"
    >
      {/* ================= DESKTOP (>= 1024px): LENIS.DEV ZOOM-THROUGH PORTAL RUNWAY ================= */}
      <div ref={runwayRef} className="relative hidden h-[420vh] lg:block">
        <div
          ref={stickyRef}
          style={{ contain: 'layout paint' }}
          className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden bg-black"
        >
          {/* Ambient deep cosmos / warm studio glow backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,138,0,0.12)_0%,rgba(44,63,66,0.12)_32%,transparent_58%)]"
          />

          {/* Subtle ambient dust particles matching lenis.dev dark cosmos */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {AMBIENT_STARS.map((star, idx) => (
              <span
                key={idx}
                className="absolute rounded-full bg-white"
                style={{
                  left: star.left,
                  top: star.top,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  opacity: star.opacity,
                }}
              />
            ))}
          </div>

          {/* Top-Left Giant Split Statement (matching "SO WE BUILT WEB SCROLLING" tall condensed Anton) */}
          <div
            ref={topLeftHeadlineRef}
            className="pointer-events-none absolute left-8 top-24 z-10 max-w-xl xl:left-14 xl:top-28 will-change-transform"
          >
            <p className="section-kicker mb-4">Creative media · Photography · Events</p>
            <h1 className="font-condensed text-[clamp(3.6rem,7vw,6.8rem)] uppercase leading-[0.9] tracking-[0.015em] text-white">
              We make
              <span className="mt-1 block text-brand">moments move.</span>
            </h1>
          </div>

          {/* Bottom-Right Counterweight Statement (matching "AS IT SHOULD BE") */}
          <div
            ref={bottomRightHeadlineRef}
            className="pointer-events-none absolute bottom-10 right-8 z-10 text-right xl:bottom-12 xl:right-14 will-change-transform"
          >
            <p className="font-condensed text-[clamp(3.2rem,6.4vw,6.2rem)] uppercase leading-[0.9] tracking-[0.015em] text-white/95">
              Like never
              <span className="block text-white/60">before.</span>
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-brand">
              Scroll to enter ↓
            </p>
          </div>

          {/* Center Zoom-Through Vector Wordmark ("ENTER / FOURZA") — ref directly on SVG box so 50.7% 29% hits T-stem */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <div ref={portalWordmarkRef} className="w-[min(46vw,540px)] will-change-transform">
              <EnterFourzaWordmark className="block h-auto w-full" />
            </div>
          </div>

          {/* Centered White Pillar -> Full-Screen Flood Curtain (GPU scaleX only — zero texture limit clipping) */}
          <div
            ref={floodCurtainRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-[#F6F6F4] will-change-transform"
          />

          {/* Revealed Bright Gallery-White Editorial Manifesto (matching lenis.dev 00:04 reveal!) */}
          <div
            ref={manifestoLayerRef}
            className="relative z-40 mx-auto flex h-full w-full max-w-6xl flex-col justify-center px-8 pt-16 xl:px-10 will-change-transform"
          >
            <div ref={manifestoItemsRef} className="max-w-5xl">
              <div data-gsap="manifesto-item" className="mb-6 flex items-center gap-3">
                <span className="h-[2px] w-7 bg-brand" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-black/55">
                  Fourza Media Private Limited · Coimbatore
                </span>
              </div>

              <p
                data-gsap="manifesto-item"
                className="font-sans text-[clamp(1.65rem,3.35vw,3.15rem)] font-medium leading-[1.24] tracking-[-0.025em] text-[#0A0A0A]"
              >
                Fourza Media is a{' '}
                <span className="font-semibold text-brand">creative production studio</span> that turns
                weddings, campus festivals, branding, and films into{' '}
                <span className="font-semibold text-brand">cinematic visual stories</span>. Engineered
                with precision, direction, and emotion for brands that refuse to blend in.
              </p>

              {/* Fourza Key Stats Strip on Crisp Light Editorial Canvas */}
              <div
                data-gsap="manifesto-item"
                className="mt-10 grid grid-cols-4 gap-6 border-t border-black/12 pt-7"
              >
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <div className="font-display text-3xl font-bold tracking-tight text-[#0A0A0A] xl:text-4xl">
                      {stat.value}
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-black/55">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Row */}
              <div data-gsap="manifesto-item" className="mt-9 flex flex-wrap items-center gap-4">
                <a
                  href="/portfolio"
                  onClick={handlePortfolioClick}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#0A0A0A] px-7 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-brand hover:text-black active:scale-95"
                >
                  <span>Explore Portfolio</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <a
                  href="#contact"
                  onClick={handleContactClick}
                  className="group inline-flex items-center gap-2.5 rounded-full border border-black/20 px-7 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0A0A0A] transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
                >
                  <span>Start a project</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MOBILE & TABLET (< 1024px): CLEAN FAST EDITORIAL REVEAL ================= */}
      <div ref={mobileWrapRef} className="lg:hidden">
        {/* Compact dark brand headline */}
        <div className="relative overflow-hidden bg-black px-5 py-14 sm:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,138,0,0.16),transparent_48%)]"
          />
          <div className="relative mx-auto max-w-3xl">
            <div data-gsap="mobile-manifesto">
              <p className="section-kicker">Creative media · Photography · Events</p>
            </div>
            <h1
              data-gsap="mobile-manifesto"
              className="mt-5 font-condensed text-[clamp(3rem,12vw,4.8rem)] uppercase leading-[0.92] tracking-[0.015em] text-white"
            >
              We make <span className="text-brand">moments</span> move.
            </h1>
          </div>
        </div>

        {/* Bright gallery-white manifesto band */}
        <div className="bg-[#F6F6F4] px-5 py-14 text-[#0A0A0A] sm:px-8">
          <div className="mx-auto max-w-3xl">
            <p
              data-gsap="mobile-manifesto"
              className="text-xl font-medium leading-[1.35] tracking-[-0.02em] text-[#0A0A0A] sm:text-2xl"
            >
              Fourza Media is a{' '}
              <span className="font-semibold text-brand">creative production studio</span> turning
              weddings, campus festivals, branding, and films into{' '}
              <span className="font-semibold text-brand">cinematic visual stories</span>.
            </p>

            <div
              data-gsap="mobile-manifesto"
              className="mt-8 grid grid-cols-2 gap-5 border-t border-black/12 pt-6"
            >
              {stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-display text-2xl font-bold tracking-tight text-[#0A0A0A]">
                    {stat.value}
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.15em] text-black/55">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div data-gsap="mobile-manifesto" className="mt-8 flex flex-wrap gap-3">
              <a
                href="/portfolio"
                onClick={handlePortfolioClick}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0A0A0A] px-6 py-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white"
              >
                Explore Portfolio
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                onClick={handleContactClick}
                className="inline-flex items-center gap-2 rounded-full border border-black/20 px-6 py-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0A0A0A]"
              >
                Start a project
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
