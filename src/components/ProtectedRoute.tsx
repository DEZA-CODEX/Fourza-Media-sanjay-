import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { navigate } from '../lib/router';
import BrandLogo from './BrandLogo';

type ProtectedRouteProps = {
  children: ReactNode;
  requireAdmin?: boolean;
};

export default function ProtectedRoute({ children, requireAdmin = true }: ProtectedRouteProps) {
  const { configured, loading, userId, userEmail, isAdmin, signOut } = useAuth();

  useEffect(() => {
    if (!configured || loading) return;
    if (!userId) {
      const current = `${window.location.pathname}${window.location.search}`;
      const next = current && current !== '/login' ? `?next=${encodeURIComponent(current)}` : '';
      navigate(`/login${next}`, { replace: true });
    }
  }, [configured, loading, userId]);

  // If VITE_SUPABASE_* env vars are not set, fall through to legacy local/server admin auth.
  if (!configured) {
    return <>{children}</>;
  }

  if (loading || !userId) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center text-white">
        <BrandLogo size="sm" />
        <div className="mt-8 h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
          {loading ? 'Verifying session...' : 'Redirecting to login...'}
        </p>
      </main>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5 text-white">
        <div className="w-full max-w-md border border-white/10 bg-white/[0.035] p-7 sm:p-9">
          <div className="mb-6">
            <BrandLogo size="sm" />
          </div>
          <div className="inline-flex items-center gap-2 border border-red-400/30 bg-red-500/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-red-300">
            <ShieldAlert className="h-3.5 w-3.5" /> 403 · Admin Access Required
          </div>
          <h1 className="section-title mt-5 text-4xl">
            Access <span className="text-brand">denied.</span>
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/65">
            You are signed in as <strong className="text-white">{userEmail || 'an authenticated user'}</strong>, which
            is not listed in <code className="text-brand">public.fourza_admin_users</code>.
          </p>
          <p className="mt-3 text-xs leading-5 text-white/45">
            Ask an existing administrator to add your user ID to the admin allowlist in Supabase, or sign in with an
            authorized admin account.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/login', { replace: true });
              }}
              className="inline-flex cursor-pointer items-center gap-2 bg-brand px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black transition-colors hover:bg-white"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-2 border border-white/15 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75 transition-colors hover:border-brand hover:text-brand"
            >
              <ArrowLeft className="h-4 w-4" /> Return Home
            </a>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
