import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Check,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { ErrorBanner } from '../components/ErrorBanner';
import { EmptyDashboardIllustration } from '../components/Illustrations';
import { Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useResume } from '../context/ResumeContext';
import {
  deleteAllUserData,
  deleteSavedAnalysis,
  deleteSavedResume,
  fetchSavedAnalyses,
  fetchSavedResumes,
  renameSavedAnalysis,
  renameSavedResume,
  type SavedAnalysisRecord,
  type SavedResumeRecord,
} from '../lib/cloudStorage';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function ScoreTrendChart({ analyses }: { analyses: SavedAnalysisRecord[] }) {
  const points = useMemo(() => {
    return [...analyses]
      .filter((a) => typeof a.score === 'number')
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((a) => ({
        id: a.id,
        score: Math.max(0, Math.min(100, a.score as number)),
        label: a.title || a.target_role || 'Analysis',
        date: formatDate(a.created_at),
      }));
  }, [analyses]);

  if (points.length === 0) return null;

  const latest = points[points.length - 1];
  const first = points[0];
  const delta = points.length >= 2 ? latest.score - first.score : null;

  const width = 640;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((pt, idx) => {
    const x = points.length === 1 ? width / 2 : padX + (idx / (points.length - 1)) * innerW;
    const y = padY + ((100 - pt.score) / 100) * innerH;
    return { ...pt, x, y };
  });

  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`
      : '';

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Score trend over time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Across {points.length} saved {points.length === 1 ? 'analysis' : 'analyses'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant="neutral">Latest: {latest.score}/100</Badge>
          {delta !== null && (
            <Badge variant={delta > 0 ? 'success' : delta < 0 ? 'danger' : 'neutral'}>
              {delta > 0 ? `+${delta}` : delta} pts
            </Badge>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Resume score trend over time"
          className="h-36 w-full min-w-[320px]"
        >
          {[25, 50, 75, 100].map((tick) => {
            const y = padY + ((100 - tick) / 100) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#94A3B8"
                  strokeOpacity="0.25"
                  strokeDasharray="3 3"
                />
                <text x={4} y={y + 3} fontSize="9" fill="#94A3B8">
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="#4F46E5" fillOpacity="0.12" />}
          {coords.length >= 2 && (
            <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
          )}

          {coords.map((pt) => (
            <g key={pt.id}>
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
              <title>{`${pt.label}: ${pt.score}/100 (${pt.date})`}</title>
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
        <span>{first.date}</span>
        {points.length > 1 && <span>{latest.date}</span>}
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { loadSavedAnalysis, loadSavedResume } = useResume();

  const [analyses, setAnalyses] = useState<SavedAnalysisRecord[]>([]);
  const [resumes, setResumes] = useState<SavedResumeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deletedAllNotice, setDeletedAllNotice] = useState(false);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    'there';

  const loadAll = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [analysesData, resumesData] = await Promise.all([
        fetchSavedAnalyses(user.id),
        fetchSavedResumes(user.id),
      ]);
      setAnalyses(analysesData);
      setResumes(resumesData);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load your saved data from Supabase.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startRename = (key: string, currentTitle: string) => {
    setActionError(null);
    setEditingKey(key);
    setEditingTitle(currentTitle);
  };

  const cancelRename = () => {
    setEditingKey(null);
    setEditingTitle('');
  };

  const handleRenameAnalysis = async (e: FormEvent, id: string) => {
    e.preventDefault();
    if (!user) return;
    const key = `analysis:${id}`;
    setBusyKey(key);
    setActionError(null);
    try {
      const updated = await renameSavedAnalysis(id, user.id, editingTitle);
      setAnalyses((prev) => prev.map((item) => (item.id === id ? updated : item)));
      cancelRename();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not rename analysis.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteAnalysis = async (id: string) => {
    if (!user) return;
    const key = `analysis:${id}`;
    setBusyKey(key);
    setActionError(null);
    try {
      await deleteSavedAnalysis(id, user.id);
      setAnalyses((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete analysis.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenAnalysis = (item: SavedAnalysisRecord) => {
    if (!item.result) {
      setActionError('This saved analysis does not contain full report data.');
      return;
    }
    loadSavedAnalysis(item.result);
    navigate('/results');
  };

  const handleRenameResume = async (e: FormEvent, id: string) => {
    e.preventDefault();
    if (!user) return;
    const key = `resume:${id}`;
    setBusyKey(key);
    setActionError(null);
    try {
      const updated = await renameSavedResume(id, user.id, editingTitle);
      setResumes((prev) => prev.map((item) => (item.id === id ? updated : item)));
      cancelRename();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not rename resume.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteResume = async (id: string) => {
    if (!user) return;
    const key = `resume:${id}`;
    setBusyKey(key);
    setActionError(null);
    try {
      await deleteSavedResume(id, user.id);
      setResumes((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete resume.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenResume = (item: SavedResumeRecord) => {
    if (!item.data) {
      setActionError('This saved resume does not contain resume section data.');
      return;
    }
    loadSavedResume(item.data);
    navigate('/builder');
  };

  const handleDeleteAll = async () => {
    if (!user) return;
    setDeletingAll(true);
    setActionError(null);
    try {
      await deleteAllUserData(user.id);
      setAnalyses([]);
      setResumes([]);
      setConfirmDeleteAll(false);
      setDeletedAllNotice(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete your saved data.');
    } finally {
      setDeletingAll(false);
    }
  };

  const hasAnySaved = analyses.length > 0 || resumes.length > 0;
  const scoredAnalyses = analyses.filter((a) => typeof a.score === 'number');
  const latestScore = scoredAnalyses[0]?.score ?? null;
  const bestScore =
    scoredAnalyses.length > 0
      ? Math.max(...scoredAnalyses.map((a) => a.score as number))
      : null;

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Account Overview
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
            Welcome, {displayName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Resume data is stored only when you explicitly save it, and can be deleted anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/review"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            Analyze Resume
          </Link>
          <Link
            to="/builder"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Open Resume Builder
          </Link>
        </div>
      </Card>

      <ErrorBanner message={loadError} onRetry={loadAll} onDismiss={() => setLoadError(null)} />
      <ErrorBanner message={actionError} onDismiss={() => setActionError(null)} />

      {deletedAllNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <span>All your saved analyses and saved resumes have been permanently deleted.</span>
          <button
            type="button"
            onClick={() => setDeletedAllNotice(false)}
            aria-label="Dismiss notice"
            className="rounded p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <SkeletonCard rows={2} />
          <div className="grid gap-6 md:grid-cols-2">
            <SkeletonCard rows={3} />
            <SkeletonCard rows={3} />
          </div>
        </div>
      ) : (
        <>
          {/* Stat Cards Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card padding="sm">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Saved Analyses
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                {analyses.length}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Latest Score
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-indigo-600 tabular-nums dark:text-indigo-400">
                {latestScore !== null ? `${latestScore}/100` : '—'}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Best Score
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-teal-600 tabular-nums dark:text-teal-400">
                {bestScore !== null ? `${bestScore}/100` : '—'}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Saved Resumes
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                {resumes.length}
              </p>
            </Card>
          </div>

          <ScoreTrendChart analyses={analyses} />

          {/* Saved Analyses */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Saved Analyses
                </h2>
              </div>
              <Badge variant="neutral">{analyses.length}</Badge>
            </div>

            {analyses.length === 0 ? (
              <EmptyState
                icon={<EmptyDashboardIllustration />}
                title="No saved analyses yet"
                description="Analyze a resume and click Save to my account on the results page to track your ATS score over time."
                action={
                  <Link
                    to="/review"
                    className="inline-flex min-h-[38px] items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    Analyze a resume
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {analyses.map((item) => {
                  const key = `analysis:${item.id}`;
                  const isEditing = editingKey === key;
                  const isBusy = busyKey === key;
                  const itemTitle = item.title || 'Untitled Analysis';

                  return (
                    <Card key={item.id} padding="sm" className="flex flex-col justify-between gap-3">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleRenameAnalysis(e, item.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            aria-label="Analysis title"
                            autoFocus
                            disabled={isBusy}
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            loading={isBusy}
                            disabled={!editingTitle.trim()}
                            aria-label="Save title"
                            icon={!isBusy ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={cancelRename}
                            aria-label="Cancel rename"
                            icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                          />
                        </form>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {itemTitle}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {item.target_role || 'General Role'} · {formatDate(item.created_at)}
                            </p>
                          </div>
                          {typeof item.score === 'number' && (
                            <Badge variant="primary">{item.score}/100</Badge>
                          )}
                        </div>
                      )}

                      {!isEditing && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy || !item.result}
                            onClick={() => handleOpenAnalysis(item)}
                            icon={<ExternalLink className="h-3 w-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />}
                          >
                            Open
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => startRename(key, itemTitle)}
                            icon={<Pencil className="h-3 w-3" aria-hidden="true" />}
                          >
                            Rename
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={isBusy}
                            onClick={() => handleDeleteAnalysis(item.id)}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                            icon={!isBusy ? <Trash2 className="h-3 w-3" aria-hidden="true" /> : undefined}
                          >
                            Delete
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Saved Resumes */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Saved Resumes
                </h2>
              </div>
              <Badge variant="neutral">{resumes.length}</Badge>
            </div>

            {resumes.length === 0 ? (
              <EmptyState
                icon={<EmptyDashboardIllustration />}
                title="No saved resumes yet"
                description="Build a tailored resume in the builder and click Save to my account to keep your drafts here."
                action={
                  <Link
                    to="/builder"
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    Open Resume Builder
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {resumes.map((item) => {
                  const key = `resume:${item.id}`;
                  const isEditing = editingKey === key;
                  const isBusy = busyKey === key;
                  const itemTitle = item.title || 'Untitled Resume';
                  const roleLabel = item.data?.targetRole || 'Tailored Resume';

                  return (
                    <Card key={item.id} padding="sm" className="flex flex-col justify-between gap-3">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleRenameResume(e, item.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            aria-label="Resume title"
                            autoFocus
                            disabled={isBusy}
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            loading={isBusy}
                            disabled={!editingTitle.trim()}
                            aria-label="Save title"
                            icon={!isBusy ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={cancelRename}
                            aria-label="Cancel rename"
                            icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                          />
                        </form>
                      ) : (
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {itemTitle}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {roleLabel} · Updated {formatDate(item.updated_at)}
                          </p>
                        </div>
                      )}

                      {!isEditing && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy || !item.data}
                            onClick={() => handleOpenResume(item)}
                            icon={<ExternalLink className="h-3 w-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />}
                          >
                            Open
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => startRename(key, itemTitle)}
                            icon={<Pencil className="h-3 w-3" aria-hidden="true" />}
                          >
                            Rename
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={isBusy}
                            onClick={() => handleDeleteResume(item.id)}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                            icon={!isBusy ? <Trash2 className="h-3 w-3" aria-hidden="true" /> : undefined}
                          >
                            Delete
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Privacy & Data Controls */}
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Your data &amp; privacy controls
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Resume data is stored only if you explicitly choose to save it, and can be
                    deleted at any time.
                  </p>
                </div>
              </div>

              {!confirmDeleteAll && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!hasAnySaved || deletingAll}
                  onClick={() => {
                    setDeletedAllNotice(false);
                    setConfirmDeleteAll(true);
                  }}
                  icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Delete all my data
                </Button>
              )}
            </div>

            {confirmDeleteAll && (
              <div
                role="alertdialog"
                aria-label="Confirm delete all saved data"
                className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/90 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-800 dark:bg-red-950/40"
              >
                <p className="text-xs leading-relaxed text-red-950 dark:text-red-200">
                  <span className="font-semibold">Confirm permanent deletion:</span> This will
                  remove all {analyses.length} saved{' '}
                  {analyses.length === 1 ? 'analysis' : 'analyses'} and {resumes.length} saved{' '}
                  {resumes.length === 1 ? 'resume' : 'resumes'} from your account. This cannot be
                  undone.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={deletingAll}
                    onClick={() => setConfirmDeleteAll(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={deletingAll}
                    onClick={handleDeleteAll}
                  >
                    {deletingAll ? 'Deleting...' : 'Yes, delete all my data'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
