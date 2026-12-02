import { Fragment, lazy, Suspense, useEffect, useMemo } from 'react';
import CinematicAgencySite from './components/CinematicAgencySite';
import CinematicCursor from './components/CinematicCursor';
import { galleryFiles } from 'virtual:fourza-gallery';
import { getFounderSlug } from './data/siteContent';
import { usePathname } from './lib/router';
import { startSmoothScroll } from './lib/smoothScroll';
import {
  loadAdminDashboard,
  loadFounderDetailPage,
  loadFoundersPage,
  loadGalleryPage,
  loadLoginPage,
  loadPortfolioPage,
  loadProtectedRoute,
  loadServiceDetailPage,
} from './lib/routePreload';
import { useSiteContent } from './lib/useSiteContent';

const AdminDashboard = lazy(loadAdminDashboard);
const AuthShell = lazy(() => import('./lib/AuthShell'));
const FounderDetailPage = lazy(loadFounderDetailPage);
const FoundersPage = lazy(loadFoundersPage);
const Gallery = lazy(loadGalleryPage);
const LoginPage = lazy(loadLoginPage);
const PortfolioPage = lazy(loadPortfolioPage);
const ProtectedRoute = lazy(loadProtectedRoute);
const ServiceDetailPage = lazy(loadServiceDetailPage);

const DEFAULT_TITLE = 'Fourza Media | Creative Media & Event Stories';
const DEFAULT_DESCRIPTION =
  'Fourza Media captures campus, school and wedding events and builds memorable creative campaigns, brands and digital experiences.';

function RouteFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="flex min-h-screen items-center justify-center bg-black text-white"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="h-[2px] w-24 overflow-hidden bg-white/10">
          <div className="h-full w-1/2 animate-pulse bg-brand" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/45">
          Fourza Media
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const { content, loaded } = useSiteContent();
  const pathname = usePathname();
  const slug = pathname.startsWith('/portfolio/') ? pathname.slice('/portfolio/'.length) : '';
  const founderSlug = pathname.startsWith('/founders/') ? pathname.slice('/founders/'.length) : '';

  const service = useMemo(
    () => (slug ? content.services.find((item) => item.slug === slug) : undefined),
    [content.services, slug],
  );

  const founder = useMemo(
    () => (founderSlug ? content.founders.find((item) => getFounderSlug(item) === founderSlug) : undefined),
    [content.founders, founderSlug],
  );

  const galleryCollection = useMemo(() => {
    const existingSrcs = new Set(content.galleryItems.map((item) => item.src));
    return [
      ...content.galleryItems,
      ...galleryFiles.filter((file) => !existingSrcs.has(file.src)),
    ];
  }, [content.galleryItems]);

  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (pathname === '/') {
      document.title = DEFAULT_TITLE;
      metaDesc?.setAttribute('content', DEFAULT_DESCRIPTION);
    } else if (pathname === '/gallery') {
      document.title = 'Fourza Media | Gallery';
      metaDesc?.setAttribute(
        'content',
        'A growing collection of celebrations, portraits and stories seen through the Fourza lens.',
      );
    } else if (pathname === '/portfolio') {
      document.title = 'Fourza Media | Portfolio';
      metaDesc?.setAttribute(
        'content',
        'Explore Fourza Media work across events, photography, wedding films, branding, advertising, and web design.',
      );
    } else if (pathname === '/founders') {
      document.title = 'Fourza Media | Founders';
      metaDesc?.setAttribute(
        'content',
        'Meet the founders and leadership team behind Fourza Media Private Limited.',
      );
    } else if (founder) {
      document.title = `Fourza Media | ${founder.name} — ${founder.role}`;
      metaDesc?.setAttribute('content', founder.bio);
    } else if (pathname === '/admin') {
      document.title = 'Fourza Media | Admin';
    } else if (pathname === '/login') {
      document.title = 'Fourza Media | Sign In';
    } else if (!service && !founder) {
      document.title = 'Fourza Media | Page Not Found';
    }
  }, [pathname, service, founder]);

  const isUtilityRoute = pathname === '/admin' || pathname === '/login';

  useEffect(() => {
    if (isUtilityRoute) return;
    return startSmoothScroll();
  }, [isUtilityRoute]);

  let page;
  if (pathname === '/') {
    page = <CinematicAgencySite content={content} contentLoaded={loaded} />;
  } else if (pathname === '/login') {
    page = (
      <AuthShell>
        <LoginPage />
      </AuthShell>
    );
  } else if (pathname === '/admin') {
    page = (
      <AuthShell>
        <ProtectedRoute requireAdmin>
          <AdminDashboard />
        </ProtectedRoute>
      </AuthShell>
    );
  } else if (pathname === '/portfolio') {
    page = <PortfolioPage services={content.services} customContainers={content.customContainers} />;
  } else if (service) {
    page = <ServiceDetailPage service={service} allServices={content.services} />;
  } else if (pathname === '/gallery') {
    page = <Gallery items={galleryCollection} customContainers={content.customContainers} />;
  } else if (pathname === '/founders') {
    page = <FoundersPage founders={content.founders} customContainers={content.customContainers} />;
  } else if (founder) {
    page = (
      <Fragment key={getFounderSlug(founder)}>
        <FounderDetailPage founder={founder} allFounders={content.founders} />
      </Fragment>
    );
  } else {
    page = (
      <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white">
        <div>
          <p className="section-kicker justify-center">404 · Page not found</p>
          <h1 className="section-title mt-5">
            Lost the <span className="text-brand">frame.</span>
          </h1>
          <a
            href="/"
            className="mt-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-brand"
          >
            Return home <span aria-hidden="true">→</span>
          </a>
        </div>
      </main>
    );
  }

  return (
    <>
      <CinematicCursor hideNativeCursor={!isUtilityRoute} />
      <Suspense fallback={<RouteFallback />}>{page}</Suspense>
    </>
  );
}
