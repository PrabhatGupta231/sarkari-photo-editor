import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Crop,
  Eye,
  Move,
  RotateCcw,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  DEMO_SIGNATURE_URL,
  SIGNATURE_KB_PRESETS,
  SIGNATURE_PRESETS,
  resolveDimensionsPx,
} from '../data/presets';
import type {
  CompressionResult,
  DimensionUnit,
  SignatureInkMode,
  SignatureSettings,
} from '../types/editor';
import {
  autoDetectSignatureCrop,
  compressCanvasToTargetKB,
  loadImageFromFile,
  loadImageFromUrl,
  renderSignatureCanvas,
  triggerBlobDownload,
} from '../utils/canvasProcessor';
import { ExportCompressorCard } from './ExportCompressorCard';
import type { EditorTabHandle } from './PassportPhotoTab';
import { SignatureCropModal } from './SignatureCropModal';
import { UploadDropzone } from './UploadDropzone';

const DEFAULT_SIGNATURE_SETTINGS: SignatureSettings = {
  rotation90: 0,
  fineAngle: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  crop: { x: 0, y: 0, w: 1, h: 1 },
  cleanEnabled: true,
  threshold: 168,
  inkStrength: 45,
  inkMode: 'original',
};

export const SignatureCleanerTab = forwardRef<EditorTabHandle>(function SignatureCleanerTab(
  _,
  ref
) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [presetId, setPresetId] = useState<string>(SIGNATURE_PRESETS[0].id);
  const [unit, setUnit] = useState<DimensionUnit>('cm');
  const [dimWidth, setDimWidth] = useState<number>(4.0);
  const [dimHeight, setDimHeight] = useState<number>(2.0);
  const [dpi, setDpi] = useState<number>(200);
  const [targetKB, setTargetKB] = useState<number>(18);

  const [settings, setSettings] = useState<SignatureSettings>(DEFAULT_SIGNATURE_SETTINGS);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);

  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

  const panDragRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    openFilePicker: () => fileInputRef.current?.click(),
  }));

  const activePreset = useMemo(
    () => SIGNATURE_PRESETS.find((p) => p.id === presetId) ?? SIGNATURE_PRESETS[0],
    [presetId]
  );

  const { widthPx, heightPx, widthCm, heightCm } = useMemo(
    () => resolveDimensionsPx(unit, dimWidth, dimHeight, dpi),
    [unit, dimWidth, dimHeight, dpi]
  );

  const handleSelectPreset = (id: string) => {
    const preset = SIGNATURE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    if (!preset.isCustom) {
      setUnit(preset.unit);
      setDimWidth(preset.width);
      setDimHeight(preset.height);
      setDpi(preset.dpi);
      setTargetKB(preset.defaultTargetKB);
    }
  };

  const handleSwapDimensions = () => {
    setPresetId('sig-custom');
    setDimWidth(dimHeight);
    setDimHeight(dimWidth);
  };

  const applyLoadedSignature = (loaded: HTMLImageElement, fileNameBase: string) => {
    const autoCrop = autoDetectSignatureCrop(loaded, DEFAULT_SIGNATURE_SETTINGS.threshold);
    setImage(loaded);
    setSourceFileName(fileNameBase);
    setSettings({
      ...DEFAULT_SIGNATURE_SETTINGS,
      crop: autoCrop,
    });
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    try {
      const loaded = await loadImageFromFile(file);
      applyLoadedSignature(loaded, file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open signature image.');
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setErrorMsg(null);
    try {
      const loaded = await loadImageFromUrl(DEMO_SIGNATURE_URL);
      applyLoadedSignature(loaded, 'demo_signature');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load demo signature.');
    } finally {
      setLoadingDemo(false);
    }
  };

  // Render live canvas synchronously
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    renderSignatureCanvas(
      canvasRef.current,
      image,
      widthPx,
      heightPx,
      settings,
      compareOriginal
    );
  }, [image, widthPx, heightPx, settings, compareOriginal]);

  // Binary-search exact KB compression (always compresses the cleaned export view, not compare peek)
  useEffect(() => {
    if (!image || !canvasRef.current || compareOriginal) {
      if (!image) setCompressionResult(null);
      return;
    }

    let cancelled = false;
    setIsCompressing(true);

    const timer = window.setTimeout(async () => {
      if (!canvasRef.current || cancelled) return;
      try {
        const res = await compressCanvasToTargetKB(canvasRef.current, targetKB);
        if (!cancelled) {
          setCompressionResult(res);
          setIsCompressing(false);
        }
      } catch {
        if (!cancelled) {
          setIsCompressing(false);
        }
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [image, widthPx, heightPx, settings, targetKB, compareOriginal]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!image) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingCanvas(true);
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPanX: settings.panX,
      startPanY: settings.panY,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!panDragRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const scaleX = widthPx / rect.width;
    const scaleY = heightPx / rect.height;

    const dx = (e.clientX - panDragRef.current.startX) * scaleX;
    const dy = (e.clientY - panDragRef.current.startY) * scaleY;

    setSettings((prev) => ({
      ...prev,
      panX: Math.round(panDragRef.current!.startPanX + dx),
      panY: Math.round(panDragRef.current!.startPanY + dy),
    }));
  };

  const handleCanvasPointerUp = () => {
    panDragRef.current = null;
    setIsDraggingCanvas(false);
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!image) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setSettings((prev) => ({
      ...prev,
      zoom: Number(Math.max(0.4, Math.min(3.5, prev.zoom + delta)).toFixed(2)),
    }));
  };

  const handleAutoCrop = () => {
    if (!image) return;
    const detected = autoDetectSignatureCrop(image, settings.threshold);
    setSettings((prev) => ({
      ...prev,
      crop: detected,
      panX: 0,
      panY: 0,
      zoom: 1,
    }));
  };

  const handleDownload = () => {
    if (!compressionResult) return;
    const base = (sourceFileName || 'sarkari_signature')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .slice(0, 28);
    const kbLabel = Math.round(compressionResult.sizeKB);
    const filename = `${base}_${widthPx}x${heightPx}px_${kbLabel}kb.jpg`;
    triggerBlobDownload(compressionResult.blob, filename);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />

      {/* LEFT COLUMN: Signature Preview Stage + Exact KB Compressor */}
      <div className="lg:col-span-5 lg:sticky lg:top-4 space-y-5">
        <section
          aria-label="Signature Live Preview"
          className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Cleaned Signature · साफ़ हस्ताक्षर प्रीव्यू
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {widthPx} × {heightPx} px · {widthCm} × {heightCm} cm
              </p>
            </div>
            {image && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Change · बदलें</span>
              </button>
            )}
          </div>

          {!image ? (
            <UploadDropzone
              mode="signature"
              onFileSelected={handleFile}
              onLoadDemo={handleLoadDemo}
              loadingDemo={loadingDemo}
              errorMessage={errorMsg}
            />
          ) : (
            <div className="space-y-4">
              {/* Interactive Canvas Preview */}
              <div className="canvas-stage-grid rounded-xl p-4 sm:p-6 flex flex-col items-center justify-center border border-slate-200">
                <div
                  className="relative shadow-md ring-1 ring-slate-900/15 bg-white overflow-hidden w-full max-w-[340px]"
                  style={{
                    aspectRatio: `${widthPx} / ${heightPx}`,
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                    onPointerCancel={handleCanvasPointerUp}
                    onWheel={handleCanvasWheel}
                    className={`w-full h-full block touch-none select-none ${
                      isDraggingCanvas ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                  />
                </div>

                <p className="mt-3 text-[11px] text-slate-600 flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>
                    {compareOriginal
                      ? 'Showing uncleaned original paper · मूल फोटो'
                      : 'Drag to center signature · खींचकर सेट करें'}
                  </span>
                </p>
              </div>

              {/* Quick Crop / Auto-Crop / Compare Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCropModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Crop Box · क्रॉप करें</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoCrop}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Auto-Trim</span>
                </button>

                <button
                  type="button"
                  onPointerDown={() => setCompareOriginal(true)}
                  onPointerUp={() => setCompareOriginal(false)}
                  onPointerLeave={() => setCompareOriginal(false)}
                  onPointerCancel={() => setCompareOriginal(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium ml-auto select-none cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hold Original</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Exact KB Compressor & Export */}
        <ExportCompressorCard
          mode="signature"
          hasImage={Boolean(image)}
          targetKB={targetKB}
          kbPresets={SIGNATURE_KB_PRESETS}
          recommendedRange={
            activePreset.isCustom
              ? undefined
              : { minKB: activePreset.minKB, maxKB: activePreset.maxKB }
          }
          widthPx={widthPx}
          heightPx={heightPx}
          widthCm={widthCm}
          heightCm={heightCm}
          result={compressionResult}
          isCompressing={isCompressing}
          onTargetKBChange={setTargetKB}
          onDownload={handleDownload}
        />
      </div>

      {/* RIGHT COLUMN: Paper Cleaner, Rotate/Zoom, Signature Presets */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
        {/* Section 1: Paper-to-White Background Cleaner */}
        <section className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                1. Clean Paper Background · कागज़ को सफ़ेद व स्याही साफ़ करें
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Removes gray camera shadow &amp; paper texture while keeping pen ink razor-sharp
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.cleanEnabled}
              aria-label="Toggle paper background cleaning"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  cleanEnabled: !prev.cleanEnabled,
                }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                settings.cleanEnabled ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.cleanEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.cleanEnabled && (
            <div className="space-y-5 pt-1">
              {/* Threshold Slider */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="sig-threshold" className="font-semibold text-slate-800">
                    White Background Threshold · सफ़ेदी थ्रेशोल्ड
                  </label>
                  <span className="font-mono tabular-nums text-blue-700 font-semibold">
                    {settings.threshold} / 245
                  </span>
                </div>
                <input
                  id="sig-threshold"
                  type="range"
                  min={80}
                  max={245}
                  step={1}
                  value={settings.threshold}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      threshold: parseInt(e.target.value, 10),
                    }))
                  }
                  className="studio-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>Keep light pen strokes</span>
                  <span>Remove heavy shadows</span>
                </div>
              </div>

              {/* Ink Darkness / Sharpness Slider */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="sig-ink-strength" className="font-medium text-slate-700">
                    Ink Crispness &amp; Darkness · स्याही गहराई
                  </label>
                  <span className="font-mono tabular-nums text-slate-600">
                    {settings.inkStrength}%
                  </span>
                </div>
                <input
                  id="sig-ink-strength"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.inkStrength}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      inkStrength: parseInt(e.target.value, 10),
                    }))
                  }
                  className="studio-slider"
                />
              </div>

              {/* Ink Color Tone */}
              <div>
                <p className="text-xs font-medium text-slate-700 mb-2">
                  Ink Tone · स्याही का रंग
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'original', label: 'Original Ink', hi: 'मूल रंग' },
                      { id: 'black', label: 'Pure Black', hi: 'काला पेन' },
                      { id: 'blue', label: 'Deep Blue', hi: 'नीला पेन' },
                    ] as { id: SignatureInkMode; label: string; hi: string }[]
                  ).map((item) => {
                    const active = settings.inkMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({ ...prev, inkMode: item.id }))
                        }
                        className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-xs font-semibold whitespace-nowrap">
                          {item.label}
                        </span>
                        <span
                          className={`block text-[11px] ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.hi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Rotate, Straighten & Zoom */}
        <section className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                2. Rotate, Straighten &amp; Zoom · घुमाएँ व सीधा करें
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fix sideways phone clicks or slightly tilted signatures
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  rotation90: 0,
                  fineAngle: 0,
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                }))
              }
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset · रीसेट
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  rotation90: (prev.rotation90 + 270) % 360,
                }))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Rotate 90° Left · बाएँ</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  rotation90: (prev.rotation90 + 90) % 360,
                }))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>Rotate 90° Right · दाएँ</span>
            </button>
            {image && (
              <button
                type="button"
                onClick={() => setIsCropModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Crop className="w-4 h-4" aria-hidden="true" />
                <span>Adjust Crop · क्रॉप बदलें</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="sig-fine-angle" className="font-medium text-slate-700">
                  Straighten Angle · सीधा कोण
                </label>
                <span className="font-mono tabular-nums text-slate-600">
                  {settings.fineAngle > 0 ? `+${settings.fineAngle}°` : `${settings.fineAngle}°`}
                </span>
              </div>
              <input
                id="sig-fine-angle"
                type="range"
                min={-30}
                max={30}
                step={0.5}
                value={settings.fineAngle}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fineAngle: parseFloat(e.target.value),
                  }))
                }
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="sig-zoom" className="font-medium text-slate-700">
                  Signature Scale · ज़ूम
                </label>
                <span className="font-mono tabular-nums text-slate-600">
                  {Math.round(settings.zoom * 100)}%
                </span>
              </div>
              <input
                id="sig-zoom"
                type="range"
                min={0.4}
                max={3.0}
                step={0.05}
                value={settings.zoom}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    zoom: parseFloat(e.target.value),
                  }))
                }
                className="studio-slider"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Signature Exam Presets & Dimensions */}
        <section className="p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              3. Signature Exam Preset &amp; Size · हस्ताक्षर साइज़ प्रीसेट
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select target portal preset or customize width &amp; height in px or cm
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SIGNATURE_PRESETS.map((preset) => {
              const isSelected = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`text-left p-3.5 min-h-[60px] rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {preset.nameEn}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-blue-700 bg-blue-700'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{preset.nameHi}</p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                    {preset.specNote}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Custom / Editable Dimensions Bar */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Dimensions · लंबाई × चौड़ाई
              </span>

              <div className="flex items-center gap-2">
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                  {(['cm', 'px'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        if (unit === u) return;
                        setPresetId('sig-custom');
                        if (u === 'px') {
                          setDimWidth(widthPx);
                          setDimHeight(heightPx);
                        } else {
                          setDimWidth(widthCm);
                          setDimHeight(heightCm);
                        }
                        setUnit(u);
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        unit === u
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>

                {unit === 'cm' && (
                  <select
                    aria-label="Signature DPI resolution"
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value))}
                    className="px-2.5 py-1.5 text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value={100}>100 DPI</option>
                    <option value={200}>200 DPI</option>
                    <option value={300}>300 DPI</option>
                  </select>
                )}
              </div>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label
                  htmlFor="sig-width-input"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Width · चौड़ाई ({unit})
                </label>
                <input
                  id="sig-width-input"
                  type="number"
                  step={unit === 'cm' ? 0.1 : 1}
                  min={unit === 'cm' ? 0.5 : 40}
                  max={unit === 'cm' ? 20 : 2400}
                  value={dimWidth}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      setPresetId('sig-custom');
                      setDimWidth(v);
                    }
                  }}
                  className="w-full px-3 py-2 min-h-[42px] font-mono text-sm tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <button
                type="button"
                onClick={handleSwapDimensions}
                title="Swap width and height"
                aria-label="Swap width and height"
                className="w-10 h-[42px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <div className="flex-1">
                <label
                  htmlFor="sig-height-input"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Height · ऊँचाई ({unit})
                </label>
                <input
                  id="sig-height-input"
                  type="number"
                  step={unit === 'cm' ? 0.1 : 1}
                  min={unit === 'cm' ? 0.5 : 30}
                  max={unit === 'cm' ? 20 : 2400}
                  value={dimHeight}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      setPresetId('sig-custom');
                      setDimHeight(v);
                    }
                  }}
                  className="w-full px-3 py-2 min-h-[42px] font-mono text-sm tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Interactive Crop Modal */}
      {isCropModalOpen && image && (
        <SignatureCropModal
          image={image}
          initialCrop={settings.crop}
          threshold={settings.threshold}
          onApply={(nextCrop) => {
            setSettings((prev) => ({
              ...prev,
              crop: nextCrop,
              panX: 0,
              panY: 0,
              zoom: 1,
            }));
            setIsCropModalOpen(false);
          }}
          onClose={() => setIsCropModalOpen(false)}
        />
      )}
    </div>
  );
});
