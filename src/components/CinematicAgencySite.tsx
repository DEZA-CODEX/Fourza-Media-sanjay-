import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent, type TouchEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import { defaultSiteContent, type ClientLogoItem, type HeroSlideItem, type SiteContent } from '../data/siteContent';
import type { Service } from '../data/services';
import { defaultContact, fetchContactInfo } from '../data/contact';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import { supabase } from '../lib/supabaseClient';
import CameraBurstGallery from './CameraBurstGallery';
import CustomContainerRenderer from './CustomContainerRenderer';
import FeaturedCoverflowCarousel from './FeaturedCoverflowCarousel';
import SiteFooter from './SiteFooter';
import SiteNavigation from './SiteNavigation';

function ClientsMarqueeSection({ logos }: { logos: ClientLogoItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const marqueeTweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    if (logos.length === 0 || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="clients-header"]',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 85%',
            once: true,
          },
        },
      );

      if (trackRef.current) {
        const marquee = gsap.to(trackRef.current, {
          xPercent: -50,
          duration: Math.max(24, logos.length * 2.4),
          ease: 'none',
          repeat: -1,
          paused: true,
        });
        marqueeTweenRef.current = marquee;

        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          onEnter: () => marquee.play(),
          onLeave: () => marquee.pause(),
          onEnterBack: () => marquee.play(),
          onLeaveBack: () => marquee.pause(),
        });
      }
    }, sectionRef);

    return () => {
      marqueeTweenRef.current = null;
      ctx.revert();
    };
  }, [logos.length]);

  const repeatedLogos = useMemo(() => [...logos, ...logos], [logos]);
  if (logos.length === 0) return null;

  return (
    <section
      id="clients"
      ref={sectionRef}
      aria-label="Our clients and institutional partners"
      className="relative overflow-hidden border-b border-white/10 py-16 sm:py-20"
    >
      <div className="mx-auto mb-10 flex max-w-7xl flex-col gap-4 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8 lg:px-10">
        <div data-gsap="clients-header">
          <SectionKicker>Trusted by · Our clients</SectionKicker>
          <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-[-0.025em] text-white sm:text-3xl">
            Brands &amp; institutions we&apos;ve <span className="text-brand">worked with.</span>
          </h2>
        </div>
        <p data-gsap="clients-header" className="max-w-sm text-xs leading-6 text-white/50 sm:text-right">
          Colleges, schools, cultural festivals, and growing businesses across Coimbatore and beyond.
        </p>
      </div>

      <div
        className="relative overflow-hidden"
        onMouseEnter={() => {
          if (marqueeTweenRef.current) gsap.to(marqueeTweenRef.current, { timeScale: 0, duration: 0.5, ease: 'power2.out' });
        }}
        onMouseLeave={() => {
          if (marqueeTweenRef.current) gsap.to(marqueeTweenRef.current, { timeScale: 1, duration: 0.5, ease: 'power2.out' });
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-black to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-black to-transparent sm:w-28"
        />
        <div ref={trackRef} className="client-marquee-track gap-4 px-4 sm:gap-5">
          {repeatedLogos.map((logo, idx) => (
            <div
              key={`${logo.id}-${idx}`}
              aria-hidden={idx >= logos.length}
              className={`flex h-20 w-40 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/95 px-5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-[1.03] hover:border-brand sm:h-24 sm:w-48 ${
                idx >= logos.length ? 'motion-reduce:hidden' : ''
              }`}
            >
              <img
                src={logo.src}
                alt={idx >= logos.length ? '' : logo.alt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleDriveImageError}
                draggable={false}
                style={{ objectPosition: logo.position || 'center center' }}
                className="max-h-12 max-w-full object-contain select-none sm:max-h-14"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function toHero4kUrl(src: string): string {
  if (!src) return src;
  if (src.startsWith('https://lh3.googleusercontent.com/d/')) {
    return src.includes('=w') ? src.replace(/=w\d+$/, '=w3840') : `${src}=w3840`;
  }
  if (src.includes('drive.google.com/thumbnail?')) {
    return src.includes('sz=w') ? src.replace(/sz=w\d+/, 'sz=w3840') : `${src}&sz=w3840`;
  }
  if (src.includes('images.unsplash.com/')) {
    return src.replace(/([?&])w=\d+/, '$1w=3840').replace(/([?&])q=\d+/, '$1q=92');
  }
  return src;
}

function FullscreenHeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const prevIndexRef = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const mouseStartX = useRef<number | null>(null);
  const total = slides.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((current) => (current + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((current) => (current - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (!isVisible || isPaused || total <= 1) return;
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(goNext, 3000);
    return () => window.clearInterval(timer);
  }, [goNext, isPaused, isVisible, total]);

  // GSAP-driven 4K crossfade (fade-in / fade-out) + GPU-only Ken Burns motion
  // Inactive slides use autoAlpha: 0 (visibility: hidden) so only 1-2 4K textures composite at a time.
  useEffect(() => {
    const reduced = prefersReducedMotion();
    const prevIdx = prevIndexRef.current;

    slideRefs.current.forEach((slideEl, idx) => {
      if (!slideEl) return;
      const isActive = idx === safeIndex;
      const wasActive = idx === prevIdx;
      const imgEl = imgRefs.current[idx];

      if (reduced) {
        gsap.killTweensOf(slideEl);
        if (imgEl) gsap.killTweensOf(imgEl);
        gsap.set(slideEl, { autoAlpha: isActive ? 1 : 0, zIndex: isActive ? 2 : 1 });
        if (imgEl) gsap.set(imgEl, { scale: 1 });
        return;
      }

      if (isActive) {
        gsap.killTweensOf(slideEl);
        if (imgEl) gsap.killTweensOf(imgEl);
        gsap.set(slideEl, { zIndex: 2 });
        if (prevIdx === null) {
          gsap.set(slideEl, { autoAlpha: 1 });
        } else {
          gsap.to(slideEl, { autoAlpha: 1, duration: 0.9, ease: 'power2.inOut', overwrite: 'auto' });
        }
        if (imgEl) {
          gsap.fromTo(
            imgEl,
            { scale: 1 },
            { scale: 1.045, duration: 3.05, ease: 'power1.out', overwrite: 'auto' },
          );
        }
      } else if (wasActive) {
        gsap.killTweensOf(slideEl);
        gsap.set(slideEl, { zIndex: 1 });
        gsap.to(slideEl, { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut', overwrite: 'auto' });
      } else {
        gsap.set(slideEl, { autoAlpha: 0, zIndex: 0 });
      }
    });

    prevIndexRef.current = safeIndex;
  }, [safeIndex, total]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isVisible) return;
      if (event.key === 'ArrowLeft') goPrev();
      if (event.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isVisible]);

  const handleTouchStart = (event: TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    setIsPaused(false);
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - event.changedTouches[0].clientX;
    if (delta > 40) goNext();
    else if (delta < -40) goPrev();
    touchStartX.current = null;
  };

  const handleMouseDown = (event: MouseEvent) => {
    setIsPaused(true);
    mouseStartX.current = event.clientX;
  };

  const handleMouseUp = (event: MouseEvent) => {
    if (mouseStartX.current !== null) {
      const delta = mouseStartX.current - event.clientX;
      if (delta > 50) goNext();
      else if (delta < -50) goPrev();
      mouseStartX.current = null;
    }
    setIsPaused(false);
  };

  return (
    <section
      ref={sectionRef}
      data-cursor="drag"
      aria-label="Fourza Media Fullscreen Photography Showcase"
      className="relative h-[74vh] w-full cursor-grab overflow-hidden bg-black select-none active:cursor-grabbing sm:h-[85vh] md:h-[92vh] lg:h-screen"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        mouseStartX.current = null;
        setIsPaused(false);
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      {/* Full-bleed 4K GSAP crossfade (fade-in / fade-out every 3 seconds) */}
      <div className="relative h-full w-full overflow-hidden bg-black">
        {slides.map((slide, idx) => {
          const isActive = idx === safeIndex;
          const isNext = total > 0 && idx === (safeIndex + 1) % total;
          const isPortrait = slide.orientation === 'portrait';
          const highResSrc = toHero4kUrl(slide.src);

          return (
            <div
              key={`${slide.id}-${idx}`}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              aria-hidden={!isActive}
              style={{
                opacity: idx === 0 ? 1 : 0,
                visibility: idx === 0 ? 'visible' : 'hidden',
                zIndex: idx === 0 ? 2 : 0,
              }}
              className={`absolute inset-0 h-full w-full overflow-hidden bg-black gpu-layer ${
                isActive ? '' : 'pointer-events-none'
              }`}
            >
              {isPortrait && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(ellipse_at_center,rgba(255,138,0,0.09)_0%,rgba(16,16,16,0.96)_60%,#000_100%)] sm:block"
                />
              )}
              <img
                ref={(el) => {
                  imgRefs.current[idx] = el;
                }}
                src={highResSrc}
                alt={slide.alt}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={handleDriveImageError}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                loading={isActive || isNext ? 'eager' : 'lazy'}
                decoding="async"
                style={{ objectPosition: slide.position }}
                className={`relative z-[1] h-full w-full will-change-transform select-none ${
                  isPortrait
                    ? 'object-cover sm:mx-auto sm:object-contain'
                    : 'object-cover'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Subtle top & bottom edge scrim so transparent nav & controls stay razor sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/45 via-transparent to-black/55"
      />

      {/* Bottom controls: left slide indicator dots + right prev/next circular glass buttons */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 mx-auto flex max-w-7xl items-center justify-between px-5 sm:bottom-8 sm:px-8 lg:px-10">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-2 backdrop-blur-md">
          {slides.map((slide, idx) => (
            <button
              key={`${slide.id}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to hero slide ${idx + 1}`}
              className={`h-1.5 cursor-pointer rounded-full transition-all duration-500 ${
                idx === safeIndex
                  ? 'w-7 bg-brand shadow-[0_0_10px_rgba(255,138,0,0.85)]'
                  : 'w-1.5 bg-white/40 hover:bg-white/75'
              }`}
            />
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md shadow-md transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md shadow-md transition-all duration-300 hover:scale-105 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function Particles() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: 8 }, (_, index) => ({
        left: `${(index * 31 + 9) % 94}%`,
        top: `${(index * 37 + 12) % 90}%`,
        delay: index * 0.16,
      })),
    [],
  );

  useEffect(() => {
    if (prefersReducedMotion() || !containerRef.current) return;
    const ctx = gsap.context(() => {
      const dots = containerRef.current?.querySelectorAll('[data-gsap="spark"]') ?? [];
      const tweens: gsap.core.Tween[] = [];
      dots.forEach((dot, idx) => {
        tweens.push(
          gsap.fromTo(
            dot,
            { y: 0, opacity: 0.18 },
            {
              y: -14,
              opacity: 0.7,
              duration: 2.8 + idx * 0.2,
              delay: idx * 0.16,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              paused: true,
            },
          ),
        );
      });

      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top bottom',
        end: 'bottom top',
        onEnter: () => tweens.forEach((t) => t.play()),
        onLeave: () => tweens.forEach((t) => t.pause()),
        onEnterBack: () => tweens.forEach((t) => t.play()),
        onLeaveBack: () => tweens.forEach((t) => t.pause()),
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 noise-layer opacity-25" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_25%,rgba(255,138,0,0.15),transparent_28%),radial-gradient(circle_at_84%_20%,rgba(44,63,66,0.2),transparent_26%)]" />
      {particles.map((particle, index) => (
        <span
          key={index}
          data-gsap="spark"
          className="absolute h-1 w-1 rounded-full bg-brand/70"
          style={{ left: particle.left, top: particle.top }}
        />
      ))}
    </div>
  );
}

function SectionKicker({ children }: { children: string }) {
  return <p className="section-kicker">{children}</p>;
}

function ContactSection({ services }: { services: Service[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'received' | 'error'; text: string } | null>(null);
  const [contact, setContact] = useState(defaultContact);

  useEffect(() => {
    let active = true;
    fetchContactInfo().then((info) => {
      if (active) setContact(info);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="contact-left"]',
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
        },
      );
      gsap.fromTo(
        '[data-gsap="contact-form"]',
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
        },
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const sendInquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setNotice(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const payload = {
        name: String(form.get('name') ?? '').trim(),
        email: String(form.get('email') ?? '').trim().toLowerCase(),
        mobile: String(form.get('mobile') ?? '').trim(),
        service: String(form.get('service') ?? '').trim(),
        message: String(form.get('message') ?? '').trim(),
        website: String(form.get('website') ?? '').trim(),
      };

      if (payload.website) {
        formElement.reset();
        setNotice({ type: 'success', text: "Thank you. Your enquiry has been received. We'll get back to you soon." });
        return;
      }

      if (supabase) {
        if (payload.name.length < 2) throw new Error('Please enter your full name.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) throw new Error('Please enter a valid email address.');
        if (payload.message.length < 10) throw new Error('Please add at least 10 characters about your project.');

        const { error: dbError } = await supabase.from('enquiries').insert({
          full_name: payload.name.slice(0, 120),
          email: payload.email.slice(0, 254),
          mobile: payload.mobile.slice(0, 24),
          service: payload.service.slice(0, 120),
          message: payload.message.slice(0, 5000),
          status: 'NEW',
          email_status: 'PENDING',
        });
        if (dbError) throw new Error(dbError.message);
        formElement.reset();
        setNotice({
          type: 'success',
          text: "Thank you. Your enquiry has been received. We'll get back to you soon.",
        });
        return;
      }

      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        const fieldMessages = result.fields ? Object.values(result.fields).join(' ') : '';
        throw new Error(fieldMessages || result.error || 'Your enquiry could not be processed.');
      }
      formElement.reset();
      setNotice({
        type: result.emailStatus === 'FAILED' ? 'received' : 'success',
        text:
          result.emailStatus === 'FAILED'
            ? result.message || 'Your enquiry was received and saved. Email delivery is delayed; we will follow up shortly.'
            : "Thank you. Your enquiry has been received. We'll get back to you soon.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const actionable = message.startsWith('Please ') || message.startsWith('Too many');
      setNotice({
        type: 'error',
        text: actionable ? message : 'Your enquiry could not be processed. Please try again or contact us directly.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-white/10 py-20 sm:py-24 lg:py-32"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_20%,rgba(255,138,0,0.12),transparent_22%),radial-gradient(circle_at_82%_45%,rgba(44,63,66,0.2),transparent_28%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
        <div>
          <div data-gsap="contact-left">
            <SectionKicker>Let&apos;s work together · 05</SectionKicker>
          </div>
          <h2 data-gsap="contact-left" className="section-title mt-5">
            Your next story <span className="text-brand">starts here.</span>
          </h2>
          <p data-gsap="contact-left" className="mt-6 max-w-xl text-sm leading-7 text-white/55 sm:text-base sm:leading-8">
            Share a little about your event, brand, or creative brief. We&apos;ll be in touch to start shaping the details.
          </p>
          <div data-gsap="contact-left" className="mt-9 space-y-4">
            <a
              href={`mailto:${contact.email}`}
              className="group flex items-center gap-4 text-sm text-white/70 transition-all duration-300 hover:translate-x-1 hover:text-brand"
            >
              <Mail className="h-4 w-4 text-brand transition-transform duration-300 group-hover:scale-110" /> {contact.email}
            </a>
            {contact.phones.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                className="group flex items-center gap-4 text-sm text-white/70 transition-all duration-300 hover:translate-x-1 hover:text-brand"
              >
                <Phone className="h-4 w-4 shrink-0 text-brand transition-transform duration-300 group-hover:scale-110" /> {phone}
              </a>
            ))}
            <a
              href={contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 text-sm text-white/70 transition-all duration-300 hover:translate-x-1 hover:text-brand"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-brand transition-transform duration-300 group-hover:scale-110" /> WhatsApp: {contact.whatsapp}
            </a>
            <a
              href={contact.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 text-sm text-white/70 transition-all duration-300 hover:translate-x-1 hover:text-brand"
            >
              <Instagram className="h-4 w-4 shrink-0 text-brand transition-transform duration-300 group-hover:scale-110" /> {contact.instagramHandle}
            </a>
            <p className="flex items-start gap-4 text-sm leading-6 text-white/45">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-brand" />
              <span>{contact.address}</span>
            </p>
          </div>
        </div>

        <form
          data-gsap="contact-form"
          onSubmit={sendInquiry}
          className="grid gap-4 border border-white/10 bg-zinc-950/90 p-5 transition-colors duration-300 hover:border-white/20 sm:p-7"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-[9px] uppercase tracking-[0.18em] text-white/45">
              Your name
              <input
                name="name"
                required
                autoComplete="name"
                className="rounded-none border border-white/12 bg-black/35 px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
                placeholder="Name"
              />
            </label>
            <label className="grid gap-2 text-[9px] uppercase tracking-[0.18em] text-white/45">
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="rounded-none border border-white/12 bg-black/35 px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
                placeholder="you@example.com"
              />
            </label>
          </div>
          <label className="grid gap-2 text-[9px] uppercase tracking-[0.18em] text-white/45">
            Mobile / contact number
            <input
              name="mobile"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              pattern="[+0-9() .-]{8,20}"
              title="Enter a valid Indian mobile number or international number, including country code."
              className="rounded-none border border-white/12 bg-black/35 px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
              placeholder="+91 98765 43210"
            />
          </label>
          <label className="grid gap-2 text-[9px] uppercase tracking-[0.18em] text-white/45">
            Service
            <select
              name="service"
              required
              className="rounded-none border border-white/12 bg-black/35 px-4 py-3 text-sm tracking-normal text-white outline-none transition-colors focus:border-brand"
            >
              {services.map((service) => (
                <option key={service.slug} value={service.title} className="bg-zinc-950">
                  {service.title}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-[9px] uppercase tracking-[0.18em] text-white/45">
            Tell us about it
            <textarea
              name="message"
              required
              rows={5}
              className="resize-y rounded-none border border-white/12 bg-black/35 px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
              placeholder="A few details about the project, timing, and what you have in mind..."
            />
          </label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="pointer-events-none absolute h-px w-px opacity-0" />
          {notice && (
            <p
              role={notice.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`border px-4 py-3 text-xs leading-6 ${
                notice.type === 'error'
                  ? 'border-red-400/35 bg-red-500/10 text-red-200'
                  : 'border-brand/40 bg-brand/10 text-white/85'
              }`}
            >
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-brand">
                {notice.type === 'success'
                  ? 'Enquiry sent'
                  : notice.type === 'received'
                    ? 'Enquiry received'
                    : 'Something went wrong'}
              </span>
              {notice.text}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className="group mt-1 inline-flex cursor-pointer items-center justify-center gap-3 bg-brand px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-black transition-all duration-300 hover:bg-white hover:shadow-[0_10px_30px_rgba(255,138,0,0.3)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            {sending
              ? 'Sending...'
              : notice?.type === 'success'
                ? 'Enquiry sent'
                : notice?.type === 'received'
                  ? 'Enquiry received'
                  : 'Send Enquiry'}{' '}
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </form>
      </div>
    </section>
  );
}

const featuredSlugs = [
  'college-events',
  'wedding-events',
  'creative-model-shoots',
  'celebrity-events',
  'advertisements',
  'brand-management',
];

const HERO_STATS = [
  { value: '400+', target: 400, suffix: '+', label: 'Events handled' },
  { value: '25+', target: 25, suffix: '+', label: 'Government events' },
  { value: '2023—26', target: null, suffix: '', label: 'Rathinam coverage' },
  { value: 'F-Series', target: null, suffix: '', label: '2024 & 2025' },
];

export default function CinematicAgencySite({ content = defaultSiteContent }: { content?: SiteContent }) {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLElement | null>(null);
  const aboutRef = useRef<HTMLElement | null>(null);
  const ctaRef = useRef<HTMLElement | null>(null);

  const carouselItems = useMemo(() => {
    const bySlug = new Map(content.services.map((service) => [service.slug, service]));
    const featured = featuredSlugs
      .map((slug) => bySlug.get(slug))
      .filter((service): service is Service => service !== undefined);
    return featured.length > 0 ? featured : content.services.slice(0, 6);
  }, [content.services]);

  const homeGalleryFrames = useMemo(() => content.galleryItems.slice(0, 8), [content.galleryItems]);

  useEffect(() => {
    if (prefersReducedMotion() || !pageRef.current) return;
    const ctx = gsap.context(() => {
      // Hero editorial intro band + stat counters
      if (introRef.current) {
        gsap.fromTo(
          '[data-gsap="hero-copy"]',
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: introRef.current,
              start: 'top 84%',
              once: true,
            },
          },
        );

        gsap.fromTo(
          '[data-gsap="hero-stat"]',
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: introRef.current,
              start: 'top 82%',
              once: true,
            },
          },
        );

        // Animate numeric KPI values (400+, 25+)
        introRef.current.querySelectorAll<HTMLElement>('[data-gsap-count]').forEach((el) => {
          const target = Number(el.dataset.gsapCount);
          const suffix = el.dataset.gsapSuffix ?? '';
          if (!Number.isFinite(target)) return;
          const counter = { val: 0 };
          gsap.to(counter, {
            val: target,
            duration: 1.5,
            ease: 'power2.out',
            snap: { val: 1 },
            scrollTrigger: {
              trigger: introRef.current,
              start: 'top 82%',
              once: true,
            },
            onUpdate: () => {
              el.textContent = `${Math.round(counter.val)}${suffix}`;
            },
          });
        });
      }

      // About section staggered reveal
      if (aboutRef.current) {
        gsap.fromTo(
          '[data-gsap="about-reveal"]',
          { y: 34, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: aboutRef.current,
              start: 'top 82%',
              once: true,
            },
          },
        );
      }

      // Pre-contact CTA reveal
      if (ctaRef.current) {
        gsap.fromTo(
          '[data-gsap="cta-reveal"]',
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: ctaRef.current,
              start: 'top 84%',
              once: true,
            },
          },
        );
      }
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={pageRef} className="relative overflow-hidden bg-black text-white">
      <SiteNavigation />
      <main id="home">
        {/* Full-bleed edge-to-edge 4K GSAP Crossfade Hero */}
        <FullscreenHeroSlider slides={content.heroSlides} />

        {/* Fourza Editorial Headline & Key Stats Intro Band */}
        <header ref={introRef} className="relative overflow-hidden border-t border-white/10 py-16 sm:py-20 lg:py-24">
          <Particles />
          <div className="relative mx-auto grid max-w-7xl items-end gap-10 px-5 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:px-10">
            <div className="relative z-10">
              <div data-gsap="hero-copy">
                <SectionKicker>Creative media · Photography · Events</SectionKicker>
              </div>
              <h1
                data-gsap="hero-copy"
                className="mt-6 max-w-4xl font-display text-[clamp(2.8rem,7.2vw,6.4rem)] font-bold uppercase leading-[0.92] tracking-[-0.035em]"
              >
                We make <span className="text-brand">moments</span> move.
              </h1>
              <p
                data-gsap="hero-copy"
                className="mt-6 max-w-2xl text-sm leading-7 text-white/60 sm:text-base sm:leading-8"
              >
                A creative media team bringing ideas to life through photography, films, branding, advertising, social media, web design, and event coverage.
              </p>
              <div data-gsap="hero-copy" className="mt-8 flex flex-wrap gap-3">
                <a
                  href="/portfolio"
                  className="group inline-flex items-center gap-3 rounded-full bg-brand px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-black shadow-[0_8px_28px_rgba(255,138,0,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.03] hover:bg-white active:scale-95"
                >
                  Explore Portfolio{' '}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <a
                  href="#contact"
                  className="group inline-flex items-center gap-3 rounded-full border border-white/20 px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand hover:text-brand active:scale-95"
                >
                  Start a project{' '}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-4 sm:gap-5">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  data-gsap="hero-stat"
                  className="border-t border-white/20 pt-4 transition-colors duration-300 hover:border-brand/70"
                >
                  <div
                    {...(stat.target !== null
                      ? { 'data-gsap-count': stat.target, 'data-gsap-suffix': stat.suffix }
                      : {})}
                    className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[9px] uppercase leading-4 tracking-[0.16em] text-white/45">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </header>

        <CustomContainerRenderer containers={content.customContainers} placement="home-after-hero" />

        <section id="about" ref={aboutRef} className="relative border-y border-white/10 py-20 sm:py-24 lg:py-32">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-10">
            <div data-gsap="about-reveal">
              <SectionKicker>Our craft · 01</SectionKicker>
              <h2 className="section-title mt-5">
                Creativity meets <span className="text-brand">purpose.</span>
              </h2>
            </div>
            <div className="max-w-3xl">
              <p data-gsap="about-reveal" className="text-lg leading-8 text-white/80 sm:text-xl sm:leading-9">
                We are a creative media team focused on branding, social media marketing, advertisements, and web design. Our goal is to create visually powerful and result-driven digital experiences for every brand.
              </p>
              <p data-gsap="about-reveal" className="mt-5 text-sm leading-7 text-white/50 sm:text-base sm:leading-8">
                From creative concepts to final execution, we bring ideas to life with modern design and strategy. We believe every business deserves a unique identity that stands out in the digital world. At Fourza Media, creativity meets innovation to build impactful brand stories.
              </p>
              <div
                data-gsap="about-reveal"
                className="mt-8 border-l border-brand pl-5 text-[10px] uppercase leading-6 tracking-[0.15em] text-white/50"
              >
                Rathinam Group of Institutions · Naga Rathinam College · Sagar International School
              </div>
              <div data-gsap="about-reveal" className="mt-8">
                <a
                  href="/founders"
                  className="group inline-flex items-center gap-2.5 border-b border-brand/65 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/85 transition-colors hover:text-brand"
                >
                  Meet the Founders
                  <ArrowUpRight className="h-4 w-4 text-brand transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Trusted Clients & Institutional Partners Logo Marquee */}
        <ClientsMarqueeSection logos={content.clientLogos} />

        <CustomContainerRenderer containers={content.customContainers} placement="home-after-clients" />

        {/* 5-card 3D Layered Coverflow Carousel */}
        <FeaturedCoverflowCarousel items={carouselItems} />

        <CustomContainerRenderer containers={content.customContainers} placement="home-after-featured" />

        {/* GSAP Lens Shutter Flash & Photo Burst Reveal */}
        <CameraBurstGallery items={homeGalleryFrames} />

        <CustomContainerRenderer containers={content.customContainers} placement="home-before-contact" />

        <section
          ref={ctaRef}
          className="border-t border-white/10 bg-[radial-gradient(ellipse_at_50%_100%,rgba(255,138,0,0.12),transparent_65%)] px-5 py-20 text-center sm:py-24"
        >
          <p data-gsap="cta-reveal" className="section-kicker justify-center">
            The next frame is yours
          </p>
          <h2 data-gsap="cta-reveal" className="section-title mx-auto mt-5 max-w-4xl">
            Let&apos;s make something <span className="text-brand">memorable.</span>
          </h2>
          <a
            data-gsap="cta-reveal"
            href="#contact"
            className="group mt-7 inline-flex items-center gap-3 rounded-full border border-white/20 px-6 py-4 text-[10px] uppercase tracking-[0.2em] transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.03] hover:border-brand hover:bg-brand hover:text-black active:scale-95"
          >
            Tell us about your project{' '}
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </section>
        <ContactSection services={content.services} />
      </main>
      <SiteFooter />
    </div>
  );
}
