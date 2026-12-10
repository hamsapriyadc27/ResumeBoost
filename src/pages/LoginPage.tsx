import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoginPanelIllustration } from '../components/Illustrations';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'signup' | 'forgot';

interface LoginPageProps {
  defaultTab?: 'login' | 'signup';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage({ defaultTab = 'login' }: LoginPageProps) {
  const { user, loading: authLoading, isConfigured, signIn, signUp, resetPassword } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const fromPath =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from: string }).from || '/dashboard')
      : '/dashboard';

  const [mode, setMode] = useState<AuthMode>(defaultTab);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(defaultTab);
    setFieldErrors({});
    setFormError(null);
    setInfoMessage(null);
  }, [defaultTab]);

  if (!authLoading && user) {
    return <Navigate to={fromPath} replace />;
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setInfoMessage(null);
  };

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (mode !== 'forgot') {
      if (!password) {
        errors.password = 'Please enter your password.';
      } else if (mode === 'signup' && password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setInfoMessage(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          setFormError(error);
          return;
        }
        navigate(fromPath, { replace: true });
      } else if (mode === 'signup') {
        const { error, needsEmailConfirmation } = await signUp(email, password, fullName);
        if (error) {
          setFormError(error);
          return;
        }
        if (needsEmailConfirmation) {
          setInfoMessage(
            `Account created! We sent a confirmation link to ${email.trim()}. Please verify your email before logging in.`,
          );
          setPassword('');
        } else {
          navigate(fromPath, { replace: true });
        }
      } else {
        const { error } = await resetPassword(email);
        if (error) {
          setFormError(error);
          return;
        }
        setInfoMessage(
          `If an account exists for ${email.trim()}, we sent a password reset link. Check your inbox.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl py-4 sm:py-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-elevated)] lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        {/* Left Gradient Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F172A] via-indigo-950 to-slate-900 p-8 text-white lg:col-span-5 sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-dot-grid opacity-25" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl"
          />

          <div className="relative space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              ResumeBoost Cloud
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Track your ATS score &amp; save tailored drafts
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Save analyses only when you choose to, compare score progress over time, and export
              updated resumes anytime.
            </p>
          </div>

          <div className="relative my-8">
            <LoginPanelIllustration />
          </div>

          <ul className="relative space-y-2.5 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
              Private by default — delete all saved data in one click
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              Analyzer &amp; Builder always stay open for guests
            </li>
          </ul>
        </div>

        {/* Right Form Card */}
        <div className="p-6 sm:p-10 lg:col-span-7 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'signup'
                  ? 'Create your account'
                  : 'Reset your password'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                {mode === 'forgot'
                  ? 'Enter your email and we will send you a recovery link.'
                  : 'Sign in with your email and password.'}
              </p>
            </div>

            {mode !== 'forgot' && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  disabled={submitting}
                  onClick={() => switchMode('login')}
                  className={`min-h-[38px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  disabled={submitting}
                  onClick={() => switchMode('signup')}
                  className={`min-h-[38px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Sign up
                </button>
              </div>
            )}

            {!isConfigured && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                Supabase environment variables are not set yet. Add{' '}
                <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
                <code className="font-mono font-semibold">.env</code> to enable login.
              </div>
            )}

            {formError && (
              <div className="mb-4">
                <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <p className="leading-relaxed">{infoMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-fullname" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Full name <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <UserIcon
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      disabled={submitting}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.email)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    className={`w-full rounded-xl border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 ${
                      fieldErrors.email
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-200 dark:border-red-600'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      disabled={submitting}
                      aria-invalid={Boolean(fieldErrors.password)}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                      className={`w-full rounded-xl border bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 ${
                        fieldErrors.password
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200 dark:border-red-600'
                          : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>
                  {mode === 'login'
                    ? submitting
                      ? 'Signing in...'
                      : 'Log in'
                    : mode === 'signup'
                    ? submitting
                      ? 'Creating account...'
                      : 'Create account'
                    : submitting
                    ? 'Sending reset link...'
                    : 'Send reset link'}
                </span>
              </button>

              {mode === 'forgot' ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => switchMode('login')}
                  className="w-full py-1 text-center text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  Back to log in
                </button>
              ) : (
                <p className="pt-1 text-center text-xs text-slate-600 dark:text-slate-400">
                  {mode === 'login' ? (
                    <>
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Sign up
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => switchMode('login')}
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Log in
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>

            <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Just want to test a resume?{' '}
              <Link to="/" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                Continue without an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
