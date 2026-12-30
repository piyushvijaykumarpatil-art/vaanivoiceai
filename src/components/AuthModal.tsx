import React, { useState } from 'react';
import { Loader2, Lock, LogOut, Mail, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthModal: React.FC = () => {
  const {
    user,
    isConfigured,
    isAuthModalOpen,
    closeAuthModal,
    signIn,
    signUp,
    verifySignupOtp,
    resendSignupOtp,
    sendPasswordResetOtp,
    verifyRecoveryOtpAndUpdatePassword,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'otp' | 'forgot' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Please enter your registered email address.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await sendPasswordResetOtp(email);
        if (res.error) {
          setError(res.error);
        } else {
          setMode('reset');
          setOtp('');
          setNewPassword('');
          setInfo(res.message || 'Check your email for the password reset OTP.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset') {
      if (otp.trim().length < 6) {
        setError('Please enter the verification OTP code from your email.');
        return;
      }
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await verifyRecoveryOtpAndUpdatePassword(email, otp, newPassword);
        if (res.error) {
          setError(res.error);
        } else {
          setInfo(res.message || 'Password updated!');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'otp') {
      if (otp.trim().length < 6) {
        setError('Please enter the verification OTP code from your email.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await verifySignupOtp(email, otp);
        if (res.error) setError(res.error);
        if (res.message) setInfo(res.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email and a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = mode === 'signin' ? await signIn(email, password) : await signUp(email, password);
      if (res.error) {
        setError(res.error);
        if (mode === 'signup' && 'alreadyExists' in res && res.alreadyExists) {
          setMode('signin');
        }
      } else if (mode === 'signup' && 'needsOtp' in res && res.needsOtp) {
        setMode('otp');
        setOtp('');
        setInfo(res.message || 'Check your email for the verification OTP code.');
      } else if (res.message) {
        setInfo(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-indigo-400/25 bg-[#080816] p-6 shadow-[0_0_60px_rgba(79,70,229,0.28)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-indigo-300" />
            <h2 className="text-base font-semibold tracking-tight">
              {user
                ? 'Your Private Workspace'
                : mode === 'otp'
                ? 'Verify Email OTP'
                : mode === 'forgot'
                ? 'Reset Password'
                : mode === 'reset'
                ? 'Enter OTP & New Password'
                : mode === 'signin'
                ? 'Sign In to Vaani AI'
                : 'Create Study Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-white/50 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-indigo-300" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{user.email}</div>
                <div className="text-[11px] text-white/50">
                  Private study files, notes & chat history isolated to your account
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await signOut();
                closeAuthModal();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 py-2.5 text-sm font-medium cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-white/60 leading-relaxed">
              Every student gets their own private, separate memory for uploaded PDFs, `.txt` notes, images, and chat history secured by Supabase Row Level Security.
            </p>

            {!isConfigured && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in Vercel Environment Variables to enable cloud login.
              </div>
            )}

            <div className="space-y-3">
              {mode === 'otp' ? (
                <div className="space-y-2">
                  <div className="text-xs text-white/70">
                    Enter the verification OTP sent to <span className="text-indigo-300 font-medium">{email}</span>:
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400">
                    <Lock className="w-4 h-4 text-indigo-300 shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter OTP"
                      className="flex-1 bg-transparent text-center text-lg font-semibold tracking-[0.35em] text-white placeholder:text-white/25 focus:outline-none"
                    />
                  </div>
                </div>
              ) : mode === 'forgot' ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400/60">
                  <Mail className="w-4 h-4 text-white/40 shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
                  />
                </div>
              ) : mode === 'reset' ? (
                <>
                  <div className="text-xs text-white/70">
                    Enter the reset OTP sent to <span className="text-indigo-300 font-medium">{email}</span> and choose a new password:
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400">
                    <Lock className="w-4 h-4 text-indigo-300 shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter OTP"
                      className="flex-1 bg-transparent text-center text-lg font-semibold tracking-[0.35em] text-white placeholder:text-white/25 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400/60">
                    <Lock className="w-4 h-4 text-white/40 shrink-0" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 characters)"
                      className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400/60">
                    <Mail className="w-4 h-4 text-white/40 shrink-0" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Student email address"
                      className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-indigo-400/60">
                    <Lock className="w-4 h-4 text-white/40 shrink-0" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 characters)"
                      className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
                    />
                  </div>

                  {mode === 'signin' && (
                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setInfo(null);
                        }}
                        className="text-xs text-indigo-300 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}
            {info && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="vaani-btn-primary w-full rounded-full py-2.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'otp'
                ? 'Verify OTP & Sign In'
                : mode === 'forgot'
                ? 'Send Reset OTP'
                : mode === 'reset'
                ? 'Verify OTP & Update Password'
                : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>

            <div className="text-center text-xs text-white/55 pt-1">
              {mode === 'forgot' || mode === 'reset' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-indigo-300 hover:underline font-medium cursor-pointer"
                >
                  Back to Sign In
                </button>
              ) : mode === 'otp' ? (
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={async () => {
                      setError(null);
                      setInfo(null);
                      const res = await resendSignupOtp(email);
                      if (res.error) setError(res.error);
                      if (res.message) setInfo(res.message);
                    }}
                    className="text-indigo-300 hover:underline font-medium cursor-pointer"
                  >
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-white/55 hover:text-white cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : mode === 'signin' ? (
                <>
                  New student?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-indigo-300 hover:underline font-medium cursor-pointer"
                  >
                    Create a free account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-indigo-300 hover:underline font-medium cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
