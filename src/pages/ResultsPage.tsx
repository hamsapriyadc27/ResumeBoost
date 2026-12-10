import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { CategoryBars } from '../components/CategoryBars';
import { ErrorBanner } from '../components/ErrorBanner';
import { ExportBar } from '../components/ExportBar';
import { KeywordChips } from '../components/KeywordChips';
import { RecommendationsPanel } from '../components/RecommendationsPanel';
import { ScoreGauge } from '../components/ScoreGauge';
import { SuggestionCard } from '../components/SuggestionCard';
import { formatResumeAsPlainText, useResume } from '../context/ResumeContext';

type FilterTab = 'all' | 'pending' | 'accepted' | 'rejected';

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

  const structuralIssues = useMemo(
    () =>
      (analysis?.issues ?? []).filter(
        (i) => i.code === 'missing_section' || i.code === 'missing_contact'
      ),
    [analysis]
  );

  const counts = useMemo(() => {
    const pending = suggestions.filter((s) => (s.status ?? 'pending') === 'pending').length;
    const accepted = suggestions.filter(
      (s) => s.status === 'accepted' || s.status === 'edited'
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
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-slate-900">
          No resume analysis yet
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Upload or paste your resume, or load one of the built-in samples, to view your 0–100
          score and line-by-line rewrite suggestions.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Go to Upload
          </Link>
          <Link
            to="/review"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            Edit Sections
          </Link>
        </div>
      </div>
    );
  }

  const hasJobDescription = Boolean(jobDescription.trim()) && analysis.breakdown.keywords !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8] uppercase tracking-wide">
            Step 3 of 3 · ResumeBoost Report
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#0B132B] sm:text-3xl">
            Impact score & line-by-line fixes
          </h1>
        </div>
        <div className="text-xs text-slate-500">
          Target role: <span className="font-semibold text-slate-800">{targetRole}</span>
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <Link to="/review" className="font-semibold text-[#1D4ED8] hover:underline">
            Edit sections
          </Link>
        </div>
      </div>

      <ErrorBanner
        message={error}
        onDismiss={clearError}
        onRetry={() => runAnalysis()}
      />

      {!analysis.ai_available && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <span className="font-semibold">Rule-based fallback active:</span>{' '}
            {analysis.ai_note ??
              'The AI rewrite service is unavailable, so deterministic tips are shown alongside your score.'}
          </p>
        </div>
      )}

      {/* Score Gauge & Category Breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex items-center justify-center">
          <ScoreGauge score={analysis.score} hasJobDescription={hasJobDescription} />
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#0B132B]">Score breakdown</h2>
            <span className="text-xs text-slate-500">Deterministic rule engine</span>
          </div>
          <CategoryBars breakdown={analysis.breakdown} />
        </div>
      </section>

      {/* Job Description Keywords */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#0B132B]">
          Job description keyword match
        </h2>
        <KeywordChips keywords={analysis.keywords} hasJobDescription={Boolean(jobDescription.trim())} />
      </section>

      {/* Structural Warnings (missing sections / contact) */}
      {structuralIssues.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Structural & contact checklist
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {structuralIssues.map((issue, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                <span>{issue.message}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/review"
            className="inline-block pt-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
          >
            Fix missing sections or contact details in Sections Editor
          </Link>
        </section>
      )}

      {/* Re-score & Export Bar */}
      <ExportBar
        unfilledPlaceholders={unfilledPlaceholders}
        rescoring={rescoring}
        onRescore={runRescore}
        onCopyText={() => formatResumeAsPlainText(sections)}
        onDownloadDocx={downloadDocx}
      />

      {/* Suggestions Section */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0B132B]">
              Line-by-line rewrite suggestions
            </h2>
            <p className="text-xs text-slate-500">
              Ordered by impact. Accept or edit rewrites, fill bracketed placeholders, then click
              Re-score.
            </p>
          </div>

          {suggestions.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter suggestions"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
            >
              {(
                [
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'pending', label: 'Pending', count: counts.pending },
                  { id: 'accepted', label: 'Accepted', count: counts.accepted },
                  { id: 'rejected', label: 'Rejected', count: counts.rejected },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {suggestions.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">All bullets passed rule checks</p>
              <p className="mt-1 text-xs text-emerald-800">
                Every bullet starts with a strong action verb, includes a measurable metric, and
                avoids filler or first-person language.
              </p>
            </div>
          </div>
        ) : filteredSuggestions.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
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
      </section>

      {/* Skills & Project Improvement Recommendations */}
      <section className="space-y-4 pt-4 border-t border-slate-200">
        <RecommendationsPanel
          recommendations={recommendations}
          loading={recommending}
          existingSkills={sections.skills}
          existingProjectTitles={sections.projects.map((p) => p.title)}
          onGenerate={runRecommendations}
          onAddSkill={addRecommendedSkill}
          onAddProject={addRecommendedProject}
        />
      </section>

      {/* Resume Builder CTA */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0B132B]">
            <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Build a fresh resume from GitHub, LinkedIn & Photo
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Pull real repositories from GitHub, include optional LeetCode stats and LinkedIn notes,
            add a profile portrait, and download a polished DOCX or PDF.
          </p>
        </div>

        <Link
          to="/builder"
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
        >
          Open Resume Builder
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
