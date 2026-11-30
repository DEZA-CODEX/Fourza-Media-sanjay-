import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isSupabaseAuthConfigured, supabase } from './supabaseClient';

export const PRIMARY_ADMIN_EMAIL = 'sanjayraga1610vino@gmail.com';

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
  const [isAdmin, setIsAdmin] = useState(false);

  const loadClaimsAndRole = useCallback(async () => {
    if (!supabase) {
      setClaims(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    try {
      // Verify the access token cryptographically via getClaims() rather than trusting raw getSession().
      const { data, error } = await supabase.auth.getClaims();
      const verified = !error && data?.claims?.sub ? (data.claims as VerifiedClaims) : null;

      if (!verified) {
        setClaims(null);
        setIsAdmin(false);
        return;
      }

      setClaims(verified);

      const verifiedEmail = typeof verified.email === 'string' ? verified.email.trim().toLowerCase() : '';
      if (verifiedEmail !== PRIMARY_ADMIN_EMAIL) {
        setIsAdmin(false);
        return;
      }

      // Verify admin authorization via RLS-protected public.fourza_admin_users (never user_metadata).
      const { data: adminRow, error: adminError } = await supabase
        .from('fourza_admin_users')
        .select('user_id')
        .eq('user_id', verified.sub)
        .maybeSingle();

      setIsAdmin(!adminError && Boolean(adminRow?.user_id));
    } catch {
      setClaims(null);
      setIsAdmin(false);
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
      if (normalizedEmail !== PRIMARY_ADMIN_EMAIL) {
        return { error: 'Access is restricted to the authorized Fourza Media admin email only.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) return { error: error.message };
      await loadClaimsAndRole();
      return { error: null };
    },
    [loadClaimsAndRole],
  );

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase Auth is not configured.' };
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== PRIMARY_ADMIN_EMAIL) {
      return { error: 'Password reset emails can only be sent to the authorized admin email.' };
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
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        configured: isSupabaseAuthConfigured,
        loading,
        claims,
        userId: claims?.sub ?? null,
        userEmail: typeof claims?.email === 'string' ? claims.email : null,
        isAdmin,
        signIn,
        resetPassword,
        signOut,
        refreshAuth: loadClaimsAndRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}
