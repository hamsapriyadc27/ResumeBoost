import { useEffect, useState, type FormEvent } from 'react';
import { BarChart3, Lock, RefreshCw, Shield } from 'lucide-react';
import {
  claimCoordinatorPasscode,
  fetchCoordinatorStats,
  fetchCoordinatorStatus,
} from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import type { CoordinatorStats } from '../types/resume';

const ISSUE_HUMAN_LABELS: Record<string, string> = {
  weak_verb: 'Weak action verb',
  no_metric: 'Missing quantified metric',
  first_person: 'First-person pronouns',
  too_long: 'Bullet over 30 words',
  filler: 'Vague filler phrasing',
  missing_section: 'Missing required section',
  missing_contact: 'Incomplete contact info',
};

export function CoordinatorPage() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');
  const [activePasscode, setActivePasscode] = useState<string | null>(null);
  const [stats, setStats] = useState<CoordinatorStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    try {
      const res = await fetchCoordinatorStatus();
      setConfigured(res.configured);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check coordinator status.');
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatsWithPasscode = async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCoordinatorStats(code);
      setStats(data);
      setActivePasscode(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load coordinator analytics.');
      setActivePasscode(null);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (passcodeInput.trim().length < 4) {
      setError('Choose a passcode of at least 4 characters.');
      return;
    }
    if (passcodeInput !== claimConfirm) {
      setError('Passcodes do not match.');
      return;
    }
    setLoading(true);
    try {
      await claimCoordinatorPasscode(passcodeInput.trim());
      setConfigured(true);
      await loadStatsWithPasscode(passcodeInput.trim());
      setPasscodeInput('');
      setClaimConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to configure passcode.');
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) return;
    await loadStatsWithPasscode(passcodeInput.trim());
  };

  const maxIssueCount = Math.max(
    1,
    ...(stats?.top_issues.map((item) => item.count) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">Placement Coordinator View</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Cohort readiness summary
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Anonymous batch totals only. No student names, emails, or resume text are ever stored.
          </p>
        </div>

        {stats && activePasscode && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => loadStatsWithPasscode(activePasscode)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePasscode(null);
                setStats(null);
                setPasscodeInput('');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Lock
            </button>
          </div>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {configured === null ? (
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6">
          <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
        </div>
      ) : !stats && configured === false ? (
        <form
          onSubmit={handleClaimSubmit}
          className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 text-slate-900">
            <Shield className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Set initial coordinator passcode</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            No <code className="font-mono">COORDINATOR_PASSCODE</code> environment variable is set
            yet. Create a passcode below to protect the cohort analytics view.
          </p>

          <div>
            <label htmlFor="claim-passcode" className="block text-xs font-semibold text-slate-700 mb-1">
              New Passcode
            </label>
            <input
              id="claim-passcode"
              type="password"
              required
              minLength={4}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="At least 4 characters"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="claim-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Passcode
            </label>
            <input
              id="claim-confirm"
              type="password"
              required
              minLength={4}
              value={claimConfirm}
              onChange={(e) => setClaimConfirm(e.target.value)}
              placeholder="Re-enter passcode"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] w-full rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Saving...' : 'Save Passcode & Open Dashboard'}
          </button>
        </form>
      ) : !stats ? (
        <form
          onSubmit={handleLoginSubmit}
          className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Coordinator sign in</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Enter your coordinator passcode to view aggregate student readiness scores and top
            issues.
          </p>

          <div>
            <label htmlFor="coordinator-passcode" className="block text-xs font-semibold text-slate-700 mb-1">
              Passcode
            </label>
            <input
              id="coordinator-passcode"
              type="password"
              required
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter coordinator passcode"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] w-full rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Verifying...' : 'Unlock Summary'}
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Strip */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Resumes Analyzed</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {stats.count}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Batch Average Score</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {stats.count > 0 ? `${stats.average_score} / 100` : '—'}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Most Frequent Issue</div>
              <div className="mt-2 text-lg font-semibold text-slate-900 truncate">
                {stats.top_issues[0]
                  ? ISSUE_HUMAN_LABELS[stats.top_issues[0].code] ?? stats.top_issues[0].code
                  : 'No data yet'}
              </div>
            </div>
          </section>

          {/* Bar Chart of Top Issues */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Common issues across submissions
                </h2>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {stats.top_issues.length} issue types
              </span>
            </div>

            {stats.top_issues.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No resume analyses have been recorded yet. Run an analysis on the Upload page to
                populate cohort trends.
              </p>
            ) : (
              <div className="space-y-3.5">
                {stats.top_issues.map((item) => {
                  const pct = Math.round((item.count / maxIssueCount) * 100);
                  const shareOfBatch =
                    stats.count > 0 ? Math.round((item.count / stats.count) * 100) : 0;
                  return (
                    <div key={item.code} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-900">
                          {ISSUE_HUMAN_LABELS[item.code] ?? item.code}
                        </span>
                        <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                          {item.count} ({shareOfBatch}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
