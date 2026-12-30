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
  signUp: (email: string, password: string) => Promise<AuthResult & { needsOtp?: boolean }>;
  verifySignupOtp: (email: string, token: string) => Promise<AuthResult>;
  resendSignupOtp: (email: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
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
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = sb.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (nextSession?.user) {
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
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthResult & { needsOtp?: boolean }> => {
      const sb = getSupabaseClient();
      if (!sb) {
        return { error: 'Supabase auth is not configured on this deployment (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).' };
      }
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
      if (error) return { error: error.message };
      if (!data.session) {
        return {
          error: null,
          needsOtp: true,
          message: 'Check your email inbox! Click the "Confirm your email address" link we sent to activate your account, then Sign In.',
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
    return { error: null, message: 'Verification email resent! Please check your inbox (and Spam folder).' };
  }, []);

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
