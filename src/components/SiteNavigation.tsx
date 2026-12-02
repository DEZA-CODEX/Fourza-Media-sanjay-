import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { navigate, usePathname } from '../lib/router';
import { preloadRoute } from '../lib/routePreload';
import BrandLogo from './BrandLogo';

const links = [
  { label: 'Home', href: '/#home', section: 'home' },
  { label: 'Portfolio', href: '/portfolio', section: 'portfolio' },
  { label: 'Gallery', href: '/gallery', section: 'gallery' },
  { label: 'Founders', href: '/founders', section: 'founders' },
  { label: 'About', href: '/#about', section: 'about' },
  { label: 'Contact', href: '/#contact', section: 'contact' },
];

export default function SiteNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  const currentPage = pathname.startsWith('/portfolio')
    ? 'portfolio'
    : pathname === '/gallery'
      ? 'gallery'
      : pathname.startsWith('/founders')
        ? 'founders'
        : pathname === '/'
          ? 'home'
          : '';

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    setMenuOpen(false);

    if (href.startsWith('/#')) {
      const targetId = href.slice(2);
      if (pathname === '/') {
        event.preventDefault();
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState({}, '', href);
      } else {
        event.preventDefault();
        navigate('/', { scrollTop: true });
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        });
      }
      return;
    }

    if (href.startsWith('/')) {
      event.preventDefault();
      navigate(href, { scrollTop: true });
    }
  };

  // rAF-throttled scroll listener inspired by OneFam's glass navbar transition
  useEffect(() => {
    let rafId: number | null = null;
    let lastScrolled = window.scrollY > 40;
    setScrolled(lastScrolled);

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        const nextScrolled = window.scrollY > 40;
        if (nextScrolled !== lastScrolled) {
          lastScrolled = nextScrolled;
          setScrolled(nextScrolled);
        }
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen) setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768 && menuOpen) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`site-header fixed inset-x-0 top-0 z-50 gpu-layer transition-colors duration-300 ${
          scrolled
            ? 'border-b border-white/10 bg-black/88 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
            : 'border-b border-transparent bg-gradient-to-b from-black/75 via-black/30 to-transparent'
        }`}
      >
        <nav
          className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8 lg:px-10"
          aria-label="Main navigation"
        >
          <a
            href="/#home"
            onClick={(e) => handleNavClick(e, '/#home')}
            className="group flex items-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:scale-[1.02]"
            aria-label="Fourza Media Private Limited home"
          >
            <BrandLogo size="md" />
          </a>

          <div className="hidden items-center gap-5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] md:flex lg:gap-8">
            {links.map((link) => {
              const isActive = currentPage === link.section;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  onMouseEnter={() => preloadRoute(link.href)}
                  onFocus={() => preloadRoute(link.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative py-2 text-[11px] font-semibold uppercase tracking-[0.25em] transition-colors duration-300 ${
                    isActive ? 'text-white' : 'text-white/85 hover:text-brand'
                  }`}
                >
                  <span>{link.label}</span>
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-brand transition-all duration-300 ${
                      isActive
                        ? 'scale-x-100 opacity-100 shadow-[0_0_8px_rgba(255,138,0,0.85)]'
                        : 'origin-center scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-75'
                    }`}
                  />
                </a>
              );
            })}
          </div>

          <a
            href="/#contact"
            onClick={(e) => handleNavClick(e, '/#contact')}
            className="hidden rounded-full bg-brand px-5 py-3 text-[9px] font-bold uppercase tracking-[0.17em] text-black shadow-[0_4px_20px_rgba(255,138,0,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.03] hover:bg-white active:scale-95 md:inline-flex lg:px-6 lg:text-[10px]"
          >
            Send Enquiry
          </a>

          <button
            type="button"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-all duration-300 hover:border-brand hover:bg-brand hover:text-black active:scale-95 md:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
      </header>

      {menuOpen && (
        <div
          id="mobile-navigation-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          className="animate-fade-in fixed inset-0 z-[60] flex flex-col justify-between overflow-y-auto bg-black/95 p-6 backdrop-blur-2xl md:hidden"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-5">
            <a
              href="/#home"
              onClick={() => setMenuOpen(false)}
              className="group flex items-center"
              aria-label="Fourza Media Private Limited home"
            >
              <BrandLogo size="sm" />
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-all duration-200 hover:border-brand hover:bg-brand hover:text-black active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="my-auto flex flex-col gap-2 py-8" aria-label="Mobile Links">
            {links.map((link, index) => {
              const isActive = currentPage === link.section;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  onFocus={() => preloadRoute(link.href)}
                  className={`group flex items-center justify-between border-b border-white/10 py-4 transition-colors ${
                    isActive ? 'text-brand' : 'text-white/85 hover:text-brand'
                  }`}
                >
                  <div>
                    <span className="mb-0.5 block font-mono text-[10px] tracking-[0.25em] text-brand/80">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-2xl font-bold uppercase tracking-tight">
                      {link.label}
                    </span>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-brand transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-1" />
                </a>
              );
            })}
          </nav>

          <a
            href="/#contact"
            onClick={(e) => handleNavClick(e, '/#contact')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-black transition-all duration-300 hover:bg-white active:scale-95"
          >
            Send Enquiry <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </>
  );
}
