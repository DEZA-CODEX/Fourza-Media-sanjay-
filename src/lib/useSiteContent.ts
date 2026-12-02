import { useEffect, useState } from 'react';
import { defaultSiteContent, mergeSiteContent, type SiteContent } from '../data/siteContent';
import { fetchPublicSiteContentRow, hasPublicSupabaseRest } from './supabasePublicRest';

const STORAGE_CACHE_KEY = 'fourza_site_content_swr_v1';

function readStoredContent(): SiteContent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    if (parsed && typeof parsed === 'object') {
      return mergeSiteContent(parsed);
    }
  } catch {
    // Ignore corrupt or blocked storage
  }
  return null;
}

function writeStoredContent(content: SiteContent): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(content));
  } catch {
    // Ignore storage quota errors
  }
}

let cachedContent: SiteContent | null = readStoredContent();
let cachedJson = cachedContent ? JSON.stringify(cachedContent) : '';
let inflightRequest: Promise<SiteContent> | null = null;

export async function fetchSiteContent(force = false): Promise<SiteContent> {
  if (!force && inflightRequest) return inflightRequest;

  inflightRequest = (async () => {
    // 1. Prefer lightweight public REST fetch (zero 207KB SDK cost on public pages!)
    if (hasPublicSupabaseRest) {
      const row = await fetchPublicSiteContentRow();
      if (row) {
        const merged = mergeSiteContent(row as Partial<SiteContent>);
        const nextJson = JSON.stringify(merged);
        if (nextJson !== cachedJson) {
          cachedContent = merged;
          cachedJson = nextJson;
          writeStoredContent(merged);
        }
        return cachedContent ?? merged;
      }
    }

    // 2. Fallback to Express /api/site-content (local dev file or server-side Supabase)
    try {
      const response = await fetch('/api/site-content', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const merged = mergeSiteContent(data?.content ?? null);
        const nextJson = JSON.stringify(merged);
        if (nextJson !== cachedJson) {
          cachedContent = merged;
          cachedJson = nextJson;
          writeStoredContent(merged);
        }
        return cachedContent ?? merged;
      }
    } catch {
      // Fall through to bundled defaults
    }

    if (!cachedContent) {
      cachedContent = defaultSiteContent;
      cachedJson = JSON.stringify(defaultSiteContent);
    }
    return cachedContent;
  })().finally(() => {
    inflightRequest = null;
  });

  return inflightRequest;
}

export function invalidateSiteContentCache(next?: SiteContent) {
  cachedContent = next ?? null;
  cachedJson = next ? JSON.stringify(next) : '';
  if (next) {
    writeStoredContent(next);
  } else if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>(cachedContent ?? defaultSiteContent);
  const [loaded, setLoaded] = useState(Boolean(cachedContent));

  useEffect(() => {
    let active = true;
    fetchSiteContent().then((result) => {
      if (!active) return;
      setContent((prev) => (prev === result ? prev : result));
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return { content, loaded };
}
