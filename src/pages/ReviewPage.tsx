import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Play } from 'lucide-react';
import { ErrorBanner } from '../components/ErrorBanner';
import { SectionEditor } from '../components/SectionEditor';
import { useResume } from '../context/ResumeContext';
import { TARGET_ROLES } from '../types/resume';

export function ReviewPage() {
  const navigate = useNavigate();
  const {
    sections,
    setSections,
    targetRole,
    setTargetRole,
    jobDescription,
    setJobDescription,
    loading,
    error,
    clearError,
    runAnalysis,
  } = useResume();

  const handleAnalyze = async () => {
    clearError();
    const ok = await runAnalysis();
    if (ok) {
      navigate('/results');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">Step 2 of 3 · Verify Structure</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Check detected sections
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Correct any PDF or DOCX parsing mistakes below before calculating your score and
            generating rewrites.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Analyzing...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Analyze Resume
              </>
            )}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={clearError} onRetry={handleAnalyze} />

      {/* Role & Job Description quick bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="review-role-select" className="block text-xs font-semibold text-slate-700 mb-1">
            Target Role
          </label>
          <select
            id="review-role-select"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          >
            {TARGET_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="review-jd" className="block text-xs font-semibold text-slate-700 mb-1">
            Job Description (optional)
          </label>
          <textarea
            id="review-jd"
            rows={2}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste job requirements here to enable 25-point keyword matching..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <SectionEditor sections={sections} onChange={setSections} />
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Upload
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleAnalyze}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Running Rules & AI Rewrites...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              Analyze Resume
            </>
          )}
        </button>
      </div>
    </div>
  );
}
