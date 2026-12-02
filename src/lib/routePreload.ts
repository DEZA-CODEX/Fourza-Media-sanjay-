export const loadAdminDashboard = () => import('../components/AdminDashboard');
export const loadLoginPage = () => import('../components/LoginPage');
export const loadProtectedRoute = () => import('../components/ProtectedRoute');
export const loadFoundersPage = () => import('../components/FoundersPage');
export const loadFounderDetailPage = () => import('../components/FounderDetailPage');
export const loadPortfolioPage = () => import('../components/PortfolioPage');
export const loadServiceDetailPage = () => import('../components/ServiceDetailPage');
export const loadGalleryPage = () => import('../components/Gallery');

const preloaded = new Set<string>();

export function preloadRoute(href: string): void {
  const path = href.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
  if (preloaded.has(path)) return;

  if (path === '/founders') {
    preloaded.add(path);
    void loadFoundersPage();
  } else if (path.startsWith('/founders/')) {
    preloaded.add('/founders/');
    void loadFounderDetailPage();
  } else if (path === '/portfolio') {
    preloaded.add(path);
    void loadPortfolioPage();
  } else if (path.startsWith('/portfolio/')) {
    preloaded.add('/portfolio/');
    void loadServiceDetailPage();
  } else if (path === '/gallery') {
    preloaded.add(path);
    void loadGalleryPage();
  } else if (path === '/admin') {
    preloaded.add(path);
    void Promise.all([loadProtectedRoute(), loadAdminDashboard()]);
  } else if (path === '/login') {
    preloaded.add(path);
    void loadLoginPage();
  }
}
