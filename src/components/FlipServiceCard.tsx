import { useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import type { Service } from '../data/services';
import { gsap, prefersReducedMotion } from '../lib/gsap';

type FlipServiceCardProps = {
  service: Service;
  index: number;
};

export default function FlipServiceCard({ service, index }: FlipServiceCardProps) {
  const [hovered, setHovered] = useState(false);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const lastTouchRef = useRef(0);

  const triggerSpin = () => {
    if (prefersReducedMotion()) return;
    const el = innerRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { rotateY: 0 },
      {
        rotateY: 360,
        duration: 0.75,
        ease: 'power2.inOut',
        overwrite: 'auto',
        onComplete: () => {
          gsap.set(el, { rotateY: 0 });
        },
      },
    );
  };

  const handleMouseEnter = () => {
    setHovered(true);
    triggerSpin();
  };

  const handleMouseLeave = () => {
    setHovered(false);
  };

  const handleTouchStart = () => {
    lastTouchRef.current = Date.now();
    triggerSpin();
  };

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (prefersReducedMotion()) return;
    if (Date.now() - lastTouchRef.current < 500) {
      event.preventDefault();
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
      navTimerRef.current = window.setTimeout(() => {
        window.location.href = `/portfolio/${service.slug}`;
      }, 420);
    }
  };

  return (
    <a
      href={`/portfolio/${service.slug}`}
      data-gsap="portfolio-card"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onClick={handleNavigate}
      style={{ perspective: '1200px' }}
      className="portfolio-card group relative block min-h-[450px] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-black"
    >
      <div
        ref={innerRef}
        className="relative flex h-full min-h-[450px] w-full flex-col justify-between overflow-hidden border border-white/12 bg-zinc-950 p-6 transition-colors duration-500 group-hover:border-brand/60 sm:p-7"
        style={{
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'visible',
          WebkitBackfaceVisibility: 'visible',
          willChange: 'transform',
          boxShadow: hovered
            ? '0 30px 60px -15px rgba(0, 0, 0, 0.85), 0 0 35px rgba(255, 138, 0, 0.25)'
            : '0 10px 30px -10px rgba(0, 0, 0, 0.55)',
          transition: 'box-shadow 400ms ease, border-color 400ms ease',
        }}
      >
        <img
          src={service.image}
          alt=""
          loading={index < 3 ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleDriveImageError}
          draggable={false}
          style={{ objectPosition: service.imagePosition || 'center center' }}
          className={`absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-700 ease-out select-none ${
            hovered ? 'scale-105 opacity-60' : 'scale-100 opacity-38'
          }`}
        />

        {/* Diagonal glass sheen sweep on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: hovered
              ? 'linear-gradient(105deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 40%, transparent 60%)'
              : 'none',
            opacity: hovered ? 0.8 : 0,
          }}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <span className="text-[9px] uppercase tracking-[0.25em] text-white/70">{service.category}</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-all duration-300 group-hover:scale-105 group-hover:border-brand group-hover:bg-brand group-hover:text-black">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>

        <div className="relative z-10 mt-auto">
          <div className="mb-4 font-mono text-[10px] tracking-[0.2em] text-brand">
            {String(index + 1).padStart(2, '0')}
          </div>
          <h2 className="font-display text-3xl font-bold uppercase leading-[0.95] tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-4xl">
            {service.title}
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">{service.summary}</p>
          <div className="mt-7 flex items-center justify-between border-t border-white/15 pt-4 text-[9px] uppercase tracking-[0.22em] text-white/55 transition-colors group-hover:text-brand">
            <span>Explore the story</span>
            <span className="font-mono text-[9px] text-white/35 transition-colors group-hover:text-brand">
              FOURZA MEDIA
            </span>
          </div>
        </div>
      </div>
    </a>
  );
}
