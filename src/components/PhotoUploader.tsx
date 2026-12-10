import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Trash2, User } from 'lucide-react';
import { processProfilePhotoFile } from '../utils/imageHelper';

interface PhotoUploaderProps {
  photoDataUrl?: string;
  onChange: (dataUrl: string | undefined) => void;
}

export function PhotoUploader({ photoDataUrl, onChange }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setProcessing(true);
    try {
      const processed = await processProfilePhotoFile(file);
      onChange(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt="Profile preview"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full border border-slate-200 object-cover bg-white shrink-0"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white text-slate-400 shrink-0">
              <User className="h-6 w-6" aria-hidden="true" />
            </div>
          )}

          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900">
              Profile Photo <span className="font-normal text-slate-500">(optional)</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Square-cropped automatically for your resume preview and DOCX header.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFile}
            className="sr-only"
          />
          <button
            type="button"
            disabled={processing}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
            {processing ? 'Processing...' : photoDataUrl ? 'Replace Photo' : 'Add Photo'}
          </button>

          {photoDataUrl && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              aria-label="Remove profile photo"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
