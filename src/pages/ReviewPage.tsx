import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Play, Sparkles } from 'lucide-react';
import { ErrorBanner } from '../components/ErrorBanner';
import { SectionEditor } from '../components/SectionEditor';
import { UploadBox, type UploadZoneStatus } from '../components/UploadBox';
import { Button, Card, SkeletonCard } from '../components/ui';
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
    rawText,
    setRawText,
    loading,
    error,
    clearError,
    parseFile,
    parseText,
    runAnalysis,
  } = useResume();

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [uploadPhase, setUploadPhase] = useState<'idle' | 'uploading' | 'analyzing'>('idle');

  const hasSections =
    Boolean(sections.contact.name.trim()) ||
    Boolean(sections.summary.trim()) ||
    sections.education.length > 0 ||
    sections.skills.length > 0 ||
    sections.experience.length > 0 ||
    sections.projects.length > 0;

  const currentStep = uploadPhase === 'analyzing' ? 3 : hasSections ? 2 : 1;

  const handleFileSelected = async (file: File) => {
    clearError();
    setUploadPhase('uploading');
    try {
      const ok = await parseFile(file);
      if (ok) {
        setSelectedFileName(file.name);
      }
    } finally {
      setUploadPhase('idle');
    }
  };

  const handleParseText = async () => {
    if (!rawText.trim()) return;
    clearError();
    setUploadPhase('uploading');
    try {
      await parseText(rawText);
    } finally {
      setUploadPhase('idle');
    }
  };

  const handleAnalyze = async () => {
    clearError();
    setUploadPhase('analyzing');
    try {
      if (!hasSections && rawText.trim()) {
        const parsedOk = await parseText(rawText);
        if (!parsedOk) return;
      }
      const ok = await runAnalysis();
      if (ok) {
        navigate('/results');
      }
    } finally {
      setUploadPhase('idle');
    }
  };

  const zoneStatus: UploadZoneStatus =
    uploadPhase === 'uploading'
      ? 'uploading'
      : uploadPhase === 'analyzing'
      ? 'analyzing'
      : error
      ? 'error'
      : 'idle';

  return (
    <div className="space-y-6">
      {/* Step Progress Indicator */}
      <Card padding="sm">
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Analysis progress">
          {[
            { num: 1, label: 'Upload or Paste', desc: 'PDF, DOCX, or raw text' },
            { num: 2, label: 'Verify Sections', desc: 'Confirm parsed structure' },
            { num: 3, label: 'Score & Top Fixes', desc: 'ATS report & rewrites' },
          ].map((step) => {
            const done = currentStep > step.num;
            const active = currentStep === step.num;
            return (
              <li
                key={step.num}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs ${
                  active
                    ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-100'
                    : done
                    ? 'bg-teal-50/70 text-teal-950 dark:bg-teal-950/40 dark:text-teal-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    done
                      ? 'bg-teal-600 text-white'
                      : active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : step.num}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{step.label}</p>
                  <p className="text-[11px] opacity-80 truncate">{step.desc}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      <ErrorBanner message={error} onDismiss={clearError} onRetry={handleAnalyze} />

      {/* Upload / Paste Drop Zone */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Upload or replace resume
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag and drop a new file anytime, or paste text to re-parse sections.
            </p>
          </div>
          {rawText.trim() && (
            <Button
              variant="secondary"
              size="sm"
              loading={uploadPhase === 'uploading'}
              disabled={loading}
              onClick={handleParseText}
              icon={<Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />}
            >
              Parse Pasted Text
            </Button>
          )}
        </div>

        <UploadBox
          rawText={rawText}
          onRawTextChange={setRawText}
          onFileSelected={handleFileSelected}
          selectedFileName={selectedFileName}
          onClearFile={() => setSelectedFileName(null)}
          disabled={loading}
          status={zoneStatus}
          externalError={error}
        />
      </Card>

      {/* Role & Job Description */}
      <Card className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="review-role-select"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Target Role
          </label>
          <select
            id="review-role-select"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {TARGET_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="review-jd"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Job Description (optional)
          </label>
          <textarea
            id="review-jd"
            rows={2}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste job requirements here to enable 25-point keyword matching..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </Card>

      {/* Sections Editor or Skeleton Loader */}
      {loading ? (
        <SkeletonCard rows={5} />
      ) : (
        <Card>
          <SectionEditor sections={sections} onChange={setSections} />
        </Card>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
        <Button
          variant="secondary"
          size="lg"
          onClick={() => navigate('/')}
          icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          Back to Home
        </Button>

        <Button
          variant="primary"
          size="lg"
          loading={loading}
          onClick={handleAnalyze}
          icon={!loading ? <Play className="h-4 w-4" aria-hidden="true" /> : undefined}
        >
          {loading ? 'Running Rules & AI Rewrites...' : 'Analyze Resume'}
        </Button>
      </div>
    </div>
  );
}
