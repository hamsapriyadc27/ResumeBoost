import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileText, ShieldCheck, Upload, X } from 'lucide-react';

interface UploadBoxProps {
  rawText: string;
  onRawTextChange: (text: string) => void;
  onFileSelected: (file: File) => Promise<void>;
  selectedFileName: string | null;
  onClearFile: () => void;
  disabled?: boolean;
}

const MAX_BYTES = 2 * 1024 * 1024;

export function UploadBox({
  rawText,
  onRawTextChange,
  onFileSelected,
  selectedFileName,
  onClearFile,
  disabled = false,
}: UploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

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
    await onFileSelected(file);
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

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-slate-900 mb-2">
          Upload PDF or DOCX resume (max 2 MB)
        </label>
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
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
            dragging
              ? 'border-[#1D4ED8] bg-sky-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
          } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <Upload className="h-5 w-5 text-slate-500" aria-hidden="true" />
          <div className="text-sm font-medium text-slate-800">
            Drop a PDF or DOCX here, or click to browse
          </div>
          <p className="text-xs text-slate-500">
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
          <div className="mt-2.5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs text-slate-800">
            <span className="flex items-center gap-2 truncate">
              <FileText className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span className="truncate font-medium">{selectedFileName}</span>
              <span className="text-emerald-800 font-semibold shrink-0">· Parsed</span>
            </span>
            <button
              type="button"
              onClick={onClearFile}
              aria-label="Clear uploaded file"
              className="ml-2 inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-slate-500 hover:bg-emerald-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {localError && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700">
            {localError}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="resume-paste-textarea" className="text-sm font-semibold text-slate-900">
            Or paste resume text directly
          </label>
          {rawText.trim() && (
            <button
              type="button"
              onClick={() => onRawTextChange('')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Clear text
            </button>
          )}
        </div>
        <textarea
          id="resume-paste-textarea"
          rows={8}
          value={rawText}
          disabled={disabled}
          onChange={(e) => onRawTextChange(e.target.value)}
          placeholder="Paste your resume text here (Contact, Summary, Education, Skills, Experience, Projects)..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-800">Privacy notice:</span> Flagged bullets are
          processed by an AI service for wording rewrites. Names, emails, phone numbers, and links
          are stripped before any AI call, and no resume text is saved in our database. Use a sample
          resume below if you prefer not to upload personal details.
        </p>
      </div>
    </div>
  );
}
