import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useResume } from '../context/ResumeContext';

export function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { sections, runAnalysis, loading, resetAll } = useResume();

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

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-[#0B132B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
        >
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

        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={handlePrimaryAction}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
