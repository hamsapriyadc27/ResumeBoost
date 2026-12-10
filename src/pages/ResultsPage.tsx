import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Info,
  Sparkles,
} from 'lucide-react';
import { ErrorBanner } from '../components/ErrorBanner';
import { ExportBar } from '../components/ExportBar';
import { KeywordChips } from '../components/KeywordChips';
import { RecommendationsPanel } from '../components/RecommendationsPanel';
import { SaveAccountButton } from '../components/SaveAccountButton';
import { ScoreGauge } from '../components/ScoreGauge';
import { SuggestionCard } from '../components/SuggestionCard';
import { Badge, Card, EmptyState, Tabs, type BadgeVariant } from '../components/ui';
import { formatResumeAsPlainText, useResume } from '../context/ResumeContext';
import { saveAnalysisToCloud } from '../lib/cloudStorage';
import type { ScoreBreakdown } from '../types/resume';

type FilterTab = 'all' | 'pending' | 'accepted' | 'rejected';

const CATEGORY_META: {
  key: keyof ScoreBreakdown;
  label: string;
  max: number;
  hint: string;
}[] = [
  { key: 'keywords', label: 'Keyword match', max: 25, hint: 'Job description skills found' },
  { key: 'impact', label: 'Quantified impact', max: 20, hint: 'Bullets with measurable results' },
  { key: 'verbs', label: 'Action verbs', max: 20, hint: 'Bullets starting with strong verbs' },
  { key: 'sections', label: 'Sections', max: 15, hint: 'Required student sections present' },
  { key: 'clarity', label: 'Clarity', max: 10, hint: 'Concise, active, zero first-person' },
  { key: 'format', label: 'Length & format', max: 10, hint: 'Email, phone, dates, under 600 words' },
];

function CollapsibleSection({
  title,
  subtitle,
  badge,
  defaultOpen = true,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Card padding="none" className="overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-5 py-5 dark:border-slate-800">{children}</div>
      )}
    </Card>
  );
}

