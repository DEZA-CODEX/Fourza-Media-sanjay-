import { useEffect, useState } from 'react';
import { defaultSiteContent, mergeSiteContent, type SiteContent } from '../data/siteContent';
import { supabase } from './supabaseClient';

let cachedContent: SiteContent | null = null;
let inflightRequest: Promise<SiteContent> | null = null;

export async function fetchSiteContent(force = false): Promise<SiteContent> {
  if (!force && cachedContent) return cachedContent;
  if (!force && inflightRequest) return inflightRequest;

  inflightRequest = (async () => {
    // 1. Prefer live Supabase RLS-readable public.fourza_site_content when configured
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('fourza_site_content')
          .select('content')
          .eq('id', 1)
          .maybeSingle();
        if (!error && data?.content && typeof data.content === 'object') {
          const merged = mergeSiteContent(data.content as Partial<SiteContent>);
          cachedContent = merged;
          return merged;
        }
      } catch {
        // Fall through to Express /api/site-content or defaults
      }
    }

    // 2. Fallback to Express /api/site-content (local dev file or server-side Supabase)
    try {
      const response = await fetch('/api/site-content', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const merged = mergeSiteContent(data?.content ?? null);
        cachedContent = merged;
        return merged;
      }
    } catch {
      // Fall through to bundled defaults
    }

    cachedContent = defaultSiteContent;
    return defaultSiteContent;
  })().finally(() => {
    inflightRequest = null;
  });

  return inflightRequest;
}

export function invalidateSiteContentCache(next?: SiteContent) {
  cachedContent = next ?? null;
}

export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>(cachedContent ?? defaultSiteContent);
  const [loaded, setLoaded] = useState(Boolean(cachedContent));

  useEffect(() => {
    let active = true;
    fetchSiteContent().then((result) => {
      if (!active) return;
      setContent(result);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return { content, loaded };
}
