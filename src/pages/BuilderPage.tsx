import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileEdit,
  Github,
  Linkedin,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { importDeveloperProfilesApi } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { PhotoUploader } from '../components/PhotoUploader';
import { ResumePreview } from '../components/ResumePreview';
import { SaveAccountButton } from '../components/SaveAccountButton';
import { SectionEditor } from '../components/SectionEditor';
import { formatResumeAsPlainText, useResume } from '../context/ResumeContext';
import { saveResumeToCloud } from '../lib/cloudStorage';
import {
  TARGET_ROLES,
  type GitHubRepoSummary,
  type ProfileImportResult,
} from '../types/resume';

type WorkspaceMode = 'preview' | 'edit';

export function BuilderPage() {
  const navigate = useNavigate();
  const {
    targetRole,
    setTargetRole,
    jobDescription,
    setJobDescription,
    builderResult,
    builtSections,
    setBuiltSections,
    building,
    rescoring,
    error,
    clearError,
    runBuildResume,
    rescoreBuilt,
    applyBuiltToReviewer,
    downloadDocx,
  } = useResume();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);

  const [githubInput, setGithubInput] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [linkedinNotes, setLinkedinNotes] = useState('');
  const [leetcodeInput, setLeetcodeInput] = useState('');

  const [education, setEducation] = useState('');
  const [extraSkills, setExtraSkills] = useState('');
  const [certifications, setCertifications] = useState('');
  const [optionalJd, setOptionalJd] = useState(jobDescription);

  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedProfile, setImportedProfile] = useState<ProfileImportResult | null>(null);
  const [selectedRepoNames, setSelectedRepoNames] = useState<string[]>([]);

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedRepos: GitHubRepoSummary[] = useMemo(() => {
    if (!importedProfile?.github?.repos) return [];
    const chosen = new Set(selectedRepoNames);
    return importedProfile.github.repos.filter((repo) => chosen.has(repo.name));
  }, [importedProfile, selectedRepoNames]);

  const handleImportProfiles = async () => {
    setImportError(null);
    setFormNotice(null);
    if (!githubInput.trim() && !leetcodeInput.trim() && !linkedinUrl.trim()) {
      setImportError('Enter a GitHub username/URL or LeetCode username/URL to import.');
      return;
    }
    setImporting(true);
    try {
      const result = await importDeveloperProfilesApi({
        githubInput: githubInput.trim(),
        leetcodeInput: leetcodeInput.trim(),
        linkedinUrl: linkedinUrl.trim(),
      });
      setImportedProfile(result);

      if (result.github) {
        if (!name.trim() && result.github.name) {
          setName(result.github.name);
        }
        if (!location.trim() && result.github.location) {
          setLocation(result.github.location);
        }
        setSelectedRepoNames(result.github.repos.slice(0, 4).map((r) => r.name));
      } else {
        setSelectedRepoNames([]);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Unable to fetch developer profiles.');
    } finally {
      setImporting(false);
    }
  };

  const toggleRepo = (repoName: string) => {
    setSelectedRepoNames((prev) =>
      prev.includes(repoName) ? prev.filter((n) => n !== repoName) : [...prev, repoName]
    );
  };

  const handleBuildSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setFormNotice(null);

    const hasSource =
      Boolean(name.trim()) ||
      Boolean(githubInput.trim()) ||
      Boolean(linkedinNotes.trim()) ||
      Boolean(education.trim()) ||
      Boolean(extraSkills.trim()) ||
      selectedRepos.length > 0;

    if (!hasSource) {
      setFormNotice(
        'Provide at least your name, GitHub handle, education, or experience notes so ResumeBoost has real details to assemble.'
      );
      return;
    }

    if (optionalJd.trim() !== jobDescription.trim()) {
      setJobDescription(optionalJd);
    }

    const ok = await runBuildResume({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      location: location.trim(),
      targetRole,
      education: education.trim(),
      extraSkills: extraSkills.trim(),
      linkedinUrl: linkedinUrl.trim(),
      linkedinNotes: linkedinNotes.trim(),
      githubInput: githubInput.trim(),
      leetcodeInput: leetcodeInput.trim(),
      certifications: certifications.trim(),
      jobDescription: optionalJd.trim(),
      photoDataUrl,
      selectedRepos: importedProfile?.github ? selectedRepos : undefined,
      leetcodeStats: importedProfile?.leetcode ?? null,
    });

    if (ok) {
      setWorkspaceMode('preview');
    }
  };

  const handleCopyBuilt = async () => {
    if (!builtSections) return;
    try {
      await navigator.clipboard.writeText(formatResumeAsPlainText(builtSections));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadBuiltDocx = async () => {
    if (!builtSections) return;
    setDownloading(true);
    try {
      await downloadDocx(builtSections, 'resumeboost-resume.docx');
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenInScorer = () => {
    applyBuiltToReviewer();
    navigate('/review');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="no-print flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-[#1D4ED8] uppercase">
            Resume Builder · Profile-Backed Generator
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0B132B] sm:text-3xl">
            Build a professional resume from your GitHub, LinkedIn & Photo
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Import real repositories from GitHub, include optional LeetCode stats and LinkedIn
            experience, add a profile portrait, and download an employer-ready DOCX or PDF. Job
            descriptions are completely optional.
          </p>
        </div>
      </section>

      <div className="no-print">
        <ErrorBanner message={error || importError || formNotice} onDismiss={() => {
          clearError();
          setImportError(null);
          setFormNotice(null);
        }} />
      </div>

      {/* Builder Input Form */}
      <form onSubmit={handleBuildSubmit} className="no-print space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Identity, Photo & Developer Accounts */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-semibold text-[#0B132B]">
                  1. Identity & Profile Photo
                </h2>
                <p className="text-xs text-slate-500">
                  Your portrait is square-cropped locally and embedded into both live preview and
                  DOCX export.
                </p>
              </div>

              <PhotoUploader photoDataUrl={photoDataUrl} onChange={setPhotoDataUrl} />

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="builder-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="builder-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hamsapriya DC"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-role" className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Role
                  </label>
                  <select
                    id="builder-role"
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

                <div>
                  <label htmlFor="builder-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    id="builder-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="builder-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="builder-location" className="block text-xs font-semibold text-slate-700 mb-1">
                    City / Location <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="builder-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bengaluru, India"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>
            </section>

            {/* Developer Accounts */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0B132B]">
                    2. GitHub, LinkedIn & LeetCode
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pull public repositories and coding stats directly into your resume.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={importing}
                  onClick={handleImportProfiles}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#1D4ED8]/30 bg-blue-50/70 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {importing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Github className="h-3.5 w-3.5" aria-hidden="true" />
                      Import GitHub & LeetCode
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="builder-github" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <Github className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    GitHub Username or URL
                  </label>
                  <input
                    id="builder-github"
                    type="text"
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    placeholder="github.com/username or username"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-linkedin" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <Linkedin className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    LinkedIn Profile URL
                  </label>
                  <input
                    id="builder-linkedin"
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="linkedin.com/in/your-profile"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-linkedin-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                    LinkedIn Headline, Internships, or Experience Notes{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="builder-linkedin-notes"
                    rows={3}
                    value={linkedinNotes}
                    onChange={(e) => setLinkedinNotes(e.target.value)}
                    placeholder="Paste your LinkedIn About section, internship roles, campus leadership, or hackathon participation..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-leetcode" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <Code2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    LeetCode Username or URL{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="builder-leetcode"
                    type="text"
                    value={leetcodeInput}
                    onChange={(e) => setLeetcodeInput(e.target.value)}
                    placeholder="leetcode.com/u/username or username"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>

              {/* Imported Preview Drawer */}
              {importedProfile && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  {importedProfile.warnings.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1">
                      {importedProfile.warnings.map((w, i) => (
                        <p key={i}>{w}</p>
                      ))}
                    </div>
                  )}

                  {importedProfile.leetcode && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-[#0B132B]">
                        <Trophy className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        LeetCode @{importedProfile.leetcode.username}
                      </span>
                      <span className="font-mono text-slate-700 tabular-nums">
                        {importedProfile.leetcode.totalSolved} solved ({importedProfile.leetcode.easySolved}E ·{' '}
                        {importedProfile.leetcode.mediumSolved}M · {importedProfile.leetcode.hardSolved}H)
                      </span>
                    </div>
                  )}

                  {importedProfile.github && (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0B132B]">
                          Select GitHub repositories to feature ({selectedRepoNames.length}/
                          {importedProfile.github.repos.length})
                        </span>
                        {importedProfile.github.languages.length > 0 && (
                          <span className="text-xs text-slate-500 truncate">
                            {importedProfile.github.languages.slice(0, 5).join(' · ')}
                          </span>
                        )}
                      </div>

                      {importedProfile.github.repos.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No public non-fork repositories found for @{importedProfile.github.username}.
                        </p>
                      ) : (
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                          {importedProfile.github.repos.map((repo) => {
                            const checked = selectedRepoNames.includes(repo.name);
                            return (
                              <label
                                key={repo.name}
                                className="flex items-start gap-2.5 px-3 py-2.5 text-xs hover:bg-slate-50 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleRepo(repo.name)}
                                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                                />
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900 truncate">
                                      {repo.name}
                                    </span>
                                    <span className="text-slate-500 shrink-0 font-mono tabular-nums">
                                      {[repo.language, repo.stars > 0 ? `${repo.stars}★` : '']
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  </div>
                                  {repo.description && (
                                    <p className="text-slate-600 line-clamp-2">{repo.description}</p>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Education, Extra Skills, Certifications, Optional JD */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-semibold text-[#0B132B]">
                  3. Education, Skills & Credentials
                </h2>
                <p className="text-xs text-slate-500">
                  Combined cleanly with your imported GitHub tech stack and project history.
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="builder-education" className="block text-xs font-semibold text-slate-700 mb-1">
                    Education
                  </label>
                  <textarea
                    id="builder-education"
                    rows={2}
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="B.Tech in AI & Machine Learning, REVA University, Bengaluru (2023 - 2027) | CGPA: 8.9/10"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-skills" className="block text-xs font-semibold text-slate-700 mb-1">
                    Skills <span className="font-normal text-slate-400">(comma-separated, merged with GitHub)</span>
                  </label>
                  <input
                    id="builder-skills"
                    type="text"
                    value={extraSkills}
                    onChange={(e) => setExtraSkills(e.target.value)}
                    placeholder="Python, TypeScript, React, SQL, FastAPI, Docker, Git"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="builder-certs" className="block text-xs font-semibold text-slate-700 mb-1">
                    Certifications & Achievements{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="builder-certs"
                    rows={3}
                    value={certifications}
                    onChange={(e) => setCertifications(e.target.value)}
                    placeholder="IBM SkillsBuild Python for Data Science (2026)&#10;Finalist, Campus Hackathon (2025)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="builder-jd" className="text-xs font-semibold text-slate-700">
                      Target Job Description{' '}
                      <span className="font-normal text-slate-500">(optional)</span>
                    </label>
                    {optionalJd.trim() && (
                      <button
                        type="button"
                        onClick={() => setOptionalJd('')}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <textarea
                    id="builder-jd"
                    rows={4}
                    value={optionalJd}
                    onChange={(e) => setOptionalJd(e.target.value)}
                    placeholder="Optional: paste a job posting only if you want your generated summary and project bullets aligned to its keywords..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={building}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {building ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Building Your Professional Resume...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Build Professional Resume
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        </div>
      </form>

      {/* Built Resume Output & Live A4 Sheet */}
      {builderResult && builtSections && (
        <section aria-live="polite" className="space-y-5 border-t border-slate-200 pt-6">
          {/* Toolbar + Score Summary */}
          <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Impact Score
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#0B132B] tabular-nums">
                    {builderResult.score.score}
                    <span className="text-sm font-normal text-slate-500">/100</span>
                  </div>
                </div>

                <div className="space-y-1 min-w-0">
                  <h2 className="font-display text-lg font-semibold text-[#0B132B]">
                    Your built resume is ready
                  </h2>
                  <p className="text-xs text-slate-600">
                    {builderResult.ai_note
                      ? builderResult.ai_note
                      : 'Switch between Live Preview and Edit Sections anytime, or export straight to DOCX / PDF.'}
                  </p>
                </div>
              </div>

              {/* View Mode Switch + Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Resume view mode"
                  className="inline-flex items-center rounded-lg bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workspaceMode === 'preview'}
                    onClick={() => setWorkspaceMode('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      workspaceMode === 'preview'
                        ? 'bg-white text-[#0B132B] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B132B]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Live Preview
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workspaceMode === 'edit'}
                    onClick={() => setWorkspaceMode('edit')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      workspaceMode === 'edit'
                        ? 'bg-white text-[#0B132B] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B132B]'
                    }`}
                  >
                    <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Sections
                  </button>
                </div>

                <button
                  type="button"
                  disabled={rescoring}
                  onClick={() => rescoreBuilt(optionalJd)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${rescoring ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {rescoring ? 'Scoring...' : 'Re-score'}
                </button>

                <button
                  type="button"
                  onClick={handleCopyBuilt}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Text
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>

                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadBuiltDocx}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B132B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {downloading ? 'Exporting...' : 'Download DOCX'}
                </button>

                <button
                  type="button"
                  onClick={handleOpenInScorer}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1D4ED8]/30 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open in Scorer & Suggestions
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <SaveAccountButton
                  onSave={async (userId) => {
                    setSaveError(null);
                    const candidateName = builtSections.contact.name.trim();
                    const title = candidateName
                      ? `${candidateName} · ${targetRole}`
                      : `${targetRole} Resume`;
                    await saveResumeToCloud({
                      userId,
                      title,
                      payload: {
                        sections: builtSections,
                        targetRole,
                        jobDescription: optionalJd,
                        builderResult,
                      },
                    });
                  }}
                  onError={setSaveError}
                />
              </div>
            </div>

            {saveError && (
              <ErrorBanner message={saveError} onDismiss={() => setSaveError(null)} />
            )}

            {builderResult.highlights_added.length > 0 && (
              <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-semibold text-slate-800">Included sources:</span>
                {builderResult.highlights_added.map((item, idx) => (
                  <span key={idx}>{item}</span>
                ))}
              </div>
            )}
          </div>

          {workspaceMode === 'preview' ? (
            <ResumePreview sections={builtSections} targetRole={targetRole} />
          ) : (
            <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <SectionEditor sections={builtSections} onChange={setBuiltSections} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
