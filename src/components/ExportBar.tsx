import { useState } from 'react';
import { AlertCircle, Check, Copy, Download, RefreshCw } from 'lucide-react';

interface ExportBarProps {
  unfilledPlaceholders: string[];
  rescoring: boolean;
  onRescore: () => Promise<boolean>;
  onCopyText: () => string;
  onDownloadDocx: () => Promise<void>;
}

export function ExportBar({
  unfilledPlaceholders,
  rescoring,
  onRescore,
  onCopyText,
  onDownloadDocx,
}: ExportBarProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleCopy = async () => {
    const text = onCopyText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API blocked
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownloadDocx();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-3">
      {unfilledPlaceholders.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <span className="font-semibold">Unfilled placeholders detected:</span> Replace{' '}
            <span className="font-mono font-medium">{unfilledPlaceholders.join(', ')}</span> using
            Edit on the suggestion cards before copying or downloading your final resume.
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Update score & export resume</h3>
          <p className="text-xs text-slate-500">
            Re-scoring checks your accepted edits immediately without calling AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={rescoring}
            onClick={onRescore}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rescoring ? 'animate-spin' : ''}`} aria-hidden="true" />
            {rescoring ? 'Re-scoring...' : 'Re-score'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            disabled={downloading}
            onClick={handleDownload}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {downloading ? 'Preparing DOCX...' : 'Download DOCX'}
          </button>
        </div>
      </div>
    </div>
  );
}
