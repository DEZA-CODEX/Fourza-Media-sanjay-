import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isSupabaseAuthConfigured, supabase } from './supabaseClient';

export const PRIMARY_ADMIN_EMAIL = 'sanjayraga1610vino@gmail.com';

export type StaffRole = 'super_admin' | 'editor' | null;

export type VerifiedClaims = {
  sub: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
};

type AuthState = {
  configured: boolean;
  loading: boolean;
  claims: VerifiedClaims | null;
  userId: string | null;
  userEmail: string | null;
  role: StaffRole;
  isSuperAdmin: boolean;
  isEditor: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isSupabaseAuthConfigured);
  const [claims, setClaims] = useState<VerifiedClaims | null>(null);
  const [role, setRole] = useState<StaffRole>(null);

  const loadClaimsAndRole = useCallback(async (): Promise<StaffRole> => {
    if (!supabase) {
      setClaims(null);
      setRole(null);
      setLoading(false);
      return null;
    }

    try {
      // Verify the access token cryptographically via getClaims() rather than trusting raw getSession().
      const { data, error } = await supabase.auth.getClaims();
      const verified = !error && data?.claims?.sub ? (data.claims as VerifiedClaims) : null;

      if (!verified) {
        setClaims(null);
        setRole(null);
        return null;
      }

      setClaims(verified);

      const verifiedEmail = typeof verified.email === 'string' ? verified.email.trim().toLowerCase() : '';

      // 1. Check Super Admin table (strictly locked to PRIMARY_ADMIN_EMAIL)
      if (verifiedEmail === PRIMARY_ADMIN_EMAIL) {
        const { data: adminRow, error: adminError } = await supabase
          .from('fourza_admin_users')
          .select('user_id')
          .eq('user_id', verified.sub)
          .maybeSingle();

        if (!adminError && adminRow?.user_id) {
          setRole('super_admin');
          return 'super_admin';
        }
      }

      // 2. Check active Content Editor table (accounts created by Super Admin)
      const { data: editorRow, error: editorError } = await supabase
        .from('fourza_content_editors')
        .select('user_id, active')
        .eq('user_id', verified.sub)
        .eq('active', true)
        .maybeSingle();

      if (!editorError && editorRow?.user_id && editorRow.active === true) {
        setRole('editor');
        return 'editor';
      }

      setRole(null);
      return null;
    } catch {
      setClaims(null);
      setRole(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const sync = () => {
      if (mounted) void loadClaimsAndRole();
    };

    sync();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      sync();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadClaimsAndRole]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return { error: 'Supabase Auth is not configured.' };
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) {
        return { error: 'Enter your email address.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) return { error: error.message };

      const verifiedRole = await loadClaimsAndRole();
      if (!verifiedRole) {
        await supabase.auth.signOut();
        setClaims(null);
        setRole(null);
        return {
          error:
            'This account is not active for Fourza Media studio access. Ask the Super Admin to create or enable your Content Editor login.',
        };
      }
      return { error: null };
    },
    [loadClaimsAndRole],
  );

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase Auth is not configured.' };
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== PRIMARY_ADMIN_EMAIL) {
      return {
        error:
          'Self-service password reset is only for Super Admin. For Content Editor logins, ask the Super Admin to reset your password in the Admin panel.',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/login`,
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setClaims(null);
    setRole(null);
  }, []);

  const refreshAuth = useCallback(async () => {
    await loadClaimsAndRole();
  }, [loadClaimsAndRole]);

  const isSuperAdmin = role === 'super_admin';
  const isEditor = role === 'editor';
  const isAdmin = isSuperAdmin || isEditor;

  const value = useMemo<AuthState>(
    () => ({
      configured: isSupabaseAuthConfigured,
      loading,
      claims,
      userId: claims?.sub ?? null,
      userEmail: typeof claims?.email === 'string' ? claims.email : null,
      role,
      isSuperAdmin,
      isEditor,
      isAdmin,
      signIn,
      resetPassword,
      signOut,
      refreshAuth,
    }),
    [claims, isAdmin, isEditor, isSuperAdmin, loading, refreshAuth, resetPassword, role, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
