import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookmarkCheck, BookmarkPlus, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SaveAccountButtonProps {
  onSave: (userId: string) => Promise<void>;
  onError?: (message: string) => void;
  className?: string;
}

export function SaveAccountButton({ onSave, onError, className = '' }: SaveAccountButtonProps) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div
        aria-hidden="true"
        className="h-[38px] w-36 animate-pulse rounded-lg bg-slate-100"
      />
    );
  }

  if (!user) {
    return (
      <Link
        to="/login"
        state={{ from: location.pathname }}
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${className}`}
      >
        <LogIn className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
        Log in to save
      </Link>
    );
  }

  const handleClick = async () => {
    setSaving(true);
    setLocalError(null);
    try {
      await onSave(user.id);
      setSaved(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not save to your account. Please try again.';
      setLocalError(message);
      onError?.(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={saving}
        onClick={handleClick}
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
          saved
            ? 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
        } ${className}`}
      >
        {saving ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Saving...
          </>
        ) : saved ? (
          <>
            <BookmarkCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Saved to my account
          </>
        ) : (
          <>
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Save to my account
          </>
        )}
      </button>

      {saved && (
        <Link
          to="/dashboard"
          className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
        >
          View in Dashboard &rarr;
        </Link>
      )}

      {localError && !onError && (
        <span role="alert" className="text-xs text-red-600">
          {localError}
        </span>
      )}
    </div>
  );
}
