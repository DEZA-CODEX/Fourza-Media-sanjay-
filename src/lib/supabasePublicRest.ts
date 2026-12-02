const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

export const hasPublicSupabaseRest = Boolean(supabaseUrl && supabasePublishableKey);

function getRestHeaders(): HeadersInit {
  return {
    apikey: supabasePublishableKey,
    Authorization: `Bearer ${supabasePublishableKey}`,
    Accept: 'application/json',
  };
}

export async function fetchPublicSiteContentRow(): Promise<Record<string, unknown> | null> {
  if (!hasPublicSupabaseRest) return null;
  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/fourza_site_content?select=content&id=eq.1&limit=1`,
      {
        headers: getRestHeaders(),
        cache: 'no-store',
      },
    );
    if (!response.ok) return null;
    const rows = (await response.json()) as { content?: unknown }[];
    const content = rows?.[0]?.content;
    return content && typeof content === 'object' ? (content as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export type PublicEnquiryPayload = {
  full_name: string;
  email: string;
  mobile: string;
  service: string;
  message: string;
};

export async function insertPublicEnquiry(payload: PublicEnquiryPayload): Promise<{ error: string | null }> {
  if (!hasPublicSupabaseRest) {
    return { error: 'Public Supabase REST is not configured.' };
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/enquiries`, {
    method: 'POST',
    headers: {
      ...getRestHeaders(),
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      ...payload,
      status: 'NEW',
      email_status: 'PENDING',
    }),
  });

  if (!response.ok) {
    let message = 'Unable to submit enquiry.';
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody?.message) message = errBody.message;
    } catch {
      // Keep default message
    }
    return { error: message };
  }
  return { error: null };
}
