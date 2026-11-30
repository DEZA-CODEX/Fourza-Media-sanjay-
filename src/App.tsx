import { useEffect, useMemo } from 'react';
import AdminDashboard from './components/AdminDashboard';
import CinematicAgencySite from './components/CinematicAgencySite';
import CinematicCursor from './components/CinematicCursor';
import Gallery from './components/Gallery';
import LoginPage from './components/LoginPage';
import PortfolioPage from './components/PortfolioPage';
import ProtectedRoute from './components/ProtectedRoute';
import ServiceDetailPage from './components/ServiceDetailPage';
import { galleryFiles } from 'virtual:fourza-gallery';
import { usePathname } from './lib/router';
import { useSiteContent } from './lib/useSiteContent';

export default function App() {
  const { content } = useSiteContent();
  const pathname = usePathname();
  const slug = pathname.startsWith('/portfolio/') ? pathname.slice('/portfolio/'.length) : '';
  const service = slug ? content.services.find((item) => item.slug === slug) : undefined;

  const galleryCollection = useMemo(
    () => [
      ...content.galleryItems,
      ...galleryFiles.filter((file) => !content.galleryItems.some((item) => item.src === file.src)),
    ],
    [content.galleryItems],
  );

  useEffect(() => {
    if (pathname === '/gallery') {
      document.title = 'Fourza Media | Gallery';
      document.querySelector('meta[name="description"]')?.setAttribute('content', 'A growing collection of celebrations, portraits and stories seen through the Fourza lens.');
    } else if (pathname === '/portfolio') {
      document.title = 'Fourza Media | Portfolio';
      document.querySelector('meta[name="description"]')?.setAttribute('content', 'Explore Fourza Media work across events, photography, wedding films, branding, advertising, and web design.');
    } else if (pathname === '/admin') {
      document.title = 'Fourza Media | Admin';
    } else if (pathname === '/login') {
      document.title = 'Fourza Media | Sign In';
    } else if (!service && pathname !== '/') {
      document.title = 'Fourza Media | Page Not Found';
    }
  }, [pathname, service]);

  const isUtilityRoute = pathname === '/admin' || pathname === '/login';

  let page;
  if (pathname === '/') {
    page = <CinematicAgencySite content={content} />;
  } else if (pathname === '/login') {
    page = <LoginPage />;
  } else if (pathname === '/admin') {
    page = (
      <ProtectedRoute requireAdmin>
        <AdminDashboard />
      </ProtectedRoute>
    );
  } else if (pathname === '/portfolio') {
    page = <PortfolioPage services={content.services} customContainers={content.customContainers} />;
  } else if (service) {
    page = <ServiceDetailPage service={service} allServices={content.services} />;
  } else if (pathname === '/gallery') {
    page = <Gallery items={galleryCollection} customContainers={content.customContainers} />;
  } else {
    page = (
      <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white">
        <div>
          <p className="section-kicker justify-center">404 · Page not found</p>
          <h1 className="section-title mt-5">Lost the <span className="text-brand">frame.</span></h1>
          <a href="/" className="mt-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-brand">Return home <span aria-hidden="true">→</span></a>
        </div>
      </main>
    );
  }

  return (
    <>
      <CinematicCursor hideNativeCursor={!isUtilityRoute} />
      {page}
    </>
  );
}
