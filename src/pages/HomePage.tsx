import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Github, Loader2, Sparkles } from 'lucide-react';
import { fetchSamples } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { UploadBox } from '../components/UploadBox';
import { useResume } from '../context/ResumeContext';
import { TARGET_ROLES, type SampleResume } from '../types/resume';

export function HomePage() {
  const navigate = useNavigate();
  const {
    targetRole,
    setTargetRole,
    jobDescription,
    setJobDescription,
    rawText,
    setRawText,
    loading,
    error,
    clearError,
    loadSample,
    parseFile,
    parseText,
    runAnalysis,
  } = useResume();

  const [samples, setSamples] = useState<SampleResume[]>([]);
  const [samplesLoading, setSamplesLoading] = useState(true);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [parsedFromFile, setParsedFromFile] = useState(false);

  const loadSampleList = async () => {
    setSamplesLoading(true);
    try {
      const list = await fetchSamples();
      setSamples(list);
    } catch {
      // Non-fatal if samples list fails; upload/paste still works
    } finally {
      setSamplesLoading(false);
    }
  };

  useEffect(() => {
    loadSampleList();
  }, []);

  const handleSampleClick = (sample: SampleResume) => {
    clearError();
    setSelectedFileName(null);
    setParsedFromFile(true);
    setActiveSampleId(sample.id);
    loadSample(sample);
  };

  const handleFileSelected = async (file: File) => {
    setActiveSampleId(null);
    setSelectedFileName(null);
    const ok = await parseFile(file);
    if (ok) {
      setSelectedFileName(file.name);
      setParsedFromFile(true);
    } else {
      setParsedFromFile(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFileName(null);
    setParsedFromFile(false);
  };

  const ensureParsedSections = async (): Promise<boolean> => {
    if (parsedFromFile) {
      return true;
    }
    if (rawText.trim()) {
      const ok = await parseText(rawText);
      if (ok) setParsedFromFile(true);
      return ok;
    }
    return false;
  };

  const handleContinueToReview = async () => {
    clearError();
    if (!rawText.trim() && !parsedFromFile) {
      return;
    }
    const ok = await ensureParsedSections();
    if (ok) {
      navigate('/review');
    }
  };

  const handleQuickAnalyze = async () => {
    clearError();
    if (!rawText.trim() && !parsedFromFile) return;

    if (parsedFromFile) {
      const ok = await runAnalysis();
      if (ok) navigate('/results');
      return;
    }

    const okParse = await parseText(rawText);
    if (!okParse) return;
    navigate('/review');
  };

  const canContinue = Boolean(rawText.trim() || parsedFromFile) && !loading;

  return (
    <div className="space-y-8">
      {/* Split Hero: Scorer + Resume Builder Entry */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-[#1D4ED8] uppercase">
              ResumeBoost · Student Career Workbench
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#0B132B] sm:text-4xl text-balance">
              Turn vague duties into measurable impact—or build your resume from scratch.
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Score an existing resume with deterministic rules and privacy-first line rewrites, or
              generate a fresh resume with your GitHub repositories, LinkedIn details, and profile
              photo.
            </p>
          </div>

          {/* 3-Step Workflow Strip */}
          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 text-xs">
            <div>
              <span className="font-mono font-semibold text-[#1D4ED8]">01 · Upload or Paste</span>
              <p className="mt-0.5 text-slate-600">PDF, DOCX, or raw resume text</p>
            </div>
            <div>
              <span className="font-mono font-semibold text-[#1D4ED8]">02 · Review Sections</span>
              <p className="mt-0.5 text-slate-600">Verify contact, photo & projects</p>
            </div>
            <div>
              <span className="font-mono font-semibold text-[#1D4ED8]">03 · Score & Build</span>
              <p className="mt-0.5 text-slate-600">Fix weak bullets & bridge skill gaps</p>
            </div>
          </div>
        </div>

        {/* Resume Builder Card */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#0B132B]">
              <Github className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">
                Starting from scratch or upgrading skills?
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Use <span className="font-semibold text-slate-800">Resume Builder</span> to import
              your public GitHub repositories, optional LeetCode stats, LinkedIn profile details,
              and a profile photo into an A4 DOCX or PDF resume—no job posting required.
            </p>
          </div>

          <Link
            to="/builder"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            Open Resume Builder
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </aside>
      </section>

      <ErrorBanner message={error} onDismiss={clearError} />

      {/* Sample Resumes Strip */}
      <section aria-labelledby="samples-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="samples-heading" className="text-sm font-semibold text-[#0B132B]">
            Try a built-in sample resume
          </h2>
          <span className="text-xs text-slate-500">
            Loads resume text, target role, and sample job posting in one click
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {samplesLoading
            ? Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[74px] animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))
            : samples.map((sample) => {
                const isSelected = activeSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSampleClick(sample)}
                    className={`flex flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      isSelected
                        ? 'border-[#1D4ED8] bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0B132B]">{sample.label}</span>
                      <span className="text-xs font-semibold text-[#1D4ED8]">Load</span>
                    </div>
                    <span className="mt-1 text-xs text-slate-500 line-clamp-1">
                      {sample.subtitle}
                    </span>
                  </button>
                );
              })}
        </div>
      </section>

      {/* Main Two-Column Workbench */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <UploadBox
            rawText={rawText}
            onRawTextChange={(text) => {
              setRawText(text);
              setActiveSampleId(null);
              setParsedFromFile(false);
            }}
            onFileSelected={handleFileSelected}
            selectedFileName={selectedFileName}
            onClearFile={handleClearFile}
            disabled={loading}
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div>
            <label htmlFor="target-role-select" className="block text-sm font-semibold text-[#0B132B] mb-1.5">
              Target role
            </label>
            <select
              id="target-role-select"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {TARGET_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="job-description-input" className="text-sm font-semibold text-[#0B132B]">
                Job description <span className="font-normal text-slate-500">(optional)</span>
              </label>
              {jobDescription.trim() && (
                <button
                  type="button"
                  onClick={() => setJobDescription('')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="job-description-input"
              rows={7}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Optional: paste a job posting if you want 25-point keyword matching..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Completely optional—without a job description, your resume is scored fairly out of
              100 on impact, verbs, sections, clarity, and format.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!canContinue}
              onClick={handleContinueToReview}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B132B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Processing...
                </>
              ) : (
                <>
                  Check Parsed Sections
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>

            {(activeSampleId || parsedFromFile) && (
              <button
                type="button"
                disabled={loading}
                onClick={handleQuickAnalyze}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0B132B] hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                {activeSampleId ? 'Analyze Sample Directly' : 'Analyze Resume Directly'}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
