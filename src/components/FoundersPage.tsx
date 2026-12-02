import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import {
  defaultFounders,
  getFounderRoles,
  getFounderSkills,
  getFounderSlug,
  type CustomContainer,
  type FounderItem,
} from '../data/siteContent';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { navigate } from '../lib/router';
import { preloadRoute } from '../lib/routePreload';
import CustomContainerRenderer from './CustomContainerRenderer';
import SiteFooter from './SiteFooter';
import SiteNavigation from './SiteNavigation';

type FoundersPageProps = {
  founders?: FounderItem[];
  customContainers?: CustomContainer[];
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const LAST_SHUFFLE_STORAGE_KEY = 'fourza_founders_last_shuffle';
let cachedPageLoadOrder: string[] | null = null;

function isPinnedFounder(founder: FounderItem): boolean {
  const slug = getFounderSlug(founder);
  const name = founder.name.trim().toLowerCase();
  return slug === 'surya' || name === 'surya';
}

function getPageLoadShuffledFounders(founders: FounderItem[]): FounderItem[] {
  const pinnedSlots = new Map<number, FounderItem>();
  const shufflable: FounderItem[] = [];

  founders.forEach((founder, index) => {
    if (isPinnedFounder(founder)) {
      pinnedSlots.set(index, founder);
    } else {
      shufflable.push(founder);
    }
  });

  if (shufflable.length <= 1) return founders;

  // Compute once per browser page load so async Supabase hydration never flickers,
  // while every browser refresh generates a guaranteed-fresh Fisher-Yates order.
  const shufflableSlugs = shufflable.map((f) => getFounderSlug(f));
  const needsFreshOrder =
    !cachedPageLoadOrder ||
    cachedPageLoadOrder.length !== shufflableSlugs.length ||
    !shufflableSlugs.every((s) => cachedPageLoadOrder!.includes(s));

  if (needsFreshOrder) {
    let prevOrderStr = '';
    try {
      prevOrderStr = window.sessionStorage.getItem(LAST_SHUFFLE_STORAGE_KEY) || '';
    } catch {
      // Ignore storage access restrictions
    }

    const order = [...shufflableSlugs];
    for (let attempt = 0; attempt < 6; attempt++) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      if (order.join(',') !== prevOrderStr) break;
    }

    cachedPageLoadOrder = order;
    try {
      window.sessionStorage.setItem(LAST_SHUFFLE_STORAGE_KEY, order.join(','));
    } catch {
      // Ignore storage access restrictions
    }
  }

  const bySlug = new Map(shufflable.map((f) => [getFounderSlug(f), f]));
  const orderedShufflable = (cachedPageLoadOrder ?? shufflableSlugs)
    .map((slug) => bySlug.get(slug))
    .filter((f): f is FounderItem => Boolean(f));

  const result: FounderItem[] = [];
  let cursor = 0;
  for (let i = 0; i < founders.length; i++) {
    const pinned = pinnedSlots.get(i);
    if (pinned) {
      result.push(pinned);
    } else if (cursor < orderedShufflable.length) {
      result.push(orderedShufflable[cursor++]);
    }
  }
  return result;
}

