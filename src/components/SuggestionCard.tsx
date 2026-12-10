import { Fragment, useEffect, useState } from 'react';
import { Check, Pencil, RotateCcw, X } from 'lucide-react';
import type { IssueCode, SuggestionItem, SuggestionStatus } from '../types/resume';

interface SuggestionCardProps {
  suggestion: SuggestionItem;
  onStatusChange: (id: string, status: SuggestionStatus, customRewrite?: string) => void;
}

const ISSUE_LABELS: Record<IssueCode, string> = {
  weak_verb: 'Weak verb',
  no_metric: 'Missing metric',
  too_long: 'Over 30 words',
  first_person: 'First-person',
  filler: 'Filler words',
  missing_section: 'Missing section',
  missing_contact: 'Missing contact',
};

function renderHighlightedRewrite(text: string) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (/^\[[^\]]+\]$/.test(part)) {
      return (
        <mark
          key={idx}
          className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs font-semibold text-amber-950"
        >
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function SuggestionCard({ suggestion, onStatusChange }: SuggestionCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(suggestion.rewrite);

  useEffect(() => {
    setDraft(suggestion.rewrite);
  }, [suggestion.rewrite]);

  const status = suggestion.status ?? 'pending';
  const hasPlaceholder = /\[[^\]]+\]/.test(suggestion.rewrite);

  const statusText =
    status === 'accepted'
      ? 'Accepted'
      : status === 'edited'
      ? 'Edited & Applied'
      : status === 'rejected'
      ? 'Kept Original'
      : 'Needs Review';

  const statusTextColor =
    status === 'accepted' || status === 'edited'
      ? 'text-emerald-700'
      : status === 'rejected'
      ? 'text-slate-500'
      : 'text-[#0284C7]';

  const handleSaveEdit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onStatusChange(suggestion.id, 'edited', trimmed);
    setEditing(false);
  };

  return (
    <article
      className={`rounded-xl border bg-white p-4 sm:p-5 transition-colors ${
        status === 'accepted' || status === 'edited'
          ? 'border-emerald-200 bg-emerald-50/20'
          : status === 'rejected'
          ? 'border-slate-200 opacity-75'
          : 'border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-semibold text-slate-900 capitalize">{suggestion.section}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[260px] sm:max-w-[360px] text-slate-700">
            {suggestion.entryTitle}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-800 font-medium">
            {suggestion.issues.map((i) => ISSUE_LABELS[i] ?? i).join(' · ')}
          </span>
        </div>

        <span className={`text-xs font-semibold whitespace-nowrap ${statusTextColor}`}>
          {statusText}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="text-xs font-semibold text-slate-500 mb-1.5">Original bullet</div>
          <p className="text-sm leading-relaxed text-slate-700">{suggestion.original}</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-900">Suggested rewrite</span>
            {hasPlaceholder && !editing && (
              <span className="text-xs font-medium text-amber-700">Fill placeholders</span>
            )}
          </div>

          {editing ? (
            <div className="space-y-2.5">
              <textarea
                rows={3}
                aria-label="Edit suggested bullet rewrite"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="min-h-[36px] rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Save & Apply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(suggestion.rewrite);
                    setEditing(false);
                  }}
                  className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-slate-900">
              {renderHighlightedRewrite(suggestion.rewrite)}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600">
          <span className="font-semibold text-slate-800">Why this helps:</span> {suggestion.reason}
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onStatusChange(suggestion.id, 'accepted')}
            disabled={status === 'accepted'}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              status === 'accepted'
                ? 'bg-emerald-700 text-white'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Accept
          </button>

          <button
            type="button"
            onClick={() => {
              setDraft(suggestion.rewrite);
              setEditing(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>

          {status === 'rejected' ? (
            <button
              type="button"
              onClick={() => onStatusChange(suggestion.id, 'pending')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStatusChange(suggestion.id, 'rejected')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reject
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
