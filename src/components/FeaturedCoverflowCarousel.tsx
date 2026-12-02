import { useEffect, useRef, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { handleDriveImageError, toOptimizedImageUrl } from '../data/driveMedia';
import type { Service } from '../data/services';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { navigate } from '../lib/router';
import { smoothScrollTo } from '../lib/smoothScroll';

type FeaturedCoverflowCarouselProps = {
  items: Service[];
};

const FEATURED_BADGE_SLUGS = new Set([
  'college-events',
  'wedding-events',
  'creative-model-shoots',
]);

export default function FeaturedCoverflowCarousel({ items }: FeaturedCoverflowCarouselProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const activeCountRef = useRef<HTMLSpanElement | null>(null);

  const total = items.length;

  // Desktop (>= 1024px): lenis.dev-style scroll-driven horizontal showcase (pure GPU translate3d)
  useEffect(() => {
    if (total === 0 || !sectionRef.current) return;

    const reduced = prefersReducedMotion();
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const runway = runwayRef.current;
      const sticky = stickyRef.current;
      const track = trackRef.current;
      const progressBar = progressBarRef.current;
      if (!runway || !sticky || !track) return;

      const getTravelDistance = () => Math.max(0, track.scrollWidth - sticky.clientWidth);

      const syncRunwayHeight = () => {
        const travel = getTravelDistance();
        const nextHeight = Math.max(window.innerHeight + 400, Math.round(window.innerHeight + travel * 0.95));
        runway.style.height = `${nextHeight}px`;
      };

      syncRunwayHeight();

      if (reduced) {
        gsap.set(track, { x: 0 });
        if (progressBar) gsap.set(progressBar, { scaleX: 1 });
        return;
      }

      gsap.set(track, { x: 0, force3D: true });
      if (progressBar) {
        gsap.set(progressBar, { scaleX: 0, transformOrigin: 'left center', force3D: true });
      }

      const headerEls = sticky.querySelectorAll('[data-gsap="showcase-header"]');
      if (headerEls.length > 0) {
        gsap.fromTo(
          headerEls,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: runway,
              start: 'top 82%',
              once: true,
            },
          },
        );
      }

      let lastCountText = '01';
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: runway,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          invalidateOnRefresh: true,
          onRefreshInit: () => {
            syncRunwayHeight();
          },
          onUpdate: (self) => {
            if (!activeCountRef.current) return;
            const currentIdx = Math.min(total, Math.max(1, Math.round(self.progress * (total - 1)) + 1));
            const nextText = String(currentIdx).padStart(2, '0');
            if (nextText !== lastCountText) {
              lastCountText = nextText;
              activeCountRef.current.textContent = nextText;
            }
          },
        },
      });

      tl.to(
        track,
        {
          x: () => -getTravelDistance(),
          ease: 'none',
          duration: 1,
        },
        0,
      );

      if (progressBar) {
        tl.to(
          progressBar,
          {
            scaleX: 1,
            ease: 'none',
            duration: 1,
          },
          0,
        );
      }

      const rafId = window.requestAnimationFrame(() => {
        syncRunwayHeight();
        ScrollTrigger.refresh();
      });

      const onResize = () => {
        syncRunwayHeight();
        ScrollTrigger.refresh();
      };
      window.addEventListener('resize', onResize, { passive: true });

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
      };
    });

    return () => mm.revert();
  }, [total]);

  if (total === 0) return null;

  const openService = (event: MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(`/portfolio/${slug}`, { scrollTop: true });
  };

  const openAllServices = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate('/portfolio', { scrollTop: true });
  };

  const jumpToContact = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    smoothScrollTo('#contact', -84);
  };

  const renderCard = (service: Service, idx: number, mobile = false) => {
    const isFeatured = FEATURED_BADGE_SLUGS.has(service.slug) || idx === 0;
    return (
      <a
        key={`${service.slug}-${mobile ? 'm' : 'd'}`}
        href={`/portfolio/${service.slug}`}
        onClick={(e) => openService(e, service.slug)}
        data-cursor="view"
        className={`group block shrink-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${
          mobile ? 'w-[82vw] max-w-[420px] snap-start' : 'w-[460px] xl:w-[540px]'
        }`}
      >
        {/* Crisp 16:10 editorial media container (lenis.dev aesthetic) */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-white/12 bg-zinc-950 transition-colors duration-300 group-hover:border-brand/75">
          <img
            src={toOptimizedImageUrl(service.image, 900)}
            alt={service.title}
            width={540}
            height={338}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={handleDriveImageError}
            loading={idx < 3 ? 'eager' : 'lazy'}
            decoding="async"
            style={{ objectPosition: service.imagePosition || 'center center' }}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] select-none"
          />

          {/* Subtle vignette for badge contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 opacity-80 transition-opacity duration-300 group-hover:opacity-45"
          />

          {/* Top-right index + reveal arrow */}
          <div className="pointer-events-none absolute right-3.5 top-3.5 flex items-center gap-2">
            <span className="rounded-full border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-white/75">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="flex h-7 w-7 translate-y-1 items-center justify-center rounded-full bg-brand text-black opacity-0 transition-[transform,opacity] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* lenis.dev signature bottom-left FEATURED corner tag */}
          {isFeatured && (
            <span className="pointer-events-none absolute bottom-3.5 left-3.5 rounded-[3px] bg-brand px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-black">
              Featured
            </span>
          )}
        </div>

        {/* Clean metadata directly below the frame */}
        <div className="mt-4 flex items-baseline justify-between gap-4 pr-1">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-bold uppercase tracking-[-0.02em] text-white transition-colors duration-300 group-hover:text-brand xl:text-xl">
              {service.title}
            </h3>
            <p className="mt-1 truncate text-xs text-white/48 sm:text-[13px]">
              {service.category} · {service.summary}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 transition-colors duration-300 group-hover:text-brand">
            View ↗
          </span>
        </div>
      </a>
    );
  };

  return (
    <section
      id="selected-work"
      ref={sectionRef}
      aria-label="Featured Portfolio Horizontal Showcase"
      className="relative bg-black select-none"
    >
      {/* ================= DESKTOP (>= 1024px): LENIS.DEV SCROLL-DRIVEN HORIZONTAL SHOWCASE ================= */}
      <div
        ref={runwayRef}
        style={{ height: '2600px' }}
        className="relative hidden lg:block"
      >
        <div
          ref={stickyRef}
          style={{ contain: 'layout paint' }}
          className="sticky top-0 flex h-[100svh] w-full flex-col justify-center overflow-hidden bg-black pt-14"
        >
          {/* Subtle ambient radial studio glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,138,0,0.07)_0%,rgba(44,63,66,0.08)_30%,transparent_56%)]"
          />

          {/* Top Editorial Header Row */}
          <div className="relative z-10 mx-auto mb-8 flex w-full max-w-7xl items-end justify-between gap-8 px-8 xl:mb-10 xl:px-10">
            <div data-gsap="showcase-header" className="max-w-3xl">
              <p className="section-kicker">Selected portfolio · 02</p>
              <h2 className="mt-4 font-display text-[clamp(2.2rem,4.3vw,3.9rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em] text-white">
                Stories worth <span className="text-brand">staying for.</span>
              </h2>
            </div>

            <div data-gsap="showcase-header" className="flex items-center gap-6 pb-1">
              <div className="font-mono text-xs tracking-[0.2em] text-white/45">
                <span ref={activeCountRef} className="text-brand">
                  01
                </span>{' '}
                / {String(total).padStart(2, '0')}
              </div>
              <a
                href="/portfolio"
                onClick={openAllServices}
                className="group inline-flex items-center gap-2 border-b border-white/20 pb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75 transition-colors hover:border-brand hover:text-brand"
              >
                All services
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          {/* Horizontal Scroll Track (single GPU-accelerated translate3d layer) */}
          <div className="relative z-10 w-full overflow-visible">
            <div
              ref={trackRef}
              className="flex w-max items-start gap-7 pl-[max(2rem,calc((100vw-80rem)/2+2.5rem))] pr-20 will-change-transform xl:gap-8 xl:pr-28"
            >
              {items.map((service, idx) => renderCard(service, idx, false))}

              {/* lenis.dev signature closing CTA card at the end of the horizontal rail */}
              <div className="flex aspect-[16/10] w-[360px] shrink-0 flex-col items-start justify-center border-l border-white/12 pl-10 xl:w-[400px] xl:pl-12">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/50">
                  Want to see more?
                </p>
                <a
                  href="/portfolio"
                  onClick={openAllServices}
                  className="group mt-5 inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-black transition-colors duration-300 hover:bg-white active:scale-95"
                >
                  <span>Explore All Services</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <p className="mt-5 text-xs leading-6 text-white/45">
                  Planning an event or brand campaign?{' '}
                  <a
                    href="#contact"
                    onClick={jumpToContact}
                    className="border-b border-white/30 pb-0.5 text-white/80 transition-colors hover:border-brand hover:text-brand"
                  >
                    Work with Fourza
                  </a>
                </p>
              </div>
            </div>
          </div>

          {/* Bottom live horizontal scrub progress rail */}
          <div className="relative z-10 mx-auto mt-9 flex w-full max-w-7xl items-center justify-between gap-6 px-8 xl:mt-11 xl:px-10">
            <div className="relative h-[2px] flex-1 overflow-hidden bg-white/10">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-brand will-change-transform"
              />
            </div>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
              Scroll to explore →
            </span>
          </div>
        </div>
      </div>

      {/* ================= MOBILE & TABLET (< 1024px): NATIVE TOUCH HORIZONTAL SNAP RAIL ================= */}
      <div className="py-16 sm:py-20 lg:hidden">
        <div className="mx-auto mb-8 flex max-w-7xl flex-col gap-4 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div>
            <p className="section-kicker">Selected portfolio · 02</p>
            <h2 className="section-title mt-4">
              Stories worth <span className="text-brand">staying for.</span>
            </h2>
          </div>
          <a
            href="/portfolio"
            onClick={openAllServices}
            className="group inline-flex items-center gap-2 self-start border-b border-brand/50 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75 hover:text-brand sm:self-auto"
          >
            All services
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:px-8">
          {items.map((service, idx) => renderCard(service, idx, true))}

          <div className="flex w-[76vw] max-w-[320px] shrink-0 snap-start flex-col items-start justify-center rounded-[6px] border border-white/12 bg-zinc-950/80 p-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
              Want to see more?
            </p>
            <a
              href="/portfolio"
              onClick={openAllServices}
              className="mt-4 inline-flex items-center gap-2.5 rounded-full bg-brand px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black"
            >
              Explore All Services
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <p className="mt-4 text-xs text-white/50">
              Need a shoot or campaign?{' '}
              <a href="#contact" onClick={jumpToContact} className="underline hover:text-brand">
                Work with Fourza
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
