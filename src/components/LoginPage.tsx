import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { PRIMARY_ADMIN_EMAIL, useAuth } from '../lib/AuthContext';
import { getSafeNextPath, navigate } from '../lib/router';
import BrandLogo from './BrandLogo';

type AuthMode = 'signin' | 'reset';

export default function LoginPage() {
  const { configured, loading, userId, userEmail, isAdmin, signIn, resetPassword, signOut } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState(PRIMARY_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.title = 'Fourza Media | Admin Sign In';
  }, []);

  useEffect(() => {
    if (!loading && userId && isAdmin) {
      navigate(getSafeNextPath('/admin'), { replace: true });
    }
  }, [loading, userId, isAdmin]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
        else navigate(getSafeNextPath('/admin'), { replace: true });
      } else {
        const res = await resetPassword(email);
        if (res.error) setError(res.error);
        else setNotice(`Password reset link sent to ${PRIMARY_ADMIN_EMAIL}. Check your inbox.`);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5 text-white">
        <div className="w-full max-w-md border border-white/10 bg-white/[0.035] p-7 sm:p-9">
          <div className="mb-6">
            <BrandLogo size="sm" />
          </div>
          <p className="section-kicker">Supabase Auth</p>
          <h1 className="section-title mt-4 text-4xl">
            Not <span className="text-brand">configured.</span>
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/60">
            Set <code className="text-brand">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-brand">VITE_SUPABASE_PUBLISHABLE_KEY</code> in your environment to enable Supabase
            Auth.
          </p>
          <a
            href="/admin"
            className="mt-6 inline-flex items-center gap-2 bg-brand px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black hover:bg-white"
          >
            Continue to Admin
          </a>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-white">
        <BrandLogo size="sm" />
        <div className="mt-8 h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">Checking session...</p>
      </main>
    );
  }

  if (userId && !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5 text-white">
        <div className="w-full max-w-md border border-white/10 bg-white/[0.035] p-7 sm:p-9">
          <div className="mb-6">
            <BrandLogo size="sm" />
          </div>
          <p className="section-kicker">Unauthorized account</p>
          <h1 className="section-title mt-4 text-4xl">
            Admin <span className="text-brand">only.</span>
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/65">
            Signed in as <strong className="text-white">{userEmail}</strong>, which is not authorized for the Fourza
            Media admin panel.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex cursor-pointer items-center gap-2 bg-brand px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black hover:bg-white"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-2 border border-white/15 px-5 py-3 text-[10px] uppercase tracking-[0.18em] text-white/75 hover:border-brand hover:text-brand"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Site
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-5 py-12 text-white">
      <div className="w-full max-w-md border border-white/10 bg-white/[0.035] p-7 sm:p-9">
        <a
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/50 transition-colors hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" /> Back to site
        </a>

        <div className="mb-6">
          <BrandLogo size="sm" />
        </div>

        <p className="section-kicker">Supabase Auth · Owner Only</p>
        <h1 className="section-title mt-4 text-4xl sm:text-5xl">
          {mode === 'signin' ? (
            <>
              Admin <span className="text-brand">login.</span>
            </>
          ) : (
            <>
              Reset <span className="text-brand">password.</span>
            </>
          )}
        </h1>

        <div className="mt-5 flex items-center gap-2.5 border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs text-white/80">
          <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
          <span>
            Restricted to authorized admin email only. Public signup is disabled.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
            Admin Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={PRIMARY_ADMIN_EMAIL}
              className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
            />
          </label>

          {mode === 'signin' && (
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.16em] text-white/50">
              Password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="border border-white/15 bg-black px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand"
              />
            </label>
          )}

          {error && (
            <p role="alert" className="border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </p>
          )}

          {notice && (
            <p role="status" className="border border-brand/35 bg-brand/10 px-3.5 py-2.5 text-xs text-white/90">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 bg-brand px-5 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-black transition-colors hover:bg-white disabled:opacity-50"
          >
            {mode === 'signin' ? <LogIn className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Send Reset Link'}
          </button>

          {mode === 'signin' ? (
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setError('');
                setNotice('');
              }}
              className="mt-1 inline-flex cursor-pointer items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/45 transition-colors hover:text-brand"
            >
              <KeyRound className="h-3.5 w-3.5" /> Forgot password?
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
                setNotice('');
              }}
              className="mt-1 cursor-pointer text-[10px] uppercase tracking-[0.16em] text-white/50 hover:text-brand"
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
