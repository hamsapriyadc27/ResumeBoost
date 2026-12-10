import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface AuthActionResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_CONFIGURED_MSG =
  'Authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file.';

export function formatAuthError(error: unknown): string {
  if (!error) return 'Something went wrong. Please try again.';

  const errObj = error as { message?: string; code?: string; status?: number };
  const raw = (errObj.message ?? String(error)).toLowerCase();
  const code = (errObj.code ?? '').toLowerCase();

  if (
    code === 'invalid_credentials' ||
    raw.includes('invalid login credentials') ||
    raw.includes('invalid email or password')
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    raw.includes('already registered') ||
    raw.includes('already exists')
  ) {
    return 'An account with this email already exists. Try logging in instead.';
  }

  if (code === 'email_not_confirmed' || raw.includes('email not confirmed')) {
    return 'Please confirm your email address using the verification link we sent you before signing in.';
  }

  if (code === 'weak_password' || raw.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }

  if (code === 'over_email_send_rate_limit' || errObj.status === 429 || raw.includes('rate limit')) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  if (raw.includes('same_password') || raw.includes('different from the old password')) {
    return 'Your new password must be different from your current password.';
  }

  return errObj.message || 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: NOT_CONFIGURED_MSG };

      const trimmedName = fullName?.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          ...(trimmedName ? { data: { full_name: trimmedName } } : {}),
        },
      });

      if (error) {
        return { error: formatAuthError(error) };
      }

      // Supabase returns an empty identities array when email confirmation is on and the email is already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { error: 'An account with this email already exists. Try logging in instead.' };
      }

      return {
        error: null,
        needsEmailConfirmation: Boolean(data.user && !data.session),
      };
    },
    [],
  );

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: NOT_CONFIGURED_MSG };

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: formatAuthError(error) };
    }

    return { error: null };
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) return { error: null };

    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: formatAuthError(error) };
    }

    return { error: null };
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: NOT_CONFIGURED_MSG };

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      return { error: formatAuthError(error) };
    }

    return { error: null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: NOT_CONFIGURED_MSG };

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: formatAuthError(error) };
    }

    return { error: null };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      isConfigured: Boolean(supabase),
      signUp,
      signIn,
      signOut,
      resetPassword,
      updatePassword,
    }),
    [user, session, loading, signUp, signIn, signOut, resetPassword, updatePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
