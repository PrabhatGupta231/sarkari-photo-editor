import { AlertTriangle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import type { CompressionResult } from '../types/editor';

interface ExportCompressorCardProps {
  mode: 'photo' | 'signature';
  hasImage: boolean;
  targetKB: number;
  kbPresets: number[];
  recommendedRange?: { minKB: number; maxKB: number };
  widthPx: number;
  heightPx: number;
  widthCm: number;
  heightCm: number;
  result: CompressionResult | null;
  isCompressing: boolean;
  onTargetKBChange: (kb: number) => void;
  onDownload: () => void;
}

export function ExportCompressorCard({
  mode,
  hasImage,
  targetKB,
  kbPresets,
  recommendedRange,
  widthPx,
  heightPx,
  widthCm,
  heightCm,
  result,
  isCompressing,
  onTargetKBChange,
  onDownload,
}: ExportCompressorCardProps) {
  const belowRecommendedMin =
    result &&
    recommendedRange &&
    result.withinTarget &&
    result.sizeKB < recommendedRange.minKB;

  return (
    <section
      aria-label="Exact KB Compressor and Export"
      className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Exact KB Compressor &amp; Export
          </h2>
          <p className="text-xs text-slate-500">
            सटीक KB साइज कंप्रेसर व डाउनलोड
          </p>
        </div>
        {recommendedRange && (
          <p className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Exam limit: {recommendedRange.minKB}–{recommendedRange.maxKB} KB
          </p>
        )}
      </div>

      {/* Target KB Presets + Custom Input */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`target-kb-${mode}`}
            className="text-xs font-medium text-slate-700"
          >
            Target Max Size · अधिकतम साइज (KB)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={`target-kb-${mode}`}
              type="number"
              min={5}
              max={1000}
              step={1}
              value={targetKB}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) {
                  onTargetKBChange(Math.max(5, Math.min(1000, parsed)));
                }
              }}
              className="w-20 px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
            <span className="text-xs font-mono font-medium text-slate-600">KB</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {kbPresets.map((kb) => {
            const active = targetKB === kb;
            return (
              <button
                key={kb}
                type="button"
                onClick={() => onTargetKBChange(kb)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-mono font-medium tabular-nums rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                ≤ {kb} KB
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Output Readout Grid */}
      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
        <div>
          <p className="text-[11px] text-slate-500">Dimensions · पिक्सल</p>
          <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {widthPx} × {heightPx} px
          </p>
          <p className="text-[11px] font-mono tabular-nums text-slate-500">
            {widthCm} × {heightCm} cm
          </p>
        </div>

        <div>
          <p className="text-[11px] text-slate-500">Output Size · साइज</p>
          {hasImage ? (
            isCompressing ? (
              <p className="text-sm font-mono text-slate-500 mt-0.5 flex items-center gap-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Sizing…</span>
              </p>
            ) : result ? (
              <>
                <p
                  className={`text-sm font-mono font-semibold tabular-nums mt-0.5 ${
                    result.withinTarget ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {result.sizeKB.toFixed(1)} KB
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500">
                  {result.sizeBytes.toLocaleString()} bytes
                </p>
              </>
            ) : (
              <p className="text-sm font-mono text-slate-400 mt-0.5">—</p>
            )
          ) : (
            <p className="text-sm font-mono text-slate-400 mt-0.5">No image</p>
          )}
        </div>

        <div>
          <p className="text-[11px] text-slate-500">JPEG Quality</p>
          <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {hasImage && result ? `${Math.round(result.quality * 100)}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-500">Binary search</p>
        </div>
      </div>

      {/* Explicit semantic status message (text + icon, never hue-only) */}
      {hasImage && result && !isCompressing && (
        <div
          className={`flex items-start gap-2 text-xs rounded-lg px-3 py-2 border ${
            result.withinTarget
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {result.withinTarget ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            {result.withinTarget ? (
              <p>
                <strong>Ready ({result.sizeKB.toFixed(1)} KB ≤ {targetKB} KB)</strong>
                {belowRecommendedMin
                  ? ` · Clean simple image compressed naturally below ${recommendedRange?.minKB} KB (highest quality kept).`
                  : ' · फॉर्म अपलोड के लिए तैयार है।'}
              </p>
            ) : (
              <p>
                <strong>Minimum possible at {widthPx}×{heightPx} px is {result.sizeKB.toFixed(1)} KB.</strong>{' '}
                Increase Target KB or reduce custom pixel dimensions to fit ≤ {targetKB} KB.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Primary Download CTA */}
      <button
        type="button"
        disabled={!hasImage || !result || isCompressing}
        onClick={onDownload}
        className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {mode === 'photo'
            ? 'Download JPG Photo · फोटो डाउनलोड करें'
            : 'Download JPG Signature · हस्ताक्षर डाउनलोड करें'}
        </span>
      </button>
    </section>
  );
}
