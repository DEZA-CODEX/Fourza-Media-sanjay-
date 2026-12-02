import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

export type ContentEditorAccount = {
  user_id: string;
  email: string;
  full_name: string;
  active: boolean;
  created_at: string;
  last_sign_in_at: string | null;
};

const inputCls =
  'w-full border border-white/15 bg-black px-3.5 py-2.5 text-xs text-white outline-none transition-colors placeholder:text-white/25 focus:border-brand';
const labelCls = 'grid gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45';

function generateStrongPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#%!';
  const array = new Uint32Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < length; i++) array[i] = Math.floor(Math.random() * chars.length);
  }
  return Array.from(array, (n) => chars[n % chars.length]).join('');
}

async function callManageEditors<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error('Your Super Admin session expired. Please sign in again.');

  const { data, error } = await supabase.functions.invoke('manage-editors', {
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (error) {
    let message = error.message || 'Could not reach editor management service.';
    try {
      const ctxBody = await (error as { context?: Response }).context?.json();
      if (ctxBody?.error) message = ctxBody.error;
    } catch {
      // Ignore parse error and use base message
    }
    throw new Error(message);
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }

  return data as T;
}

export default function EditorAccessPanel() {
  const [editors, setEditors] = useState<ContentEditorAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);

  // Last created / reset credentials card for 1-click sharing
  const [sharedCreds, setSharedCreds] = useState<{
    name: string;
    email: string;
    password: string;
    action: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Per-editor reset password & delete confirmation state
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadEditors = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const result = await callManageEditors<{ editors: ContentEditorAccount[] }>({ action: 'list' });
      setEditors(result.editors ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load editor accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEditors();
  }, [loadEditors]);

  const copyCredentials = async () => {
    if (!sharedCreds) return;
    const loginUrl = `${window.location.origin}/login`;
    const text = [
      'Fourza Media — Content Editor Login',
      `Login URL: ${loginUrl}`,
      `Email ID: ${sharedCreds.email}`,
      `Password: ${sharedCreds.password}`,
      'Access: Site Images, Gallery, Hero, Portfolio, Client Logos & Extra Containers (Founders page is Super Admin only)',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Could not copy automatically — please copy the credentials manually.');
    }
  };

  const handleCreateEditor = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const result = await callManageEditors<{ editor: ContentEditorAccount }>({
        action: 'create',
        email: cleanEmail,
        password,
        fullName: cleanName,
      });

      setEditors((prev) => [
        result.editor,
        ...prev.filter((item) => item.user_id !== result.editor.user_id),
      ]);
      setSharedCreds({
        name: cleanName || cleanEmail,
        email: cleanEmail,
        password,
        action: 'created',
      });
      setNotice(`Content Editor login created for ${cleanEmail}. Share the credentials below.`);
      setFullName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create Content Editor login.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (editor: ContentEditorAccount) => {
    if (resetPasswordVal.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await callManageEditors({
        action: 'reset_password',
        userId: editor.user_id,
        password: resetPasswordVal,
      });
      setSharedCreds({
        name: editor.full_name || editor.email,
        email: editor.email,
        password: resetPasswordVal,
        action: 'updated',
      });
      setNotice(`Password updated for ${editor.email}.`);
      setResetTargetId(null);
      setResetPasswordVal('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (editor: ContentEditorAccount) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const nextActive = !editor.active;
      await callManageEditors({
        action: 'toggle_active',
        userId: editor.user_id,
        active: nextActive,
      });
      setEditors((prev) =>
        prev.map((item) => (item.user_id === editor.user_id ? { ...item, active: nextActive } : item)),
      );
      setNotice(
        nextActive
          ? `Re-enabled Content Editor login for ${editor.email}.`
          : `Paused Content Editor access for ${editor.email}. Their access is revoked immediately.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update editor status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEditor = async (editor: ContentEditorAccount) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await callManageEditors({
        action: 'delete',
        userId: editor.user_id,
      });
      setEditors((prev) => prev.filter((item) => item.user_id !== editor.user_id));
      setConfirmDeleteId(null);
      setNotice(`Permanently deleted Content Editor login ${editor.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete editor login.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Permission Scope Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-emerald-400/25 bg-emerald-500/[0.06] p-5">
          <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> Content Editor Can Manage
          </p>
          <ul className="mt-3 space-y-1.5 text-xs leading-5 text-white/75">
            <li>• Gallery photos, categories &amp; focal framing</li>
            <li>• Home Hero Slider images &amp; order</li>
            <li>• Portfolio &amp; Services images, titles &amp; descriptions</li>
            <li>• Client Logos &amp; Home/Portfolio/Gallery Extra Containers</li>
          </ul>
        </div>
        <div className="border border-brand/30 bg-brand/[0.06] p-5">
          <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
            <Lock className="h-4 w-4" /> Locked to Super Admin Only (DB + Storage Enforced)
          </p>
          <ul className="mt-3 space-y-1.5 text-xs leading-5 text-white/75">
            <li>• Founders page (portraits, roles, skills, order &amp; `founders/` uploads)</li>
            <li>• Creating, pausing, resetting, or deleting Content Editor logins</li>
            <li>• Customer Enquiries inbox &amp; Business Notification Settings</li>
            <li>• Reset All Site Content to Defaults</li>
          </ul>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-3 border border-brand/40 bg-brand/10 px-4 py-3 text-xs text-white">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Shareable Credentials Banner */}
      {sharedCreds && (
        <div className="border border-emerald-400/40 bg-emerald-500/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Credentials {sharedCreds.action} · Ready to Share
              </p>
              <div className="mt-3 space-y-1 font-mono text-xs text-white">
                <p>
                  <span className="text-white/50">Login URL:</span> {window.location.origin}/login
                </p>
                <p>
                  <span className="text-white/50">Email ID:</span> {sharedCreds.email}
                </p>
                <p>
                  <span className="text-white/50">Password:</span>{' '}
                  <span className="text-brand">{sharedCreds.password}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyCredentials()}
                className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-black hover:bg-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Login Details'}
              </button>
              <button
                type="button"
                onClick={() => setSharedCreds(null)}
                aria-label="Dismiss credentials"
                className="cursor-pointer border border-white/15 p-2 text-white/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Content Editor Login Form */}
      <form onSubmit={handleCreateEditor} className="border border-white/10 bg-white/[0.03] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
          <UserPlus className="h-4 w-4 text-brand" /> Create Content Editor Login
        </h3>
        <p className="mt-1.5 text-xs text-white/50">
          Create a dedicated login ID and password for a team member. They can sign in under the{' '}
          <strong className="text-white/80">Content Editor</strong> tab at <code className="text-brand">/login</code>.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-12">
          <label className={`${labelCls} md:col-span-3`}>
            Editor Name
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Media Editor"
              className={inputCls}
            />
          </label>
          <label className={`${labelCls} md:col-span-4`}>
            Editor Login Email *
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@fourzamedia.com"
              className={inputCls}
            />
          </label>
          <div className="grid gap-1.5 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">
                Password (min 8 chars) *
              </span>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword(12));
                  setShowPassword(true);
                }}
                className="cursor-pointer font-mono text-[9px] uppercase tracking-[0.14em] text-brand hover:text-white"
              >
                Generate Strong
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                required
                minLength={8}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate password"
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="cursor-pointer border border-white/15 px-3 text-white/60 hover:border-brand hover:text-brand"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={busy || !email.trim() || password.length < 8}
            className="inline-flex cursor-pointer items-center gap-2 bg-brand px-6 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UserPlus className="h-4 w-4" /> {busy ? 'Creating...' : 'Create Editor Login'}
          </button>
        </div>
      </form>

      {/* Existing Content Editors List */}
      <div className="border border-white/10 bg-white/[0.025] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
            <Users className="h-4 w-4 text-brand" /> Created Editor Logins ({editors.length})
          </h3>
          <button
            type="button"
            disabled={loading || busy}
            onClick={() => void loadEditors()}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-3 py-2 text-[9px] uppercase tracking-[0.16em] text-white/70 hover:border-brand hover:text-brand disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            Loading editor accounts...
          </p>
        ) : editors.length === 0 ? (
          <p className="py-10 text-center text-xs text-white/50">
            No Content Editor logins created yet. Use the form above to create one whenever you want to give someone
            site image &amp; content access.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {editors.map((editor) => {
              const isResetOpen = resetTargetId === editor.user_id;
              const isDeleteConfirm = confirmDeleteId === editor.user_id;

              return (
                <div key={editor.user_id} className="border border-white/10 bg-black/55 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-white">
                          {editor.full_name || 'Content Editor'}
                        </span>
                        <span
                          className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] ${
                            editor.active
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {editor.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-brand">{editor.email}</p>
                      <p className="mt-1 text-[11px] text-white/40">
                        Created {new Date(editor.created_at).toLocaleDateString('en-IN')}
                        {editor.last_sign_in_at
                          ? ` · Last login ${new Date(editor.last_sign_in_at).toLocaleString('en-IN')}`
                          : ' · Never signed in yet'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (isResetOpen) {
                            setResetTargetId(null);
                            setResetPasswordVal('');
                          } else {
                            setResetTargetId(editor.user_id);
                            setResetPasswordVal(generateStrongPassword(12));
                          }
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-white/75 hover:border-brand hover:text-brand disabled:opacity-40"
                      >
                        <KeyRound className="h-3.5 w-3.5" /> Reset Password
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleToggleActive(editor)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[9px] uppercase tracking-[0.14em] disabled:opacity-40 ${
                          editor.active
                            ? 'border-amber-400/35 text-amber-200 hover:bg-amber-500/15'
                            : 'border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/15'
                        }`}
                      >
                        {editor.active ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5" /> Pause Access
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" /> Re-enable
                          </>
                        )}
                      </button>

                      {!isDeleteConfirm ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(editor.user_id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 border border-red-400/25 px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-red-300 hover:bg-red-500/15 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2 border border-red-400/40 bg-red-500/10 px-2.5 py-1.5">
                          <span className="text-[10px] text-red-200">Delete login?</span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteEditor(editor)}
                            className="cursor-pointer bg-red-500 px-2 py-1 text-[9px] font-bold uppercase text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer text-[9px] uppercase text-white/60 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isResetOpen && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      <input
                        type="text"
                        value={resetPasswordVal}
                        onChange={(e) => setResetPasswordVal(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        className={`${inputCls} max-w-xs`}
                      />
                      <button
                        type="button"
                        onClick={() => setResetPasswordVal(generateStrongPassword(12))}
                        className="cursor-pointer border border-white/15 px-3 py-2.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white/70 hover:border-brand hover:text-brand"
                      >
                        Regenerate
                      </button>
                      <button
                        type="button"
                        disabled={busy || resetPasswordVal.length < 8}
                        onClick={() => void handleResetPassword(editor)}
                        className="cursor-pointer bg-brand px-4 py-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-black hover:bg-white disabled:opacity-40"
                      >
                        Save New Password
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
