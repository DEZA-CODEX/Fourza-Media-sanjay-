import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Images,
  LayoutGrid,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { defaultContact } from '../data/contact';
import { defaultSiteContent, mergeSiteContent, type SiteContent } from '../data/siteContent';
import { useAuth } from '../lib/AuthContext';
import { navigate } from '../lib/router';
import { supabase } from '../lib/supabaseClient';
import { invalidateSiteContentCache } from '../lib/useSiteContent';
import BrandLogo from './BrandLogo';
import ContainerBuilderPanel from './admin/ContainerBuilderPanel';
import EditorAccessPanel from './admin/EditorAccessPanel';
import MediaManagerPanel from './admin/MediaManagerPanel';

type Enquiry = {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  service: string;
  message: string;
  status: string;
  email_status: string;
  email_sent_at: string | null;
  email_attempted_at: string | null;
  recipient_email: string | null;
  email_error: string | null;
  created_at: string;
};

type SettingsData = {
  recipient_email: string;
  business_email: string;
  business_phone: string;
  notify_admin: boolean;
};

type AdminTab = 'media' | 'containers' | 'enquiries' | 'editors' | 'settings';

const statuses = ['NEW', 'READ', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'];
const panel = 'border border-white/10 bg-white/[0.035]';

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data as T;
}

function summarizeCounts(rows: Enquiry[]) {
  return {
    total: rows.length,
    new: rows.filter((row) => row.status === 'NEW').length,
    read: rows.filter((row) => row.status === 'READ').length,
    responded: rows.filter((row) => row.status === 'RESPONDED').length,
    failed: rows.filter((row) => row.email_status === 'FAILED').length,
  };
}

