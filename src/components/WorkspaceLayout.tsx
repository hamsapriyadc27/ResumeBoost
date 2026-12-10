import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  FileSearch,
  Home,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResume } from '../context/ResumeContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from './ui/Button';

interface PageMeta {
  breadcrumb: string;
  title: string;
  subtitle?: string;
}

const ROUTE_META: Record<string, PageMeta> = {
  '/review': {
    breadcrumb: 'Analyze Resume',
    title: 'Upload & Verify Resume',
    subtitle: 'Drop a PDF/DOCX, paste text, or edit parsed sections before scoring.',
  },
  '/results': {
    breadcrumb: 'Results',
    title: 'ATS Score & Top Fixes',
    subtitle: 'Deterministic scoring, keyword match, and prioritized line rewrites.',
  },
  '/builder': {
    breadcrumb: 'Resume Builder',
    title: 'Build from Developer Profiles',
    subtitle: 'Generate an A4-ready resume from GitHub, LeetCode, and LinkedIn.',
  },
  '/coordinator': {
    breadcrumb: 'Coordinator',
    title: 'Placement Analytics',
    subtitle: 'Aggregate cohort trends and common resume gaps.',
  },
  '/dashboard': {
    breadcrumb: 'Dashboard',
    title: 'Saved Analyses & Resumes',
    subtitle: 'Your explicitly saved reports, score trend, and privacy controls.',
  },
};

function getInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'G';
}

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { resetAll } = useResume();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const meta = ROUTE_META[location.pathname] ?? {
    breadcrumb: 'Workspace',
    title: 'ResumeBoost',
  };

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/review', label: 'Analyze Resume', icon: FileSearch },
    { to: '/results', label: 'Results', icon: BarChart3 },
    { to: '/builder', label: 'Resume Builder', icon: Sparkles },
    { to: '/coordinator', label: 'Coordinator', icon: Shield },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, protected: true },
  ];

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    'Guest User';
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;
  const initials = getInitials(
    (user?.user_metadata?.full_name as string | undefined) ||
      (user?.user_metadata?.name as string | undefined),
    user?.email,
  );

  const handleSignOut = async () => {
    await signOut();
    if (location.pathname === '/dashboard') {
      navigate('/', { replace: true });
    }
  };

  const handleNewAnalysis = () => {
    resetAll();
    navigate('/review');
  };

  const renderPrimaryHeaderAction = () => {
    if (location.pathname === '/review') {
      return (
        <Button variant="secondary" size="md" onClick={() => navigate('/builder')}>
          Open Builder
        </Button>
      );
    }
    return (
      <Button
        variant="primary"
        size="md"
        icon={<Plus className="h-4 w-4" aria-hidden="true" />}
        onClick={handleNewAnalysis}
      >
        New Analysis
      </Button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-100">
      {/* Logo */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-teal-500 text-sm font-bold text-white shadow-xs">
            RB
          </span>
          <div>
            <span className="block font-display text-base font-bold tracking-tight text-white">
              ResumeBoost
            </span>
            <span className="block text-[11px] font-medium text-slate-400">ATS Workbench</span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Workspace navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
              {item.protected && !user && (
                <Lock className="h-3.5 w-3.5 text-slate-500" aria-label="Login required" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Area */}
      <div className="space-y-3 border-t border-slate-800/80 p-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to landing page
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/70 p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{displayName}</p>
                {user.email && (
                  <p className="truncate text-[11px] text-slate-400">{user.email}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Log out"
              title="Log out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <LogIn className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
            Log in / Sign up
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[280px] lg:block border-r border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[280px] max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-[280px]">
        {/* Mobile Compact Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link to="/" className="font-display text-base font-bold text-slate-900 dark:text-white">
              ResumeBoost
            </Link>
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={handleNewAnalysis}
          >
            New Analysis
          </Button>
        </header>

        {/* Workspace Page Header */}
        <div className="border-b border-slate-200/80 bg-white px-4 py-5 sm:px-8 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="mx-auto flex max-w-[1040px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Workspace <span aria-hidden="true" className="mx-1">/</span>{' '}
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {meta.breadcrumb}
                </span>
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {meta.title}
              </h1>
              {meta.subtitle && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{meta.subtitle}</p>
              )}
            </div>
            <div className="hidden lg:flex items-center gap-2.5 shrink-0">
              {renderPrimaryHeaderAction()}
            </div>
          </div>
        </div>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-[1040px] flex-col gap-1 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 dark:text-slate-400">
            <span>ResumeBoost · Deterministic scoring, GitHub & LinkedIn builder, privacy-first AI</span>
            <span>
              Resume data is stored only if a logged-in user chooses to save it, and can be deleted
              at any time. Guests are not affected.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
