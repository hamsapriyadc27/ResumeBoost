import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResume } from '../context/ResumeContext';
import { useTheme } from '../context/ThemeContext';

function getInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return 'U';
}

export function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { sections, runAnalysis, loading, resetAll } = useResume();
  const { user, loading: authLoading, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const hasContent =
    Boolean(sections.contact.name.trim()) ||
    Boolean(sections.summary.trim()) ||
    sections.education.length > 0 ||
    sections.skills.length > 0 ||
    sections.experience.length > 0 ||
    sections.projects.length > 0;

  const navItems = [
    { to: '/', label: 'Upload' },
    { to: '/review', label: 'Sections' },
    { to: '/results', label: 'Results' },
    { to: '/builder', label: 'Resume Builder' },
    { to: '/coordinator', label: 'Coordinator' },
  ];

  const handlePrimaryAction = async () => {
    if (location.pathname === '/review' && hasContent) {
      const ok = await runAnalysis();
      if (ok) navigate('/results');
      return;
    }
    if (location.pathname === '/results') {
      resetAll();
      navigate('/');
      return;
    }
    if (location.pathname !== '/builder') {
      navigate('/builder');
      return;
    }
    navigate('/');
  };

  const primaryLabel =
    location.pathname === '/review' && hasContent
      ? loading
        ? 'Analyzing...'
        : 'Analyze'
      : location.pathname === '/results'
      ? 'New Resume'
      : location.pathname === '/builder'
      ? 'Score Resume'
      : 'Build Resume';

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    if (location.pathname === '/dashboard') {
      navigate('/', { replace: true });
    }
  };

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    'Account';
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;
  const initials = getInitials(
    (user?.user_metadata?.full_name as string | undefined) ||
      (user?.user_metadata?.name as string | undefined),
    user?.email,
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-teal-500 text-xs font-bold text-white">
            RB
          </span>
          ResumeBoost
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3 overflow-x-auto sm:gap-6"
        >
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-xs ${
                  active
                    ? 'border-[#1D4ED8] text-[#0B132B]'
                    : 'border-transparent text-slate-600 hover:text-[#0B132B] hover:border-slate-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handlePrimaryAction}
            className="hidden sm:inline-flex min-h-[40px] items-center px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {primaryLabel}
          </button>

          {authLoading ? (
            <div
              aria-hidden="true"
              className="h-9 w-24 animate-pulse rounded-lg bg-slate-100"
            />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B132B] hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-6 w-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D4ED8] text-[11px] font-bold text-white">
                    {initials}
                  </span>
                )}
                <span className="hidden md:inline max-w-[120px] truncate">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg z-40"
                >
                  <div className="border-b border-slate-100 px-3.5 py-2">
                    <p className="truncate text-xs font-semibold text-[#0B132B]">{displayName}</p>
                    {user.email && (
                      <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                    )}
                  </div>
                  <Link
                    to="/dashboard"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B132B]"
                  >
                    <LayoutDashboard className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-red-600" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B132B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Log in / Sign up
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
