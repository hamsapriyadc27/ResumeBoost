import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Github,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { fetchSamples } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { BeforeAfterIllustration, HeroResumeIllustration } from '../components/Illustrations';
import { UploadBox } from '../components/UploadBox';
import { Badge, Button, Card, Skeleton } from '../components/ui';
import { useResume } from '../context/ResumeContext';
import { TARGET_ROLES, type SampleResume } from '../types/resume';

const FAQS = [
  {
    q: 'Is my resume stored on your servers?',
    a: 'No. In guest mode, no resume text or contact details are saved to any database. Resume data is only stored in your personal Supabase account if you log in and explicitly click "Save to my account", and you can delete it anytime.',
  },
  {
    q: 'How does the 0–100 ATS score work?',
    a: 'Every resume is scored deterministically across 6 dimensions: Keyword Match (25 pts when a job description is provided), Quantified Impact (20 pts), Action Verbs (20 pts), Section Completeness (15 pts), Clarity (10 pts), and Format & Length (10 pts).',
  },
  {
    q: 'What happens to my personal details during AI rewrites?',
    a: 'Names, email addresses, phone numbers, and URLs are stripped before any flagged bullet is sent for wording suggestions.',
  },
  {
    q: 'Can I build a resume from scratch without an existing PDF?',
    a: 'Yes! Open the Resume Builder to import your public GitHub repositories, optional LeetCode stats, and LinkedIn notes into an A4-ready DOCX or printable PDF.',
  },
];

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
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  const handleTryDemo = () => {
    if (samples.length > 0) {
      handleSampleClick(samples[0]);
      navigate('/review');
      return;
    }
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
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
    if (parsedFromFile) return true;
    if (rawText.trim()) {
      const ok = await parseText(rawText);
      if (ok) setParsedFromFile(true);
      return ok;
    }
    return false;
  };

  const handleContinueToReview = async () => {
    clearError();
    if (!rawText.trim() && !parsedFromFile) return;
    const ok = await ensureParsedSections();
    if (ok) navigate('/review');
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
    <div className="bg-[#F8FAFC] dark:bg-slate-950">
      {/* Full-Width Dark Gradient Hero */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        {/* Gradient Mesh + Blobs + Dot Grid */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 -right-24 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-[1180px] px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                Privacy-first ATS &amp; Career Workbench
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08] text-balance">
                Boost your resume to{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-cyan-300 to-teal-300 bg-clip-text text-transparent">
                  ATS-ready
                </span>{' '}
                in minutes
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Get a deterministic 0–100 score, prioritized line-by-line rewrites with PII
                stripped, or build a fresh A4 resume straight from GitHub and LinkedIn.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="bg-indigo-500 hover:bg-indigo-400 active:scale-[0.98] shadow-lg shadow-indigo-500/25"
                  icon={<UploadCloud className="h-4 w-4" aria-hidden="true" />}
                  onClick={() =>
                    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Analyze my resume
                </Button>

                <button
                  type="button"
                  onClick={handleTryDemo}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Play className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  Try demo
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
                  100% usable without login
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  Contact info stripped before AI
                </span>
              </div>
            </div>

            {/* Hero Illustration + Floating UI Cards */}
            <div className="lg:col-span-6 relative mx-auto w-full max-w-lg lg:max-w-none">
              <div className="relative rounded-3xl border border-white/10 bg-white/5 p-3 backdrop-blur-xs">
                <HeroResumeIllustration />

                {/* Floating ATS 92% Badge */}
                <div className="animate-float-slow hidden sm:flex absolute -top-4 -right-3 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 shadow-xl">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-mono text-sm font-extrabold">
                    92%
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      ATS Ready
                    </p>
                    <p className="text-xs font-semibold text-slate-800">+34 pts impact</p>
                  </div>
                </div>

                {/* Floating Keyword Chips */}
                <div className="hidden sm:flex absolute -bottom-4 -left-3 flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xl">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">Matched:</span>
                  {['TypeScript', 'React', 'Node.js'].map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-slate-200/80 bg-white py-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 text-xs font-semibold text-slate-600 sm:px-6 dark:text-slate-300">
          <span className="inline-flex items-center gap-2">
            <Zap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            Deterministic 0–100 Rule Engine
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            Zero Server Resume Storage for Guests
          </span>
          <span className="inline-flex items-center gap-2">
            <Github className="h-4 w-4 text-slate-800 dark:text-slate-200" aria-hidden="true" />
            GitHub &amp; LeetCode Profile Sync
          </span>
          <span className="inline-flex items-center gap-2">
            <Lock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            Optional Encrypted Cloud History
          </span>
        </div>
      </section>

      <div className="bg-mesh-light space-y-20 py-16">
        {/* How It Works */}
        <section className="mx-auto max-w-[1180px] px-4 sm:px-6 space-y-10">
          <div className="mx-auto max-w-2xl text-center space-y-2.5">
            <Badge variant="primary">How it works</Badge>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              From rough draft to recruiter-ready in three steps
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No guesswork. Every bullet is checked against measurable hiring criteria.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Upload or Paste',
                desc: 'Drop a PDF or DOCX resume, paste raw text, or load a built-in sample in one click.',
                icon: UploadCloud,
                color: 'from-indigo-500 to-indigo-600',
              },
              {
                step: '02',
                title: 'Verify Sections',
                desc: 'Confirm your parsed contact details, skills, experience, and project bullets cleanly.',
                icon: FileSearch,
                color: 'from-violet-500 to-indigo-600',
              },
              {
                step: '03',
                title: 'Score & Apply Fixes',
                desc: 'Inspect your 0–100 score ring, accept prioritized rewrites, and export to DOCX.',
                icon: BarChart3,
                color: 'from-teal-500 to-cyan-600',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.step}
                  padding="lg"
                  className="group transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)]"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${item.color} text-white shadow-sm`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-300 dark:text-slate-600">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Interactive Resume Workbench */}
        <section id="workbench" className="mx-auto max-w-[1180px] px-4 sm:px-6 space-y-6 scroll-mt-20">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge variant="teal">Try it right now</Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Score your resume or test a sample
              </h2>
            </div>
            <Link
              to="/builder"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Or build a resume from GitHub &amp; LinkedIn
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ErrorBanner message={error} onDismiss={clearError} />

          {/* Sample Resumes Strip */}
          <div aria-labelledby="samples-heading" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="samples-heading" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Built-in sample resumes
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Loads resume text, target role, and job posting in one click
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {samplesLoading
                ? Array.from({ length: 3 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-[78px] w-full rounded-2xl" />
                  ))
                : samples.map((sample) => {
                    const isSelected = activeSampleId === sample.id;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleSampleClick(sample)}
                        className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/80 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/40'
                            : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {sample.label}
                          </span>
                          <Badge variant={isSelected ? 'primary' : 'neutral'}>Load</Badge>
                        </div>
                        <span className="mt-1 text-xs text-slate-500 line-clamp-1 dark:text-slate-400">
                          {sample.subtitle}
                        </span>
                      </button>
                    );
                  })}
            </div>
          </div>

          {/* Two-Column Upload + Role */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <Card padding="lg" className="lg:col-span-7">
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
            </Card>

            <Card padding="lg" className="lg:col-span-5 space-y-5">
              <div>
                <label
                  htmlFor="target-role-select"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Target role
                </label>
                <select
                  id="target-role-select"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {TARGET_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="job-description-input"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Job description <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  {jobDescription.trim() && (
                    <button
                      type="button"
                      onClick={() => setJobDescription('')}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 cursor-pointer"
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={!canContinue}
                  onClick={handleContinueToReview}
                  className="w-full active:scale-[0.99]"
                  icon={!loading ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : undefined}
                >
                  {loading ? 'Processing...' : 'Check Parsed Sections'}
                </Button>

                {(activeSampleId || parsedFromFile) && (
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={loading}
                    onClick={handleQuickAnalyze}
                    className="w-full"
                    icon={<Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />}
                  >
                    {activeSampleId ? 'Analyze Sample Directly' : 'Analyze Resume Directly'}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </section>

        {/* Before / After Resume Score Section */}
        <section className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <Card padding="lg" className="overflow-hidden">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-4">
                <Badge variant="success">Real Impact</Badge>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Turn vague duties into quantified achievements
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Our rule engine flags weak verbs, missing metrics, and filler words—then suggests
                  structured rewrites you can edit and re-score instantly.
                </p>
                <div className="space-y-3 pt-2 text-xs">
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900 dark:bg-rose-950/30">
                    <span className="font-bold text-rose-700 dark:text-rose-300">Before: </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      &ldquo;Worked on the backend API and helped improve database queries.&rdquo;
                    </span>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">After: </span>
                    <span className="text-slate-900 font-medium dark:text-slate-100">
                      &ldquo;Engineered REST API endpoints and indexed PostgreSQL queries, reducing
                      p95 latency by 42% across 15k daily requests.&rdquo;
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <BeforeAfterIllustration />
              </div>
            </div>
          </Card>
        </section>

        {/* Feature Grid */}
        <section className="mx-auto max-w-[1180px] px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge variant="primary">Feature Suite</Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Everything you need in one career workbench
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Deterministic ATS Rules',
                desc: 'Transparent 0–100 scoring across verbs, metrics, structure, and brevity.',
                icon: BarChart3,
              },
              {
                title: 'Prioritized Top Fixes',
                desc: 'Severity-ranked improvements so you fix high-impact gaps first.',
                icon: TrendingUp,
              },
              {
                title: 'GitHub & LinkedIn Builder',
                desc: 'Import repositories and LeetCode stats into a clean A4 DOCX resume.',
                icon: Github,
              },
              {
                title: 'Optional Cloud Dashboard',
                desc: 'Save reports, track score trends over time, or delete your data anytime.',
                icon: Lock,
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <Card
                  key={feat.title}
                  className="transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)] space-y-3"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {feat.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Stats Row */}
        <section className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { value: '0–100', label: 'Deterministic ATS Scale' },
              { value: '6', label: 'Scored Resume Dimensions' },
              { value: '100%', label: 'Guest-Mode Accessible' },
              { value: '0 bytes', label: 'Stored Without Consent' },
            ].map((stat) => (
              <Card key={stat.label} className="text-center">
                <p className="font-display text-2xl font-extrabold text-indigo-600 sm:text-3xl tabular-nums dark:text-indigo-400">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {stat.label}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
          <div className="text-center space-y-2">
            <Badge variant="neutral">FAQ</Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Common questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} padding="none" className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer dark:hover:bg-slate-800/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F172A] via-indigo-950 to-slate-900 p-8 sm:p-12 text-white shadow-xl">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-dot-grid opacity-20" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl space-y-2">
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                  Ready to see your ATS score?
                </h2>
                <p className="text-sm text-slate-300">
                  Start immediately as a guest, or create an account to save your progress over time.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button
                  variant="primary"
                  size="lg"
                  className="bg-indigo-500 hover:bg-indigo-400"
                  onClick={() =>
                    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Analyze my resume
                </Button>
                <Link
                  to="/builder"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  Open Builder
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
