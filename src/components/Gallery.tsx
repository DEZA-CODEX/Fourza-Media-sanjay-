import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import type { GalleryItem } from '../data/gallery';
import type { CustomContainer } from '../data/siteContent';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import CameraBurstGallery from './CameraBurstGallery';
import CustomContainerRenderer from './CustomContainerRenderer';
import SiteFooter from './SiteFooter';
import SiteNavigation from './SiteNavigation';

type GalleryProps = {
  items: GalleryItem[];
  customContainers?: CustomContainer[];
};

export function GalleryPreview({ items }: GalleryProps) {
  return <CameraBurstGallery items={items} />;
}

function ProgressiveTileImage({
  src,
  alt,
  position,
  priority = false,
}: {
  src: string;
  alt: string;
  position?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'low'}
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={handleDriveImageError}
      style={{ objectPosition: position || 'center center' }}
      className={`block h-auto w-full select-none transition-transform duration-700 ease-out group-hover:scale-[1.05] ${
        loaded ? 'img-loaded' : 'img-loading'
      }`}
    />
  );
}

export default function Gallery({ items, customContainers = [] }: GalleryProps) {
  const mainRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const lightboxRef = useRef<HTMLElement | null>(null);

  const categories = useMemo(() => ['All', ...Array.from(new Set(items.map(({ category }) => category)))], [items]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const visibleItems = useMemo(
    () => (activeCategory === 'All' ? items : items.filter(({ category }) => category === activeCategory)),
    [activeCategory, items],
  );

  // GSAP header reveal on mount
  useEffect(() => {
    if (prefersReducedMotion() || !mainRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="gallery-header"]',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        },
      );
    }, mainRef);
    return () => ctx.revert();
  }, []);

  // GSAP staggered masonry reveal on initial load & every category filter change
  useEffect(() => {
    if (prefersReducedMotion() || !gridRef.current) return;
    const ctx = gsap.context(() => {
      const tiles = gsap.utils.toArray<HTMLElement>('.gallery-tile');
      if (tiles.length === 0) return;
      gsap.set(tiles, { opacity: 0, y: 28, scale: 0.97 });
      ScrollTrigger.batch(tiles, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'transform',
          });
        },
      });
      ScrollTrigger.refresh();
    }, gridRef);
    return () => ctx.revert();
  }, [activeCategory, visibleItems.length]);

  // GSAP smooth zoom-in when lightbox opens or changes image
  useEffect(() => {
    if (activeIndex === null || prefersReducedMotion() || !lightboxRef.current) return;
    gsap.fromTo(
      lightboxRef.current,
      { opacity: 0, scale: 0.94, y: 14 },
      { opacity: 1, scale: 1, y: 0, duration: 0.36, ease: 'power3.out' },
    );
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowRight') {
        setActiveIndex((index) => (index === null ? null : (index + 1) % visibleItems.length));
      }
      if (event.key === 'ArrowLeft') {
        setActiveIndex((index) => (index === null ? null : (index - 1 + visibleItems.length) % visibleItems.length));
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, visibleItems.length]);

  const openImage = visibleItems[activeIndex ?? -1];

  return (
    <>
      <SiteNavigation />
      <main ref={mainRef} className="relative min-h-screen overflow-hidden bg-black pb-24 pt-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_520px_240px_at_50%_180px,rgba(255,138,0,0.12),transparent_72%)]"
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-4xl">
            <p data-gsap="gallery-header" className="section-kicker">
              The Fourza archive · 01
            </p>
            <h1 data-gsap="gallery-header" className="section-title mt-5">
              A world in <span className="text-brand">moments.</span>
            </h1>
            <p
              data-gsap="gallery-header"
              className="mt-6 max-w-2xl text-sm leading-7 text-white/55 sm:text-base sm:leading-8"
            >
              A growing collection of celebrations, portraits and stories seen through the Fourza lens.
            </p>
          </div>

          <div
            data-gsap="gallery-header"
            className="mt-10 flex flex-wrap gap-2 border-y border-white/10 py-4"
            aria-label="Filter gallery by category"
          >
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                aria-pressed={activeCategory === category}
                onClick={() => {
                  setActiveCategory(category);
                  setActiveIndex(null);
                }}
                className={`cursor-pointer rounded-full border px-4 py-2 text-[9px] uppercase tracking-[0.17em] transition-all duration-300 active:scale-95 sm:text-[10px] ${
                  activeCategory === category
                    ? 'border-brand bg-brand text-black shadow-[0_0_18px_rgba(255,138,0,0.35)]'
                    : 'border-white/15 text-white/55 hover:-translate-y-0.5 hover:border-brand/50 hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div ref={gridRef} className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {visibleItems.map((item, index) => (
              <button
                type="button"
                key={`${activeCategory}-${item.src}-${index}`}
                onClick={() => setActiveIndex(index)}
                aria-label={`Open image: ${item.alt}`}
                style={{ contentVisibility: 'auto', containIntrinsicSize: '360px 420px' }}
                className="gallery-tile group mb-4 block w-full cursor-pointer break-inside-avoid overflow-hidden border border-white/10 bg-white/[0.02] text-left transition-all duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-[0_18px_40px_rgba(0,0,0,0.7),0_0_24px_rgba(255,138,0,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
              >
                <div className="relative overflow-hidden">
                  <ProgressiveTileImage
                    src={item.thumbnail ?? item.src}
                    alt={item.alt}
                    position={item.position}
                    priority={index < 6}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-95" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/12 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <span className="absolute bottom-4 left-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/90 transition-colors group-hover:text-brand">
                    {item.category}
                  </span>
                  <span className="absolute right-4 top-4 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full border border-white/30 bg-black/75 text-white opacity-0 transition-[transform,opacity,border-color,color] duration-300 group-hover:translate-y-0 group-hover:border-brand group-hover:text-brand group-hover:opacity-100">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
          {visibleItems.length === 0 && (
            <p className="py-16 text-center text-sm text-white/50">No images are available in this category yet.</p>
          )}
        </div>
        <div className="mt-16">
          <CustomContainerRenderer containers={customContainers} placement="gallery-bottom" />
        </div>
      </main>
      <SiteFooter />

      {openImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-4 sm:p-8"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveIndex(null);
          }}
        >
          <button
            type="button"
            aria-label="Close image viewer"
            onClick={() => setActiveIndex(null)}
            className="absolute right-4 top-4 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95 sm:right-8 sm:top-8"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Previous image"
            onClick={() =>
              setActiveIndex((index) => (index === null ? null : (index - 1 + visibleItems.length) % visibleItems.length))
            }
            className="absolute left-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95 sm:left-8"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <figure
            ref={lightboxRef}
            key={openImage.src}
            className="flex max-h-full max-w-6xl flex-col items-center justify-center"
          >
            <img
              src={openImage.src}
              alt={openImage.alt}
              referrerPolicy="no-referrer"
              onError={handleDriveImageError}
              className="max-h-[78vh] max-w-full object-contain shadow-2xl"
            />
            <figcaption className="mt-4 text-center text-[10px] uppercase tracking-[0.2em] text-white/60">
              {openImage.category} <span className="mx-2 text-brand">/</span> {openImage.alt}
            </figcaption>
          </figure>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => setActiveIndex((index) => (index === null ? null : (index + 1) % visibleItems.length))}
            className="absolute right-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95 sm:right-8"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  );
}
