import { useEffect, useState } from 'react';

const NAV_EVENT = 'fourza:navigate';

export function getNormalizedPathname(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  if (options.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function getSafeNextPath(fallback = '/admin'): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('next') ?? '';
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw === '/login') {
    return fallback;
  }
  return raw;
}

export function usePathname(): string {
  const [pathname, setPathname] = useState(getNormalizedPathname);

  useEffect(() => {
    const sync = () => setPathname(getNormalizedPathname());
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return pathname;
}
