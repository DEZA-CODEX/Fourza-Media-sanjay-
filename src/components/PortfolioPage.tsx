import { useEffect, useRef } from 'react';
import { services as defaultServices, type Service } from '../data/services';
import type { CustomContainer } from '../data/siteContent';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/gsap';
import CustomContainerRenderer from './CustomContainerRenderer';
import FlipServiceCard from './FlipServiceCard';
import SiteFooter from './SiteFooter';
import SiteNavigation from './SiteNavigation';

type PortfolioPageProps = {
  services?: Service[];
  customContainers?: CustomContainer[];
};

export default function PortfolioPage({
  services = defaultServices,
  customContainers = [],
}: PortfolioPageProps) {
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !mainRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="portfolio-header"]',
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

      const cards = gsap.utils.toArray<HTMLElement>('[data-gsap="portfolio-card"]');
      if (cards.length > 0) {
        gsap.set(cards, { opacity: 0, y: 36 });
        ScrollTrigger.batch(cards, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.72,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform',
            });
          },
        });
      }
    }, mainRef);

    return () => ctx.revert();
  }, [services.length]);

  return (
    <>
      <SiteNavigation />
      <main ref={mainRef} className="relative min-h-screen overflow-hidden bg-black pb-24 pt-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_560px_250px_at_50%_180px,rgba(255,138,0,0.12),transparent_72%)]"
        />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <header className="max-w-4xl">
            <p data-gsap="portfolio-header" className="section-kicker">
              The Fourza portfolio · 02
            </p>
            <h1 data-gsap="portfolio-header" className="section-title mt-5">
              Made to <span className="text-brand">move you.</span>
            </h1>
            <p
              data-gsap="portfolio-header"
              className="mt-6 max-w-2xl text-sm leading-7 text-white/55 sm:text-base sm:leading-8"
            >
              From campus celebrations and wedding stories to campaigns and digital experiences, explore the work we bring to life.
            </p>
          </header>

          <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service, index) => (
              <div key={service.slug} className="contents">
                <FlipServiceCard service={service} index={index} />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16">
          <CustomContainerRenderer containers={customContainers} placement="portfolio-bottom" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