export function ResultsPage() {
  const {
    sections,
    targetRole,
    jobDescription,
    analysis,
    suggestions,
    recommendations,
    recommending,
    rescoring,
    error,
    clearError,
    unfilledPlaceholders,
    runAnalysis,
    runRescore,
    runRecommendations,
    addRecommendedSkill,
    addRecommendedProject,
    setSuggestionStatus,
    downloadDocx,
  } = useResume();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [saveError, setSaveError] = useState<string | null>(null);

  const structuralIssues = useMemo(
    () =>
      (analysis?.issues ?? []).filter(
        (i) => i.code === 'missing_section' || i.code === 'missing_contact',
      ),
    [analysis],
  );

  const topFixes = useMemo(() => {
    const fixes: { id: string; title: string; detail: string; severity: 'High' | 'Medium' | 'Low' }[] =
      [];

    structuralIssues.forEach((issue, idx) => {
      fixes.push({
        id: `struct-${idx}`,
        title: issue.code === 'missing_contact' ? 'Missing contact detail' : 'Missing resume section',
        detail: issue.message,
        severity: 'High',
      });
    });

    suggestions
      .filter((s) => (s.status ?? 'pending') === 'pending')
      .slice(0, 4)
      .forEach((s) => {
        const severity: 'High' | 'Medium' | 'Low' =
          s.issues.length >= 2 || s.issues.includes('no_metric')
            ? 'High'
            : s.issues.includes('weak_verb')
            ? 'Medium'
            : 'Low';
        fixes.push({
          id: s.id,
          title: `${s.entryTitle || s.section} · ${s.issues.map((c) => c.replace('_', ' ')).join(', ')}`,
          detail: s.reason || s.original,
          severity,
        });
      });

    return fixes.slice(0, 5);
  }, [structuralIssues, suggestions]);

  const counts = useMemo(() => {
    const pending = suggestions.filter((s) => (s.status ?? 'pending') === 'pending').length;
    const accepted = suggestions.filter(
      (s) => s.status === 'accepted' || s.status === 'edited',
    ).length;
    const rejected = suggestions.filter((s) => s.status === 'rejected').length;
    return { all: suggestions.length, pending, accepted, rejected };
  }, [suggestions]);

  const filteredSuggestions = useMemo(() => {
    if (filter === 'all') return suggestions;
    if (filter === 'pending') return suggestions.filter((s) => (s.status ?? 'pending') === 'pending');
    if (filter === 'accepted') {
      return suggestions.filter((s) => s.status === 'accepted' || s.status === 'edited');
    }
    return suggestions.filter((s) => s.status === 'rejected');
  }, [suggestions, filter]);

  if (!analysis) {
    return (
      <Card padding="lg" className="mx-auto max-w-xl">
        <EmptyState
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title="No resume analysis yet"
          description="Upload or paste your resume, or load one of the built-in samples, to view your 0–100 ATS score and prioritized rewrite fixes."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/review"
                className="inline-flex min-h-[40px] items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Upload &amp; Analyze
              </Link>
              <Link
                to="/"
                className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                Back to Home
              </Link>
            </div>
          }
        />
      </Card>
    );
  }

  const hasJobDescription = Boolean(jobDescription.trim()) && analysis.breakdown.keywords !== null;

  return (
    <div className="space-y-6">
      {/* Meta & Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Badge variant="primary">Target: {targetRole}</Badge>
          <Link
            to="/review"
            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Edit sections &rarr;
          </Link>
        </div>

        <SaveAccountButton
          onSave={async (userId) => {
            setSaveError(null);
            const candidateName = sections.contact.name.trim();
            const title = candidateName ? `${candidateName} · ${targetRole}` : `${targetRole} Analysis`;
            await saveAnalysisToCloud({
              userId,
              title,
              targetRole,
              score: analysis.score,
              payload: {
                sections,
                targetRole,
                jobDescription,
                analysis,
                suggestions,
              },
            });
          }}
          onError={setSaveError}
        />
      </div>

      <ErrorBanner message={saveError} onDismiss={() => setSaveError(null)} />
      <ErrorBanner message={error} onDismiss={clearError} onRetry={() => runAnalysis()} />

      {!analysis.ai_available && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <p>
            <span className="font-semibold">Rule-based fallback active:</span>{' '}
            {analysis.ai_note ??
              'The AI rewrite service is unavailable, so deterministic tips are shown alongside your score.'}
          </p>
        </div>
      )}

      {/* Prominent Score Ring & Category Score Cards */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 flex items-center justify-center">
          <ScoreGauge score={analysis.score} hasJobDescription={hasJobDescription} />
        </Card>

        <div className="lg:col-span-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORY_META.map((cat) => {
            const val = analysis.breakdown[cat.key];
            const skipped = val === null;
            const pct = skipped ? 0 : Math.min(100, Math.round((val / cat.max) * 100));
            const statusVariant: BadgeVariant = skipped
              ? 'neutral'
              : pct >= 75
              ? 'success'
              : pct >= 50
              ? 'warning'
              : 'danger';
            const statusLabel = skipped
              ? 'No JD'
              : pct >= 75
              ? 'Strong'
              : pct >= 50
              ? 'Fair'
              : 'Needs fix';

            return (
              <Card key={cat.key} padding="sm" className="flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{cat.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {cat.hint}
                    </p>
                  </div>
                  <Badge variant={statusVariant}>{statusLabel}</Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                      {skipped ? '—' : `${val} / ${cat.max}`}
                    </span>
                    {!skipped && (
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {pct}%
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    {!skipped && (
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pct >= 75
                            ? 'bg-emerald-500'
                            : pct >= 50
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Top Fixes Prioritized with Severity Badges */}
      {topFixes.length > 0 && (
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Top fixes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highest-impact improvements ranked by severity.
              </p>
            </div>
            <Badge variant="primary">{topFixes.length} prioritized</Badge>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {topFixes.map((fix) => (
              <li key={fix.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {fix.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {fix.detail}
                  </p>
                </div>
                <Badge
                  variant={
                    fix.severity === 'High'
                      ? 'danger'
                      : fix.severity === 'Medium'
                      ? 'warning'
                      : 'neutral'
                  }
                  className="self-start sm:self-center shrink-0"
                >
                  {fix.severity} priority
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Re-score & Export Bar */}
      <ExportBar
        unfilledPlaceholders={unfilledPlaceholders}
        rescoring={rescoring}
        onRescore={runRescore}
        onCopyText={() => formatResumeAsPlainText(sections)}
        onDownloadDocx={downloadDocx}
      />

      {/* Collapsible Detail Sections */}
      <div className="space-y-4">
        <CollapsibleSection
          title="Line-by-line rewrite suggestions"
          subtitle="Accept or edit rewrites, fill bracketed placeholders, then click Re-score."
          badge={<Badge variant="neutral">{suggestions.length}</Badge>}
          defaultOpen={true}
        >
          <div className="space-y-4">
            {suggestions.length > 0 && (
              <Tabs
                ariaLabel="Filter suggestions"
                value={filter}
                onChange={setFilter}
                items={[
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'pending', label: 'Pending', count: counts.pending },
                  { id: 'accepted', label: 'Accepted', count: counts.accepted },
                  { id: 'rejected', label: 'Rejected', count: counts.rejected },
                ]}
              />
            )}

            {suggestions.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold">All bullets passed rule checks</p>
                  <p className="mt-1 text-xs opacity-90">
                    Every bullet starts with a strong action verb, includes a measurable metric, and
                    avoids filler or first-person language.
                  </p>
                </div>
              </div>
            ) : filteredSuggestions.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                No suggestions match the selected filter.
              </p>
            ) : (
              <div className="space-y-4">
                {filteredSuggestions.map((item) => (
                  <SuggestionCard
                    key={item.id}
                    suggestion={item}
                    onStatusChange={setSuggestionStatus}
                  />
                ))}
              </div>
            )}
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Job description keyword match"
          subtitle={
            hasJobDescription
              ? `${analysis.keywords.matched.length} matched · ${analysis.keywords.missing.length} missing`
              : 'Optional — add a job description in Sections to enable keyword scoring'
          }
          badge={
            hasJobDescription ? (
              <Badge variant="teal">{analysis.keywords.matched.length} matched</Badge>
            ) : undefined
          }
          defaultOpen={hasJobDescription}
        >
          <KeywordChips keywords={analysis.keywords} hasJobDescription={Boolean(jobDescription.trim())} />
        </CollapsibleSection>

        {structuralIssues.length > 0 && (
          <CollapsibleSection
            title="Structural & contact checklist"
            subtitle="Missing required student resume sections or contact details."
            badge={<Badge variant="warning">{structuralIssues.length}</Badge>}
            defaultOpen={true}
          >
            <div className="space-y-3">
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {structuralIssues.map((issue, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/review"
                className="inline-block text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Fix missing sections or contact details in Sections Editor &rarr;
              </Link>
            </div>
          </CollapsibleSection>
        )}

        <CollapsibleSection
          title="Skills & project recommendations"
          subtitle="Targeted skill gaps and starter project ideas for your target role."
          badge={
            <Badge variant="primary">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Role advice
            </Badge>
          }
          defaultOpen={Boolean(recommendations)}
        >
          <RecommendationsPanel
            recommendations={recommendations}
            loading={recommending}
            existingSkills={sections.skills}
            existingProjectTitles={sections.projects.map((p) => p.title)}
            onGenerate={runRecommendations}
            onAddSkill={addRecommendedSkill}
            onAddProject={addRecommendedProject}
          />
        </CollapsibleSection>
      </div>

      {/* Bottom Next-Step Bar */}
      <Card padding="sm" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <Sparkles className="h-4 w-4 text-indigo-600 shrink-0 dark:text-indigo-400" aria-hidden="true" />
          <span>
            Want a fresh resume layout with your GitHub projects, LeetCode stats, and profile photo?
          </span>
        </div>
        <Link
          to="/builder"
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          Open Resume Builder
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Card>
    </div>
  );
}
