import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { defaultContact, fetchContactInfo } from '../data/contact';
import { getNormalizedPathname, navigate } from '../lib/router';
import { preloadRoute } from '../lib/routePreload';
import BrandLogo from './BrandLogo';

const links = [
  ['Home', '/#home'],
  ['Portfolio', '/portfolio'],
  ['Gallery', '/gallery'],
  ['Founders', '/founders'],
  ['About', '/#about'],
  ['Contact', '/#contact'],
  ['Admin', '/admin'],
];

export default function SiteFooter() {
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

  const handleFooterNav = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (href.startsWith('/#')) {
      const targetId = href.slice(2);
      if (getNormalizedPathname() === '/') {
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

  return (
    <footer className="border-t border-white/10 bg-black">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand & Address */}
          <div className="space-y-5 lg:col-span-4">
            <a
              href="/#home"
              className="group inline-flex items-center transition-transform duration-300 hover:scale-[1.02]"
              aria-label="Fourza Media Private Limited home"
            >
              <BrandLogo size="lg" />
            </a>
            <p className="max-w-xs text-xs leading-6 text-white/50">
              Cinematic photography, films, events, and brand storytelling crafted with intention.
            </p>
            <div className="flex max-w-sm items-start gap-2.5 text-xs leading-6 text-white/55">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-brand" />
              <span>{contact.address}</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">
              Navigation
            </h3>
            <nav aria-label="Footer navigation" className="mt-5 flex flex-col gap-3">
              {links.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={(e) => handleFooterNav(e, href)}
                  onMouseEnter={() => preloadRoute(href)}
                  onFocus={() => preloadRoute(href)}
                  className="w-fit text-xs uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-brand"
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>

          {/* Column 3: Direct Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">
              Contact
            </h3>
            <div className="mt-5 flex flex-col gap-3.5 text-xs text-white/65">
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex w-fit items-center gap-3 transition-colors hover:text-brand"
              >
                <Mail className="h-4 w-4 shrink-0 text-brand" />
                <span>{contact.email}</span>
              </a>
              {contact.phones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex w-fit items-center gap-3 transition-colors hover:text-brand"
                >
                  <Phone className="h-4 w-4 shrink-0 text-brand" />
                  <span>{phone}</span>
                </a>
              ))}
              <a
                href={contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-3 transition-colors hover:text-brand"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-brand" />
                <span>WhatsApp: {contact.whatsapp}</span>
              </a>
            </div>
          </div>

          {/* Column 4: Social & Enquiry */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">
              Follow &amp; Connect
            </h3>
            <div className="mt-5 flex flex-col gap-3">
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 border border-white/12 bg-white/[0.03] px-4 py-3 text-xs text-white/75 transition-colors hover:border-brand/60 hover:text-white"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Instagram className="h-4 w-4 shrink-0 text-brand" />
                  <span className="truncate">{contact.instagramHandle}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-brand transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>

              <a
                href={contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 border border-white/12 bg-white/[0.03] px-4 py-3 text-xs text-white/75 transition-colors hover:border-brand/60 hover:text-white"
              >
                <span className="flex items-center gap-2.5">
                  <MessageCircle className="h-4 w-4 shrink-0 text-brand" />
                  <span>Chat on WhatsApp</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-brand transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>

              <a
                href="/#contact"
                className="mt-1 inline-flex items-center justify-center gap-2 bg-brand px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-black transition-colors hover:bg-white"
              >
                Send Enquiry
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 text-center text-[10px] uppercase tracking-[0.18em] text-white/35 sm:flex-row sm:text-left">
          <span>© {new Date().getFullYear()} Fourza Media Private Limited. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span>Coimbatore, Tamil Nadu</span>
            <span className="text-white/15">•</span>
            <a
              href={contact.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fourza Media Instagram"
              className="text-white/50 transition-colors hover:text-brand"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href={contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fourza Media WhatsApp"
              className="text-white/50 transition-colors hover:text-brand"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
