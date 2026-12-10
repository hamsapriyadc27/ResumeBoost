import { Check, MinusCircle } from 'lucide-react';
import type { KeywordMatchResult } from '../types/resume';

interface KeywordChipsProps {
  keywords: KeywordMatchResult;
  hasJobDescription: boolean;
}

export function KeywordChips({ keywords, hasJobDescription }: KeywordChipsProps) {
  const total = keywords.matched.length + keywords.missing.length;

  if (!hasJobDescription || total === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
        <p className="font-medium text-slate-800">No job description skills analyzed</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Add a job description on the Upload or Sections page to compare matched and missing skills.
          Without one, the remaining 75 points are scaled to 100.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Matched Skills
          </span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {keywords.matched.length}
          </span>
        </div>
        {keywords.matched.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No job description skills matched yet.</p>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-slate-800">
            {keywords.matched.join(' · ')}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <MinusCircle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            Missing from Resume
          </span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {keywords.missing.length}
          </span>
        </div>
        {keywords.missing.length === 0 ? (
          <p className="mt-3 text-xs text-emerald-700">
            Every skill detected in the job description is already in your resume.
          </p>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {keywords.missing.join(' · ')}
          </p>
        )}
      </div>
    </div>
  );
}
