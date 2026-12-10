import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, CheckCircle2, FileText, Loader2, ShieldCheck, X } from 'lucide-react';
import { UploadDropIllustration } from './Illustrations';
import { Badge } from './ui/Badge';

export type UploadZoneStatus = 'idle' | 'dragging' | 'uploading' | 'analyzing' | 'error';

interface UploadBoxProps {
  rawText: string;
  onRawTextChange: (text: string) => void;
  onFileSelected: (file: File) => Promise<void>;
  selectedFileName: string | null;
  onClearFile: () => void;
  disabled?: boolean;
  status?: UploadZoneStatus;
  externalError?: string | null;
}

const MAX_BYTES = 2 * 1024 * 1024;

export function UploadBox({
  rawText,
  onRawTextChange,
  onFileSelected,
  selectedFileName,
  onClearFile,
  disabled = false,
  status,
  externalError = null,
}: UploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploadingLocal, setUploadingLocal] = useState(false);

  const errorText = localError || externalError;
  const activeState: UploadZoneStatus = dragging
    ? 'dragging'
    : status && status !== 'idle'
    ? status
    : uploadingLocal
    ? 'uploading'
    : errorText
    ? 'error'
    : 'idle';

  const validateAndForward = async (file: File) => {
    setLocalError(null);
    const ext = file.name.toLowerCase().split('.').pop();
    if (ext !== 'pdf' && ext !== 'docx') {
      setLocalError('Unsupported file format. Please choose a PDF or DOCX file.');
      return;
    }
    if (file.size === 0) {
      setLocalError('That file appears to be empty.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError('File is larger than the 2 MB limit.');
      return;
    }
    setUploadingLocal(true);
    try {
      await onFileSelected(file);
    } finally {
      setUploadingLocal(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await validateAndForward(file);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await validateAndForward(file);
    }
  };

  const zoneClasses =
    activeState === 'dragging'
      ? 'border-indigo-500 bg-indigo-50/80 dark:border-indigo-400 dark:bg-indigo-950/40'
      : activeState === 'uploading' || activeState === 'analyzing'
      ? 'border-teal-400 bg-teal-50/50 dark:border-teal-700 dark:bg-teal-950/30'
      : activeState === 'error'
      ? 'border-red-400 bg-red-50/50 dark:border-red-700 dark:bg-red-950/20'
      : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500';

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
            Upload PDF or DOCX resume (max 2 MB)
          </label>
          <Badge
            variant={
              activeState === 'error'
                ? 'danger'
                : activeState === 'uploading' || activeState === 'analyzing'
                ? 'teal'
                : activeState === 'dragging'
                ? 'primary'
                : 'neutral'
            }
          >
            {activeState === 'dragging'
              ? 'Drop to upload'
              : activeState === 'uploading'
              ? 'Uploading & parsing...'
              : activeState === 'analyzing'
              ? 'Analyzing...'
              : activeState === 'error'
              ? 'Upload issue'
              : 'Ready'}
          </Badge>
        </div>

        <div
          role="button"
          tabIndex={0}
          aria-label="Upload resume file by clicking or dragging a PDF or DOCX file"
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[160px] flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${zoneClasses} ${
            disabled ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          {activeState === 'uploading' || activeState === 'analyzing' ? (
            <Loader2 className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" aria-hidden="true" />
          ) : activeState === 'error' ? (
            <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" aria-hidden="true" />
          ) : (
            <UploadDropIllustration />
          )}

          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {activeState === 'dragging'
              ? 'Release to parse your resume'
              : activeState === 'uploading'
              ? 'Extracting sections from your file...'
              : activeState === 'analyzing'
              ? 'Running deterministic rules & AI rewrites...'
              : 'Drop a PDF or DOCX here, or click to browse'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selectable text resumes up to 2 MB. No scanned image PDFs.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>

        {selectedFileName && (
          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-slate-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span className="flex items-center gap-2 truncate">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <FileText className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span className="truncate font-semibold">{selectedFileName}</span>
              <span className="text-emerald-800 font-semibold shrink-0 dark:text-emerald-300">
                · Parsed
              </span>
            </span>
            <button
              type="button"
              onClick={onClearFile}
              aria-label="Clear uploaded file"
              className="ml-2 inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-emerald-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {errorText && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
            {errorText}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="resume-paste-textarea"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Or paste resume text directly
          </label>
          {rawText.trim() && (
            <button
              type="button"
              onClick={() => onRawTextChange('')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              Clear text
            </button>
          )}
        </div>
        <textarea
          id="resume-paste-textarea"
          rows={7}
          value={rawText}
          disabled={disabled}
          onChange={(e) => onRawTextChange(e.target.value)}
          placeholder="Paste your resume text here (Contact, Summary, Education, Skills, Experience, Projects)..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-800 dark:text-slate-200">Privacy notice:</span>{' '}
          Flagged bullets are processed by an AI service for wording rewrites. Names, emails, phone
          numbers, and links are stripped before any AI call. Resume data is stored only if a
          logged-in user chooses to save it, and can be deleted at any time—guests are not affected.
        </p>
      </div>
    </div>
  );
}