export default function AdminDashboard() {
  const auth = useAuth();
  const useSupabaseMode = Boolean(auth.configured && supabase);

  // Legacy server/local fallback auth state (used only when VITE_SUPABASE_* is not configured)
  const [legacyEmail, setLegacyEmail] = useState('');
  const [legacyAuth, setLegacyAuth] = useState(false);
  const [localMode, setLocalMode] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');

  const authenticated = useSupabaseMode ? Boolean(auth.userId && auth.isAdmin) : legacyAuth;
  const isSuperAdmin = useSupabaseMode ? auth.isSuperAdmin : true;
  const isEditor = useSupabaseMode ? auth.isEditor : false;
  const email = useSupabaseMode ? (auth.userEmail ?? '') : legacyEmail;

  const [tab, setTab] = useState<AdminTab>('media');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  // CMS site content state
  const [savedContent, setSavedContent] = useState<SiteContent>(defaultSiteContent);
  const [draftContent, setDraftContent] = useState<SiteContent>(defaultSiteContent);
  const [contentUpdatedAt, setContentUpdatedAt] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Enquiries state
  const [items, setItems] = useState<Enquiry[]>([]);
  const [counts, setCounts] = useState({ total: 0, new: 0, read: 0, responded: 0, failed: 0 });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Enquiry | null>(null);

  // Settings state
  const [settings, setSettings] = useState<SettingsData>({
    recipient_email: '',
    business_email: defaultContact.email,
    business_phone: defaultContact.phones.join(' / '),
    notify_admin: true,
  });
  const [fallbackEmail, setFallbackEmail] = useState('');

  const hasUnsavedContent = useMemo(
    () => JSON.stringify(draftContent) !== JSON.stringify(savedContent),
    [draftContent, savedContent],
  );

  const loadEnquiries = useCallback(async () => {
    if (useSupabaseMode && supabase) {
      const { data, error: dbErr } = await supabase
        .from('enquiries')
        .select('id,full_name,email,mobile,service,message,status,email_status,email_sent_at,email_attempted_at,recipient_email,created_at,email_error')
        .order('created_at', { ascending: false });
      if (dbErr) throw new Error(dbErr.message);
      const rows = (data ?? []) as Enquiry[];
      setItems(rows);
      setCounts(summarizeCounts(rows));
      return;
    }

    const result = await api<{ enquiries: Enquiry[]; counts: typeof counts }>('/api/admin/enquiries');
    setItems(result.enquiries);
    setCounts(result.counts);
  }, [useSupabaseMode]);

  const loadSettings = useCallback(async () => {
    if (useSupabaseMode && supabase) {
      const { data, error: dbErr } = await supabase
        .from('fourza_settings')
        .select('recipient_email,business_email,business_phone,notify_admin')
        .eq('id', 1)
        .maybeSingle();
      if (dbErr) throw new Error(dbErr.message);
      setSettings({
        recipient_email: data?.recipient_email ?? '',
        business_email: data?.business_email ?? defaultContact.email,
        business_phone: data?.business_phone ?? defaultContact.phones.join(' / '),
        notify_admin: data?.notify_admin !== false,
      });
      setFallbackEmail('');
      return;
    }

    const result = await api<{ settings: SettingsData; fallbackEmail: string }>('/api/admin/settings');
    setSettings(result.settings);
    setFallbackEmail(result.fallbackEmail);
  }, [useSupabaseMode]);

  const loadSiteContent = useCallback(async () => {
    if (useSupabaseMode && supabase) {
      const { data, error: dbErr } = await supabase
        .from('fourza_site_content')
        .select('content,updated_at')
        .eq('id', 1)
        .maybeSingle();
      if (dbErr) throw new Error(dbErr.message);
      const merged = mergeSiteContent((data?.content as Partial<SiteContent> | null) ?? null);
      setSavedContent(merged);
      setDraftContent(merged);
      setContentUpdatedAt(data?.updated_at ?? null);
      return;
    }

    const result = await api<{ content: Partial<SiteContent> | null; updatedAt: string | null }>(
      '/api/admin/site-content',
    );
    const merged = mergeSiteContent(result.content);
    setSavedContent(merged);
    setDraftContent(merged);
    setContentUpdatedAt(result.updatedAt);
  }, [useSupabaseMode]);

  // Legacy session probe only when Supabase Auth is NOT configured
  useEffect(() => {
    if (useSupabaseMode) return;
    fetch('/api/admin/mode', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((mode) => {
        if (mode?.localMode) {
          setLocalMode(true);
          if (mode.defaultEmail) setLoginEmail((prev) => prev || mode.defaultEmail);
        }
      })
      .catch(() => {});

    api<{ email: string; localMode?: boolean }>('/api/admin/session')
      .then((result) => {
        setLegacyAuth(true);
        setLegacyEmail(result.email);
        if (result.localMode) setLocalMode(true);
      })
      .catch(() => {});
  }, [useSupabaseMode]);

  useEffect(() => {
    if (!authenticated) return;
    loadSiteContent().catch((e) => setError(e.message));
    if (isSuperAdmin) {
      loadEnquiries().catch((e) => setError(e.message));
      loadSettings().catch((e) => setError(e.message));
    }
  }, [authenticated, isSuperAdmin, loadSiteContent, loadEnquiries, loadSettings]);

  // Keep Content Editors strictly within Media & Extra Containers tabs
  useEffect(() => {
    if (!isSuperAdmin && (tab === 'enquiries' || tab === 'editors' || tab === 'settings')) {
      setTab('media');
    }
  }, [isSuperAdmin, tab]);

  const visible = useMemo(
    () =>
      items
        .filter(
          (item) =>
            (filter === 'ALL' || item.status === filter || (filter === 'FAILED' && item.email_status === 'FAILED')) &&
            `${item.full_name} ${item.email} ${item.mobile} ${item.service} ${item.message}`
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          sort === 'newest' ? b.created_at.localeCompare(a.created_at) : a.created_at.localeCompare(b.created_at),
        ),
    [items, filter, query, sort],
  );
  const pageSize = 10;
  const pageItems = visible.slice(page * pageSize, (page + 1) * pageSize);

  const legacySignIn = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api<{ email: string; localMode?: boolean }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password }),
      });
      setLegacyEmail(result.email);
      if (result.localMode) setLocalMode(true);
      setLegacyAuth(true);
      setPassword('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveSiteContent = async () => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      // Defense-in-depth alongside Postgres trigger: Content Editors never overwrite Founders or founders-bottom containers
      const payloadToSave: SiteContent = isSuperAdmin
        ? draftContent
        : {
            ...draftContent,
            founders: savedContent.founders,
            customContainers: [
              ...draftContent.customContainers.filter((c) => c.placement !== 'founders-bottom'),
              ...savedContent.customContainers.filter((c) => c.placement === 'founders-bottom'),
            ],
          };

      if (useSupabaseMode && supabase) {
        const updatedAt = new Date().toISOString();
        const { error: dbErr } = await supabase
          .from('fourza_site_content')
          .upsert({ id: 1, content: payloadToSave, updated_at: updatedAt }, { onConflict: 'id' });
        if (dbErr) throw new Error(dbErr.message);
        const merged = mergeSiteContent(payloadToSave);
        setSavedContent(merged);
        setDraftContent(merged);
        setContentUpdatedAt(updatedAt);
        invalidateSiteContentCache(merged);
        setSuccess('Site images & containers published live to Supabase!');
        return;
      }

      const result = await api<{ content: Partial<SiteContent>; updatedAt: string }>('/api/admin/site-content', {
        method: 'PUT',
        body: JSON.stringify({ content: payloadToSave }),
      });
      const merged = mergeSiteContent(result.content);
      setSavedContent(merged);
      setDraftContent(merged);
      setContentUpdatedAt(result.updatedAt);
      invalidateSiteContentCache(merged);
      setSuccess('Site images & containers published live!');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resetSiteContent = async () => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      if (useSupabaseMode && supabase) {
        const { error: dbErr } = await supabase.from('fourza_site_content').delete().eq('id', 1);
        if (dbErr) throw new Error(dbErr.message);
      } else {
        await api('/api/admin/site-content', { method: 'DELETE' });
      }
      setSavedContent(defaultSiteContent);
      setDraftContent(defaultSiteContent);
      setContentUpdatedAt(null);
      setConfirmReset(false);
      invalidateSiteContentCache(defaultSiteContent);
      setSuccess('Reset site images & containers back to defaults.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (item: Enquiry, status: string) => {
    try {
      if (useSupabaseMode && supabase) {
        const { data, error: dbErr } = await supabase
          .from('enquiries')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', item.id)
          .select('*')
          .single();
        if (dbErr) throw new Error(dbErr.message);
        const updated = data as Enquiry;
        setItems((list) => {
          const next = list.map((row) => (row.id === item.id ? updated : row));
          setCounts(summarizeCounts(next));
          return next;
        });
        setSelected(updated);
        return;
      }

      const result = await api<{ enquiry: Enquiry }>(`/api/admin/enquiries/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setItems((list) => list.map((row) => (row.id === item.id ? result.enquiry : row)));
      setSelected(result.enquiry);
      await loadEnquiries();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const deleteEnquiry = async (item: Enquiry) => {
    if (!useSupabaseMode || !supabase) return;
    setBusy(true);
    setError('');
    try {
      const { error: dbErr } = await supabase.from('enquiries').delete().eq('id', item.id);
      if (dbErr) throw new Error(dbErr.message);
      setItems((list) => {
        const next = list.filter((row) => row.id !== item.id);
        setCounts(summarizeCounts(next));
        return next;
      });
      setSelected(null);
      setSuccess('Enquiry deleted.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const retry = async (item: Enquiry) => {
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/enquiries/${item.id}/retry`, { method: 'POST' });
      await loadEnquiries();
      setSelected((old) => (old ? { ...old, email_status: 'SENT', email_error: null } : old));
      setSuccess('Email sent successfully.');
    } catch (e) {
      setError((e as Error).message);
      await loadEnquiries();
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (useSupabaseMode && supabase) {
        const { error: dbErr } = await supabase.from('fourza_settings').upsert(
          {
            id: 1,
            recipient_email: settings.recipient_email.trim() || null,
            business_email: settings.business_email.trim() || null,
            business_phone: settings.business_phone.trim() || null,
            notify_admin: settings.notify_admin,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' },
        );
        if (dbErr) throw new Error(dbErr.message);
        setSuccess('Settings saved to Supabase.');
        await loadSettings();
        return;
      }

      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
      setSuccess('Settings saved.');
      await loadSettings();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    if (useSupabaseMode) {
      await auth.signOut();
      navigate('/login', { replace: true });
      return;
    }
    await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setLegacyAuth(false);
    setLegacyEmail('');
  };

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5 text-white">
        <form onSubmit={legacySignIn} className={`${panel} w-full max-w-md p-7 sm:p-9`}>
          <a
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/50 hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" /> Back to site
          </a>
          <div className="mb-6">
            <BrandLogo size="sm" />
          </div>
          <p className="section-kicker">Secure access</p>
          <h1 className="section-title mt-4 text-4xl sm:text-5xl">
            Admin <span className="text-brand">panel.</span>
          </h1>
          {localMode && (
            <p className="mt-4 border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs leading-5 text-white/80">
              Local dev storage active — edits save directly to <code className="text-brand">server/data/</code> until
              Supabase is connected.
            </p>
          )}
          <div className="mt-7 grid gap-4">
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Email
              <input
                required
                type="email"
                autoComplete="username"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-brand"
              />
            </label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-brand"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-red-300">
                {error}
              </p>
            )}
            <button
              disabled={busy}
              className="cursor-pointer bg-brand px-5 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-black transition-colors hover:bg-white disabled:opacity-50"
            >
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080808] pb-20 text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/90 px-5 py-4 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a href="/" className="group inline-flex items-center gap-3" aria-label="Fourza Media Private Limited home">
              <BrandLogo size="sm" />
            </a>
            <span
              className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] ${
                isEditor
                  ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-brand/35 bg-brand/10 text-brand'
              }`}
            >
              {isEditor ? <UserCog className="h-3 w-3" /> : useSupabaseMode && <ShieldCheck className="h-3 w-3" />}
              {useSupabaseMode
                ? isSuperAdmin
                  ? 'SUPER ADMIN'
                  : 'CONTENT EDITOR'
                : localMode
                  ? 'ADMIN · LOCAL'
                  : 'ADMIN'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/75 transition-colors hover:border-brand hover:text-brand"
            >
              View Live Site <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <span className="hidden text-xs text-white/45 md:inline">{email}</span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[9px] uppercase tracking-[0.17em] text-white/55 hover:text-brand"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-kicker">Fourza Media / Studio CMS</p>
            <h1 className="section-title mt-3 text-4xl sm:text-5xl">
              {tab === 'media' && (
                <>
                  Images &amp; <span className="text-brand">Media.</span>
                </>
              )}
              {tab === 'containers' && (
                <>
                  Extra <span className="text-brand">Containers.</span>
                </>
              )}
              {isSuperAdmin && tab === 'enquiries' && (
                <>
                  Enquiries<span className="text-brand">.</span>
                </>
              )}
              {tab === 'editors' && (
                <>
                  Editor <span className="text-brand">Logins.</span>
                </>
              )}
              {tab === 'settings' && (
                <>
                  Settings<span className="text-brand">.</span>
                </>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['media', 'Images & Media', Images],
                [
                  'containers',
                  `Extra Containers (${
                    isSuperAdmin
                      ? draftContent.customContainers.length
                      : draftContent.customContainers.filter((c) => c.placement !== 'founders-bottom').length
                  })`,
                  LayoutGrid,
                ],
                ...(isSuperAdmin
                  ? ([
                      ['enquiries', `Enquiries (${counts.total})`, Mail],
                      ...(useSupabaseMode ? ([['editors', 'Editor Logins', UserCog]] as const) : []),
                      ['settings', 'Settings', Settings],
                    ] as const)
                  : []),
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex cursor-pointer items-center gap-2 border px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                  tab === key
                    ? 'border-brand bg-brand text-black'
                    : 'border-white/15 bg-black/40 text-white/60 hover:border-brand/50 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Publish Toolbar for Images & Extra Containers */}
        {(tab === 'media' || tab === 'containers') && (
          <div
            className={`mb-6 flex flex-wrap items-center justify-between gap-4 border px-5 py-4 transition-colors ${
              hasUnsavedContent ? 'border-brand/60 bg-brand/10' : 'border-white/10 bg-white/[0.025]'
            }`}
          >
            <div className="text-xs">
              {hasUnsavedContent ? (
                <span className="font-semibold text-brand">Unsaved changes ready to publish</span>
              ) : (
                <span className="text-white/55">
                  All changes published
                  {contentUpdatedAt ? ` · Last updated ${new Date(contentUpdatedAt).toLocaleString('en-IN')}` : ''}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasUnsavedContent && (
                <button
                  type="button"
                  onClick={() => setDraftContent(savedContent)}
                  className="cursor-pointer border border-white/20 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/75 hover:border-white hover:text-white"
                >
                  Discard
                </button>
              )}
              {isSuperAdmin && (
                !confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-3.5 py-2.5 text-[9px] uppercase tracking-[0.16em] text-white/55 hover:border-red-400/50 hover:text-red-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 border border-red-400/40 bg-red-500/10 px-3 py-1.5">
                    <span className="text-[10px] text-red-200">Reset all media &amp; containers?</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={resetSiteContent}
                      className="cursor-pointer bg-red-500 px-2.5 py-1 text-[9px] font-bold uppercase text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer text-[9px] uppercase text-white/60 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                )
              )}
              <button
                type="button"
                disabled={busy || !hasUnsavedContent}
                onClick={saveSiteContent}
                className="inline-flex cursor-pointer items-center gap-2 bg-brand px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-black shadow-[0_6px_22px_rgba(255,138,0,0.28)] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save className="h-4 w-4" /> {busy ? 'Saving...' : 'Save & Publish'}
              </button>
            </div>
          </div>
        )}

        {(error || success) && (
          <div
            className={`mb-5 flex items-center justify-between border px-4 py-3 text-sm ${
              error ? 'border-red-400/30 bg-red-500/10 text-red-200' : 'border-brand/40 bg-brand/10 text-white'
            }`}
          >
            <span>{error || success}</span>
            <button
              type="button"
              onClick={() => {
                setError('');
                setSuccess('');
              }}
              aria-label="Dismiss"
              className="cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {isEditor && (
          <div className="mb-5 flex items-center gap-2.5 border border-white/12 bg-white/[0.025] px-4 py-3 text-xs text-white/70">
            <UserCog className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              Signed in as <strong className="text-white">Content Editor</strong> — you can update Gallery, Hero
              Slider, Portfolio &amp; Services, Client Logos, and Extra Containers. The Founders page, Enquiries, and
              Settings are managed exclusively by the Super Admin.
            </span>
          </div>
        )}

        {tab === 'media' && (
          <MediaManagerPanel
            content={draftContent}
            onChange={setDraftContent}
            canManageFounders={isSuperAdmin}
          />
        )}

        {tab === 'containers' && (
          <ContainerBuilderPanel
            containers={draftContent.customContainers}
            canManageFounders={isSuperAdmin}
            onChange={(customContainers) => setDraftContent({ ...draftContent, customContainers })}
          />
        )}

        {isSuperAdmin && tab === 'editors' && useSupabaseMode && <EditorAccessPanel />}

        {isSuperAdmin && tab === 'settings' && (
          <form onSubmit={saveSettings} className={`${panel} max-w-3xl p-5 sm:p-8`}>
            <p className="section-kicker">Business settings</p>
            <h2 className="mt-4 font-display text-3xl font-bold uppercase">Contact &amp; delivery</h2>
            <p className="mt-3 text-sm leading-6 text-white/45">
              SMTP settings are kept on the server in environment variables. Contact details and admin notification
              preferences below are stored securely under Supabase RLS.
            </p>
            <label className="mt-7 grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Enquiry recipient email
              <input
                type="email"
                value={settings.recipient_email || ''}
                onChange={(e) => setSettings({ ...settings, recipient_email: e.target.value })}
                placeholder={fallbackEmail || 'Uses ADMIN_EMAIL fallback'}
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-brand"
              />
              <span className="normal-case tracking-normal text-white/35">
                Leave blank to use server fallback{fallbackEmail ? `: ${fallbackEmail}` : '.'}
              </span>
            </label>
            <label className="mt-5 grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Business contact email
              <input
                type="email"
                value={settings.business_email || ''}
                onChange={(e) => setSettings({ ...settings, business_email: e.target.value })}
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-brand"
              />
            </label>
            <label className="mt-5 grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Business phone number(s)
              <input
                value={settings.business_phone || ''}
                onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })}
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-brand"
              />
            </label>
            <button
              disabled={busy}
              className="mt-7 inline-flex cursor-pointer items-center gap-2 bg-brand px-5 py-4 text-[10px] font-bold uppercase tracking-[0.17em] text-black hover:bg-white disabled:opacity-50"
            >
              Save Settings <Check className="h-4 w-4" />
            </button>
          </form>
        )}

        {isSuperAdmin && tab === 'enquiries' && (
          <>
            <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                ['Total', counts.total],
                ['New', counts.new],
                ['Read', counts.read],
                ['Responded', counts.responded],
                ['Failed delivery', counts.failed],
              ].map(([label, value]) => (
                <div key={String(label)} className={`${panel} p-4 sm:p-5`}>
                  <p className="text-[9px] uppercase tracking-[0.15em] text-white/40">{label}</p>
                  <p className="mt-3 font-display text-3xl font-bold">{value}</p>
                </div>
              ))}
            </div>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Search name, email, phone, service..."
                  className="w-full border border-white/12 bg-black/50 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand"
                />
              </label>
              <select
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
                className="border border-white/12 bg-black px-4 py-3 text-xs"
              >
                <option value="ALL">All enquiries</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
                <option value="FAILED">Failed email</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
                className="border border-white/12 bg-black px-4 py-3 text-xs"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <button
                type="button"
                onClick={() => loadEnquiries().catch((e) => setError(e.message))}
                className="cursor-pointer border border-white/12 px-4 text-white/60 hover:border-brand hover:text-brand"
                aria-label="Refresh enquiries"
              >
                <RefreshCw className="mx-auto h-4 w-4" />
              </button>
            </div>
            <div className={`${panel} overflow-x-auto`}>
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead className="bg-white/[0.025] text-[9px] uppercase tracking-[0.14em] text-white/40">
                  <tr>
                    {['Date', 'Name', 'Email', 'Mobile', 'Service', 'Message preview', 'Email', 'Status'].map(
                      (heading) => (
                        <th key={heading} className="border-b border-white/10 px-4 py-4 font-medium">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelected(item)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.035]"
                    >
                      <td className="whitespace-nowrap border-b border-white/5 px-4 py-4 text-[10px] text-white/50">
                        {new Date(item.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="border-b border-white/5 px-4 py-4 text-xs font-semibold">{item.full_name}</td>
                      <td className="border-b border-white/5 px-4 py-4 text-xs text-white/60">{item.email}</td>
                      <td className="border-b border-white/5 px-4 py-4 text-xs text-white/60">{item.mobile}</td>
                      <td className="border-b border-white/5 px-4 py-4 text-xs text-white/65">{item.service}</td>
                      <td className="max-w-52 border-b border-white/5 px-4 py-4 text-xs text-white/45">
                        {item.message.slice(0, 70)}
                        {item.message.length > 70 ? '...' : ''}
                      </td>
                      <td
                        className={`border-b border-white/5 px-4 py-4 text-[9px] uppercase tracking-[0.12em] ${
                          item.email_status === 'SENT'
                            ? 'text-emerald-300'
                            : item.email_status === 'FAILED'
                              ? 'text-red-300'
                              : 'text-white/45'
                        }`}
                      >
                        {item.email_status}
                      </td>
                      <td className="border-b border-white/5 px-4 py-4 text-[9px] uppercase tracking-[0.1em] text-brand">
                        {item.status.replace('_', ' ')}
                      </td>
                    </tr>
                  ))}
                  {pageItems.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-sm text-white/40">
                        No enquiries match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-white/40">
              <span>{visible.length} enquiries</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((n) => n - 1)}
                  className="cursor-pointer border border-white/15 px-3 py-2 disabled:opacity-30"
                >
                  Previous
                </button>
                <span>
                  {page + 1} / {Math.max(1, Math.ceil(visible.length / pageSize))}
                </span>
                <button
                  type="button"
                  disabled={(page + 1) * pageSize >= visible.length}
                  onClick={() => setPage((n) => n + 1)}
                  className="cursor-pointer border border-white/15 px-3 py-2 disabled:opacity-30"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xl overflow-y-auto border-l border-white/10 bg-[#0c0c0c] p-6 sm:p-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="section-kicker">Enquiry details</p>
                <h2 className="mt-4 font-display text-3xl font-bold uppercase">{selected.full_name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="cursor-pointer border border-white/15 p-2 text-white/55 hover:text-brand"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-8 grid gap-5">
              {[
                ['Email', selected.email],
                ['Mobile', selected.mobile],
                ['Service', selected.service],
                ['Submitted date', new Date(selected.created_at).toLocaleString('en-IN')],
                ['Email status', selected.email_status],
                [
                  'Email attempted',
                  selected.email_attempted_at
                    ? new Date(selected.email_attempted_at).toLocaleString('en-IN')
                    : 'Not attempted',
                ],
                ['Recipient', selected.recipient_email || 'Not set'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[9px] uppercase tracking-[0.18em] text-white/35">{label}</dt>
                  <dd className="mt-1 break-words text-sm text-white/80">{value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-[9px] uppercase tracking-[0.18em] text-white/35">Message</dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/75">{selected.message}</dd>
              </div>
            </dl>
            {selected.email_error && (
              <p className="mt-5 border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-200">
                {selected.email_error}
              </p>
            )}
            <label className="mt-7 grid gap-2 text-[9px] uppercase tracking-[0.16em] text-white/40">
              Enquiry status
              <select
                value={selected.status}
                onChange={(e) => changeStatus(selected, e.target.value)}
                className="border border-white/15 bg-black px-4 py-3 text-xs text-white"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            {!useSupabaseMode && selected.email_status === 'FAILED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => retry(selected)}
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-brand px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-black disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" /> Retry Email
              </button>
            )}
            {useSupabaseMode && (
              <button
                type="button"
                disabled={busy}
                onClick={() => deleteEnquiry(selected)}
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-red-400/30 bg-red-500/10 px-5 py-3.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-red-200 hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> Delete Enquiry
              </button>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
