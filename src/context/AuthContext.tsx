import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseAuthConfigured } from '../services/supabaseClient';

interface AuthResult {
  error: string | null;
  message?: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (
    email: string,
    password: string
  ) => Promise<AuthResult & { needsOtp?: boolean; alreadyExists?: boolean }>;
  verifySignupOtp: (email: string, token: string) => Promise<AuthResult>;
  resendSignupOtp: (email: string) => Promise<AuthResult>;
  sendPasswordResetOtp: (email: string) => Promise<AuthResult>;
  verifyRecoveryOtpAndUpdatePassword: (
    email: string,
    token: string,
    newPassword: string
  ) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

function formatAuthError(raw?: string | null): string {
  const clean = (raw || '').trim();
  if (!clean || clean === '{}') {
    return 'Unable to send OTP email to this address right now. Please try again in a moment.';
  }
  return clean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const isConfigured = isSupabaseAuthConfigured();

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      setLoading(false);
      return;
    }

    let mounted = true;
    sb.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const candidate = data.session?.user ?? null;
        if (candidate && !candidate.email_confirmed_at) {
          void sb.auth.signOut().catch(() => {});
          setSession(null);
          setUser(null);
        } else {
          setSession(data.session ?? null);
          setUser(candidate);
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = sb.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      const candidate = nextSession?.user ?? null;
      if (candidate && !candidate.email_confirmed_at) {
        setSession(null);
        setUser(null);
        setLoading(false);
        return;
      }
      setSession(nextSession ?? null);
      setUser(candidate);
      setLoading(false);
      if (candidate) {
        setIsAuthModalOpen(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const sb = getSupabaseClient();
    if (!sb) {
      return { error: 'Supabase auth is not configured on this deployment (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).' };
    }
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        return {
          error: 'Account not found or wrong password. Please create your account first, or tap Forgot password?',
        };
      }
      return { error: error.message };
    }
    if (data.user && !data.user.email_confirmed_at) {
      await sb.auth.signOut().catch(() => {});
      return { error: 'Your email is not verified yet. Please open your Gmail inbox and click the confirmation link first.' };
    }
    return { error: null };
  }, []);

  const signUp = useCallback(
    async (
      email: string,
      password: string
    ): Promise<AuthResult & { needsOtp?: boolean; alreadyExists?: boolean }> => {
      const sb = getSupabaseClient();
      if (!sb) {
        return { error: 'Supabase auth is not configured on this deployment (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).' };
      }
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
      if (error) return { error: formatAuthError(error.message) };

      // Supabase returns an empty identities array when the email is already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error: 'This account already exists. Please switch to Sign In or use Forgot Password.',
          alreadyExists: true,
        };
      }

      if (!data.session || !data.user?.email_confirmed_at) {
        if (data.session) {
          await sb.auth.signOut().catch(() => {});
        }
        return {
          error: null,
          needsOtp: true,
          message: 'We sent a verification OTP code to your Gmail inbox. Enter the code below to activate your account.',
        };
      }
      return { error: null, needsOtp: false, message: 'Account created and signed in!' };
    },
    []
  );

  const verifySignupOtp = useCallback(async (email: string, token: string): Promise<AuthResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { error: 'Supabase auth is not configured.' };
    const { error } = await sb.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'signup',
    });
    if (error) return { error: error.message };
    return { error: null, message: 'Email verified! Signing you in...' };
  }, []);

  const resendSignupOtp = useCallback(async (email: string): Promise<AuthResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { error: 'Supabase auth is not configured.' };
    const { error } = await sb.auth.resend({
      type: 'signup',
      email: email.trim(),
    });
    if (error) return { error: error.message };
    return { error: null, message: 'A fresh OTP code has been sent to your email inbox!' };
  }, []);

  const sendPasswordResetOtp = useCallback(async (email: string): Promise<AuthResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { error: 'Supabase auth is not configured.' };
    const { error } = await sb.auth.resetPasswordForEmail(email.trim());
    if (error) return { error: error.message };
    return {
      error: null,
      message: 'We sent a password reset OTP to your Gmail inbox. Enter the code and your new password below.',
    };
  }, []);

  const verifyRecoveryOtpAndUpdatePassword = useCallback(
    async (email: string, token: string, newPassword: string): Promise<AuthResult> => {
      const sb = getSupabaseClient();
      if (!sb) return { error: 'Supabase auth is not configured.' };
      const { error: verifyError } = await sb.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: 'recovery',
      });
      if (verifyError) return { error: verifyError.message };
      const { error: updateError } = await sb.auth.updateUser({ password: newPassword });
      if (updateError) return { error: updateError.message };
      return { error: null, message: 'Password updated! You are now signed in.' };
    },
    []
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    const sb = getSupabaseClient();
    if (!sb) {
      return { error: 'Supabase auth is not configured.' };
    }
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    setSession(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signIn,
        signUp,
        verifySignupOtp,
        resendSignupOtp,
        sendPasswordResetOtp,
        verifyRecoveryOtpAndUpdatePassword,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
