import { useRef, useState } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';

interface UploadDropzoneProps {
  mode: 'photo' | 'signature';
  onFileSelected: (file: File) => void;
  onLoadDemo: () => void;
  loadingDemo?: boolean;
  errorMessage?: string | null;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function UploadDropzone({
  mode,
  onFileSelected,
  onLoadDemo,
  loadingDemo = false,
  errorMessage,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);

    if (!ACCEPTED_TYPES.includes(file.type) && !file.name.match(/\.(jpe?g|png|webp)$/i)) {
      setLocalError('Please upload a JPG, PNG, or WEBP image · कृपया JPG, PNG या WEBP फ़ाइल चुनें।');
      return;
    }

    onFileSelected(file);
  };

  const titleEn =
    mode === 'photo'
      ? 'Upload Passport Photo'
      : 'Upload Signature Photo';
  const titleHi =
    mode === 'photo'
      ? 'पासपोर्ट फोटो अपलोड करें'
      : 'हस्ताक्षर (Signature) की फोटो अपलोड करें';
  const subtitle =
    mode === 'photo'
      ? 'Drag & drop or tap to select JPG, PNG, WEBP · 100% offline in your browser'
      : 'Snap a photo on plain white paper & drop here · सादे कागज़ पर हस्ताक्षर की फोटो चुनें';

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`w-full rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70'
            : 'border-slate-300 bg-slate-50/80 hover:border-blue-500 hover:bg-blue-50/30'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-3">
          <ImagePlus className="w-6 h-6" aria-hidden="true" />
        </div>

        <p className="text-base font-semibold text-slate-900">
          {titleEn}
        </p>
        <p className="text-sm font-medium text-slate-700 mt-0.5">
          {titleHi}
        </p>
        <p className="text-xs text-slate-500 mt-2 max-w-md mx-auto">
          {subtitle}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-700 text-white text-sm font-semibold">
            Select Image · फ़ाइल चुनें
          </span>
          <button
            type="button"
            disabled={loadingDemo}
            onClick={(e) => {
              e.stopPropagation();
              onLoadDemo();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>
              {loadingDemo
                ? 'Loading…'
                : mode === 'photo'
                ? 'Try Demo Photo · डेमो फोटो'
                : 'Try Demo Signature · डेमो हस्ताक्षर'}
            </span>
          </button>
        </div>
      </div>

      {(localError || errorMessage) && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {localError || errorMessage}
        </p>
      )}
    </div>
  );
}