export default function FoundersPage({
  founders = defaultFounders,
  customContainers = [],
}: FoundersPageProps) {
  const displayFounders = useMemo(() => getPageLoadShuffledFounders(founders), [founders]);
  const mainRef = useRef<HTMLElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const cardsSectionRef = useRef<HTMLElement | null>(null);
  const missionRef = useRef<HTMLElement | null>(null);
  const [activeSection, setActiveSection] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion() || !mainRef.current) return;

    const ctx = gsap.context(() => {
      // Hero entrance choreography
      gsap.fromTo(
        '[data-gsap="hero-entry"]',
        { y: 34, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        },
      );

      // Gentle bounce on scroll cue
      gsap.to('[data-gsap="scroll-cue"]', {
        y: 6,
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Scrubbed scroll parallax from Hero -> Meet Our Founders
      if (heroRef.current) {
        gsap.to('[data-gsap="hero-parallax"]', {
          y: -85,
          scale: 0.95,
          opacity: 0.12,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });

        gsap.to('[data-gsap="hero-wave"]', {
          y: -40,
          scale: 1.05,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        });

        ScrollTrigger.create({
          trigger: heroRef.current,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveSection(0),
          onEnterBack: () => setActiveSection(0),
        });
      }

      // "Meet Our Founders" scroll-driven card reveals
      if (cardsSectionRef.current) {
        gsap.fromTo(
          '[data-gsap="meet-heading"]',
          { y: 38, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: cardsSectionRef.current,
              start: 'top 82%',
              once: true,
            },
          },
        );

        const cards = gsap.utils.toArray<HTMLElement>('[data-gsap="founder-card"]');
        cards.forEach((card, idx) => {
          gsap.fromTo(
            card,
            {
              y: 64 + (idx % 3) * 16,
              opacity: 0,
              scale: 0.94,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.85,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                end: 'top 58%',
                scrub: 0.65,
              },
            },
          );
        });

        ScrollTrigger.create({
          trigger: cardsSectionRef.current,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveSection(1),
          onEnterBack: () => setActiveSection(1),
        });
      }

      // Mission section reveal
      if (missionRef.current) {
        gsap.fromTo(
          '[data-gsap="founders-mission"]',
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: missionRef.current,
              start: 'top 84%',
              once: true,
            },
          },
        );

        ScrollTrigger.create({
          trigger: missionRef.current,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveSection(2),
          onEnterBack: () => setActiveSection(2),
        });
      }
    }, mainRef);

    return () => ctx.revert();
  }, [founders.length]);

  const handleOpenFounder = (event: MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    html.style.scrollBehavior = prevBehavior;
    navigate(`/founders/${slug}`);
  };

  const scrollToSection = (index: number) => {
    const target = index === 0 ? heroRef.current : index === 1 ? cardsSectionRef.current : missionRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <SiteNavigation />

      {/* Right-side vertical scroll progress dots in Fourza brand orange */}
      <div
        aria-label="Founders page sections"
        className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex lg:right-7"
      >
        {['Our Founders', 'Meet Our Founders', 'Our Mission'].map((label, idx) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={`Jump to ${label}`}
            onClick={() => scrollToSection(idx)}
            className={`cursor-pointer rounded-full transition-all duration-300 ${
              activeSection === idx
                ? 'h-7 w-1.5 bg-brand shadow-[0_0_12px_rgba(255,138,0,0.85)]'
                : 'h-1.5 w-1.5 bg-white/30 hover:bg-brand/75'
            }`}
          />
        ))}
      </div>

      <main ref={mainRef} className="relative min-h-screen overflow-hidden bg-black text-white">
        {/* PANEL 1: FULL-SCREEN FOURZA EDITORIAL SCROLL HERO */}
        <section
          ref={heroRef}
          className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden border-b border-white/10 px-5 pt-24 pb-16 text-center sm:px-8"
        >
          {/* Fourza signature noise grid + brand orange & slate ambient atmosphere */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 noise-layer opacity-30" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_24%,rgba(255,138,0,0.15),transparent_32%),radial-gradient(circle_at_80%_28%,rgba(44,63,66,0.28),transparent_30%),radial-gradient(ellipse_55%_42%_at_50%_54%,rgba(255,138,0,0.11),transparent_72%)]"
          />

          {/* Flowing Fourza Brand Orange (#FF8A00) wave ribbon SVG */}
          <svg
            data-gsap="hero-wave"
            aria-hidden="true"
            viewBox="0 0 1440 420"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[300px] w-full -translate-y-1/2 opacity-85 sm:h-[400px]"
          >
            <defs>
              <linearGradient id="fourzaBrandWave" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF8A00" stopOpacity="0" />
                <stop offset="28%" stopColor="#FF8A00" stopOpacity="0.45" />
                <stop offset="52%" stopColor="#FF8A00" stopOpacity="0.92" />
                <stop offset="76%" stopColor="#2C3F42" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FF8A00" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M-60 285 C 210 175, 420 355, 720 235 C 990 128, 1210 275, 1500 155"
              stroke="url(#fourzaBrandWave)"
              strokeWidth="1.8"
            />
            <path
              d="M-40 315 C 240 205, 470 365, 760 250 C 1030 145, 1250 285, 1500 185"
              stroke="url(#fourzaBrandWave)"
              strokeWidth="1"
              strokeDasharray="3 8"
              opacity="0.6"
            />
            <path
              d="M-80 255 C 180 150, 400 320, 690 218 C 960 115, 1180 245, 1500 135"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
              strokeDasharray="2 10"
            />
            {[
              [210, 224],
              [340, 268],
              [490, 275],
              [655, 245],
              [790, 212],
              [935, 178],
              [1100, 198],
              [1255, 182],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={i % 2 === 0 ? 2.4 : 1.5}
                fill="#FF8A00"
                opacity={i % 2 === 0 ? 0.9 : 0.45}
              />
            ))}
          </svg>

          {/* Hero Centerpiece Copy */}
          <div data-gsap="hero-parallax" className="relative z-10 mx-auto max-w-4xl">
            <p data-gsap="hero-entry" className="section-kicker justify-center">
              The Fourza founders · 01
            </p>

            <h1
              data-gsap="hero-entry"
              className="mt-6 font-display text-[clamp(3.3rem,9vw,7.4rem)] font-bold uppercase leading-[0.9] tracking-[-0.035em]"
            >
              <span className="block text-white">Our</span>
              <span className="block text-brand text-glow">Founders.</span>
            </h1>

            <p
              data-gsap="hero-entry"
              className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/60 sm:text-base sm:leading-8"
            >
              The visionaries behind our journey — crafting unforgettable films, live events, and digital experiences with intention.
            </p>

            <div data-gsap="hero-entry" className="mt-12 flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(1)}
                className="group inline-flex cursor-pointer flex-col items-center gap-3 text-white/55 transition-colors hover:text-brand"
              >
                <span
                  data-gsap="scroll-cue"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/[0.03] text-brand transition-colors group-hover:border-brand group-hover:bg-brand group-hover:text-black"
                >
                  <ChevronDown className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.24em]">Scroll to Explore</span>
              </button>
            </div>
          </div>
        </section>

        {/* PANEL 2: "MEET OUR FOUNDERS" SCROLL-DRIVEN CARDS (FOURZA ARCHITECTURAL STYLE) */}
        <section
          id="meet-founders"
          ref={cardsSectionRef}
          className="relative py-20 sm:py-24 lg:py-32"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_560px_240px_at_50%_120px,rgba(255,138,0,0.11),transparent_72%)]"
          />

          <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            {/* Editorial Section Header matching Portfolio & Gallery */}
            <div className="mx-auto max-w-3xl text-center">
              <p data-gsap="meet-heading" className="section-kicker justify-center">
                Leadership team · 02
              </p>
              <h2 data-gsap="meet-heading" className="section-title mt-5">
                Meet our <span className="text-brand">founders.</span>
              </h2>
              <p data-gsap="meet-heading" className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/55">
                Select any founder to step inside their standing showcase and scroll through their core skills.
              </p>
              <div
                data-gsap="meet-heading"
                aria-hidden="true"
                className="mx-auto mt-6 h-[2px] w-14 bg-brand"
              />
            </div>

            {/* Sharp Architectural Fourza Portrait Cards Grid */}
            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {displayFounders.map((founder, index) => {
                const slug = getFounderSlug(founder);
                const skillsCount = getFounderSkills(founder).length;
                const displayImage = founder.image || founder.standingImage || '';

                return (
                  <a
                    key={founder.id}
                    href={`/founders/${slug}`}
                    data-gsap="founder-card"
                    data-cursor="view"
                    onClick={(e) => handleOpenFounder(e, slug)}
                    onMouseEnter={() => preloadRoute(`/founders/${slug}`)}
                    onFocus={() => preloadRoute(`/founders/${slug}`)}
                    className="portfolio-card group relative flex flex-col overflow-hidden border border-white/12 bg-zinc-950 transition-all duration-300 hover:-translate-y-1.5 hover:border-brand hover:shadow-[0_22px_50px_rgba(0,0,0,0.85),0_0_28px_rgba(255,138,0,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    {/* Top orange highlight rule on hover */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-brand opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />

                    {/* Portrait Visual Stage */}
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-950">
                      {displayImage ? (
                        <img
                          src={displayImage}
                          alt={`${founder.name} — ${founder.role}`}
                          loading={index < 3 ? 'eager' : 'lazy'}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={handleDriveImageError}
                          style={{ objectPosition: founder.imagePosition || 'center 22%' }}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />
                      ) : (
                        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_38%,rgba(255,138,0,0.16),rgba(44,63,66,0.18)_46%,#050505_82%)] p-8">
                          <span aria-hidden="true" className="absolute left-5 top-5 h-5 w-5 border-l border-t border-brand/55" />
                          <span aria-hidden="true" className="absolute right-5 top-5 h-5 w-5 border-r border-t border-brand/55" />
                          <span aria-hidden="true" className="absolute bottom-24 left-5 h-5 w-5 border-b border-l border-brand/55" />
                          <span aria-hidden="true" className="absolute bottom-24 right-5 h-5 w-5 border-b border-r border-brand/55" />

                          <div className="flex h-28 w-28 items-center justify-center rounded-full border border-brand/50 bg-black/80 font-display text-4xl font-bold uppercase tracking-[-0.04em] text-brand shadow-[0_0_24px_rgba(255,138,0,0.18)] transition-transform duration-500 group-hover:scale-110">
                            {getInitials(founder.name)}
                          </div>
                          <span className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em] text-white/40">
                            Fourza Media
                          </span>
                        </div>
                      )}

                      {/* Deep bottom scrim */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent opacity-95" />

                      {/* Index + skills count top pills */}
                      <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between">
                        <span className="border border-brand/40 bg-black/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-brand">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/75 transition-colors group-hover:border-brand/60 group-hover:text-brand">
                          {skillsCount} Skills
                        </span>
                      </div>

                      {/* Bottom Overlay: Name + Role on left, Circular Arrow Button on right */}
                      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-6">
                        <div className="min-w-0">
                          <h3 className="font-display text-2xl font-bold uppercase leading-[1.02] tracking-[-0.025em] text-white transition-colors duration-300 group-hover:text-brand">
                            {founder.name}
                          </h3>
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70">
                            {getFounderRoles(founder).map((roleLabel, roleIdx) => (
                              <span key={`${founder.id}-role-${roleIdx}`} className="inline-flex items-center gap-2">
                                {roleIdx > 0 && <span aria-hidden="true" className="text-brand">·</span>}
                                <span>{roleLabel}</span>
                              </span>
                            ))}
                          </p>
                          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-brand">
                            Explore profile &amp; skills
                          </p>
                        </div>

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white transition-all duration-300 group-hover:scale-110 group-hover:border-brand group-hover:bg-brand group-hover:text-black">
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Vision & Mission Editorial Statement */}
        <section ref={missionRef} className="relative border-t border-white/10 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="border border-white/12 bg-[radial-gradient(circle_at_18%_25%,rgba(255,138,0,0.12),transparent_42%),radial-gradient(circle_at_86%_80%,rgba(44,63,66,0.22),transparent_40%),rgba(255,255,255,0.02)] p-8 sm:p-12 lg:p-14">
              <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                <div>
                  <p data-gsap="founders-mission" className="section-kicker">
                    Our mission · 03
                  </p>
                  <h2
                    data-gsap="founders-mission"
                    className="mt-4 font-display text-3xl font-bold uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-4xl"
                  >
                    Built on creativity, precision &amp; <span className="text-brand">lasting impact.</span>
                  </h2>
                  <p
                    data-gsap="founders-mission"
                    className="mt-5 max-w-2xl text-sm leading-7 text-white/60 sm:text-base sm:leading-8"
                  >
                    At Fourza Media Private Limited, we combine cinematic production, full-scale event execution, strategic marketing, and modern web engineering to help institutions, couples, and ambitious brands stand out.
                  </p>
                </div>
                <div data-gsap="founders-mission" className="flex flex-wrap gap-3 lg:justify-end">
                  <a
                    href="/#contact"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-brand px-7 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-black shadow-[0_8px_28px_rgba(255,138,0,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white active:scale-95"
                  >
                    Work With Our Team
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                  <a
                    href="/portfolio"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80 transition-colors hover:border-brand hover:text-brand"
                  >
                    View Portfolio
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <CustomContainerRenderer containers={customContainers} placement="founders-bottom" />
      </main>
      <SiteFooter />
    </>
  );
}
