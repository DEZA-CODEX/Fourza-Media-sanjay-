import { Fragment, useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { handleDriveImageError } from '../data/driveMedia';
import type { CustomContainer, CustomContainerPlacement } from '../data/siteContent';
import { gsap, prefersReducedMotion } from '../lib/gsap';

type CustomContainerRendererProps = {
  containers: CustomContainer[];
  placement: CustomContainerPlacement;
};

function CustomContainerSection({ container }: { container: CustomContainer }) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-gsap="custom-reveal"]', {
        y: 32,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [container.id, container.layout, container.cards.length]);

  return (
    <section
      ref={sectionRef}
      id={`section-${container.id}`}
      className="relative overflow-hidden border-y border-white/10 bg-black py-16 sm:py-20 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,138,0,0.09),transparent_32%),radial-gradient(circle_at_85%_75%,rgba(44,63,66,0.16),transparent_30%)]"
      />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {container.layout === 'banner' ? (
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div data-gsap="custom-reveal">
              {container.kicker && <p className="section-kicker">{container.kicker}</p>}
              {(container.title || container.accentTitle) && (
                <h2 className="section-title mt-5">
                  {container.title}{' '}
                  {container.accentTitle && <span className="text-brand">{container.accentTitle}</span>}
                </h2>
              )}
              {container.description && (
                <p className="mt-6 max-w-2xl whitespace-pre-line text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
                  {container.description}
                </p>
              )}
              {container.ctaLabel && container.ctaHref && (
                <a
                  href={container.ctaHref}
                  className="group mt-8 inline-flex items-center gap-3 rounded-full bg-brand px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-black shadow-[0_8px_28px_rgba(255,138,0,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white active:scale-95"
                >
                  {container.ctaLabel}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              )}
            </div>

            {container.image && (
              <div
                data-gsap="custom-reveal"
                className="group relative overflow-hidden border border-white/12 bg-zinc-950 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <div className="aspect-[16/11] w-full overflow-hidden">
                  <img
                    src={container.image}
                    alt={container.title || container.accentTitle || 'Fourza Media showcase'}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleDriveImageError}
                    style={{ objectPosition: container.imagePosition || 'center center' }}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="mb-10 flex flex-col gap-6 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
              <div data-gsap="custom-reveal" className="max-w-3xl">
                {container.kicker && <p className="section-kicker">{container.kicker}</p>}
                {(container.title || container.accentTitle) && (
                  <h2 className="section-title mt-5">
                    {container.title}{' '}
                    {container.accentTitle && <span className="text-brand">{container.accentTitle}</span>}
                  </h2>
                )}
                {container.description && (
                  <p className="mt-5 whitespace-pre-line text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
                    {container.description}
                  </p>
                )}
              </div>
              {container.ctaLabel && container.ctaHref && (
                <a
                  data-gsap="custom-reveal"
                  href={container.ctaHref}
                  className="group inline-flex items-center gap-3 self-start border-b border-brand/60 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80 transition-colors hover:text-brand sm:self-auto"
                >
                  {container.ctaLabel}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              )}
            </div>

            {container.layout === 'cards' ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {container.cards.map((card) => {
                  const body = (
                    <div className="group flex h-full flex-col overflow-hidden border border-white/12 bg-white/[0.025] transition-all duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-[0_20px_48px_rgba(0,0,0,0.7),0_0_24px_rgba(255,138,0,0.12)]">
                      {card.image && (
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                          <img
                            src={card.image}
                            alt={card.title || card.tag || 'Showcase item'}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={handleDriveImageError}
                            style={{ objectPosition: card.imagePosition || 'center center' }}
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                          {card.tag && (
                            <span className="absolute left-4 top-4 border border-brand/35 bg-black/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-brand backdrop-blur-sm">
                              {card.tag}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-6">
                        {!card.image && card.tag && (
                          <span className="mb-3 inline-block text-[9px] font-semibold uppercase tracking-[0.22em] text-brand">
                            {card.tag}
                          </span>
                        )}
                        {card.title && (
                          <h3 className="font-display text-xl font-bold uppercase tracking-[-0.02em] text-white transition-colors group-hover:text-brand">
                            {card.title}
                          </h3>
                        )}
                        {card.description && (
                          <p className="mt-3 text-sm leading-6 text-white/60">{card.description}</p>
                        )}
                        {card.link && (
                          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand">
                            Explore <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  );

                  return (
                    <div key={card.id} data-gsap="custom-reveal" className="h-full">
                      {card.link ? (
                        <a href={card.link} className="block h-full">
                          {body}
                        </a>
                      ) : (
                        body
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {container.cards
                  .filter((card) => Boolean(card.image))
                  .map((card) => (
                    <figure
                      key={card.id}
                      data-gsap="custom-reveal"
                      className="group relative overflow-hidden border border-white/12 bg-zinc-950"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <img
                          src={card.image}
                          alt={card.title || card.tag || 'Gallery frame'}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={handleDriveImageError}
                          style={{ objectPosition: card.imagePosition || 'center center' }}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />
                      </div>
                      {(card.title || card.tag || card.description) && (
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4">
                          {card.tag && (
                            <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-brand">
                              {card.tag}
                            </span>
                          )}
                          {card.title && (
                            <p className="mt-1 font-display text-base font-bold uppercase text-white">
                              {card.title}
                            </p>
                          )}
                          {card.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-white/65">{card.description}</p>
                          )}
                        </figcaption>
                      )}
                    </figure>
                  ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default function CustomContainerRenderer({ containers, placement }: CustomContainerRendererProps) {
  const active = containers.filter((container) => container.visible && container.placement === placement);
  if (active.length === 0) return null;

  return (
    <>
      {active.map((container) => (
        <Fragment key={container.id}>
          <CustomContainerSection container={container} />
        </Fragment>
      ))}
    </>
  );
}
