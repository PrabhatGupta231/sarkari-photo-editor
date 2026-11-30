import { useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Eye,
  EyeOff,
  Move,
  RotateCcw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEMO_PHOTO_URL,
  PHOTO_KB_PRESETS,
  PHOTO_PRESETS,
  ddMmYyyyToIso,
  getTodayDDMMYYYY,
  isoToDdMmYyyy,
  resolveDimensionsPx,
} from '../data/presets';
import type {
  CompressionResult,
  DimensionUnit,
  PassportPhotoSettings,
} from '../types/editor';
import {
  compressCanvasToTargetKB,
  loadImageFromFile,
  loadImageFromUrl,
  renderPassportPhotoCanvas,
  triggerBlobDownload,
} from '../utils/canvasProcessor';
import { ExportCompressorCard } from './ExportCompressorCard';
import { UploadDropzone } from './UploadDropzone';

export interface EditorTabHandle {
  openFilePicker: () => void;
}

const DEFAULT_PHOTO_SETTINGS: PassportPhotoSettings = {
  zoom: 1,
  panX: 0,
  panY: 0,
  brightness: 0,
  contrast: 0,
  showStrip: true,
  candidateName: 'RAHUL SHARMA',
  dopDate: getTodayDDMMYYYY(),
  showDopPrefix: true,
  uppercaseName: true,
  showFaceGuide: false,
};

export const PassportPhotoTab = forwardRef<EditorTabHandle>(function PassportPhotoTab(_, ref) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [presetId, setPresetId] = useState<string>(PHOTO_PRESETS[0].id);
  const [unit, setUnit] = useState<DimensionUnit>('cm');
  const [dimWidth, setDimWidth] = useState<number>(3.5);
  const [dimHeight, setDimHeight] = useState<number>(4.5);
  const [dpi, setDpi] = useState<number>(200);
  const [targetKB, setTargetKB] = useState<number>(45);

  const [settings, setSettings] = useState<PassportPhotoSettings>(DEFAULT_PHOTO_SETTINGS);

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
    () => PHOTO_PRESETS.find((p) => p.id === presetId) ?? PHOTO_PRESETS[0],
    [presetId]
  );

  const { widthPx, heightPx, widthCm, heightCm } = useMemo(
    () => resolveDimensionsPx(unit, dimWidth, dimHeight, dpi),
    [unit, dimWidth, dimHeight, dpi]
  );

  const handleSelectPreset = (id: string) => {
    const preset = PHOTO_PRESETS.find((p) => p.id === id);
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
    setPresetId('custom-photo');
    setDimWidth(dimHeight);
    setDimHeight(dimWidth);
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    try {
      const loaded = await loadImageFromFile(file);
      setImage(loaded);
      setSourceFileName(file.name.replace(/\.[^.]+$/, ''));
      setSettings((prev) => ({
        ...prev,
        zoom: 1,
        panX: 0,
        panY: 0,
        brightness: 0,
        contrast: 0,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open image.');
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setErrorMsg(null);
    try {
      const loaded = await loadImageFromUrl(DEMO_PHOTO_URL);
      setImage(loaded);
      setSourceFileName('demo_passport');
      setSettings((prev) => ({
        ...prev,
        zoom: 1,
        panX: 0,
        panY: 0,
        brightness: 0,
        contrast: 0,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load demo photo.');
    } finally {
      setLoadingDemo(false);
    }
  };

  // Render live canvas synchronously whenever image, dimensions, or settings change
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    renderPassportPhotoCanvas(canvasRef.current, image, widthPx, heightPx, settings);
  }, [image, widthPx, heightPx, settings]);

  // Debounced exact-KB binary search compression loop
  useEffect(() => {
    if (!image || !canvasRef.current) {
      setCompressionResult(null);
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
  }, [image, widthPx, heightPx, settings, targetKB]);

  // Pointer drag pan inside fixed frame (scaled cleanly from CSS display px -> real canvas px)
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
      zoom: Number(Math.max(0.5, Math.min(3.5, prev.zoom + delta)).toFixed(2)),
    }));
  };

  const handleDownload = () => {
    if (!compressionResult) return;
    const base = (sourceFileName || 'sarkari_photo')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .slice(0, 28);
    const kbLabel = Math.round(compressionResult.sizeKB);
    const filename = `${base}_${widthPx}x${heightPx}px_${kbLabel}kb.jpg`;
    triggerBlobDownload(compressionResult.blob, filename);
  };

  const aspect = widthPx / Math.max(1, heightPx);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Hidden quick upload input for header button or Change Photo button */}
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

      {/* LEFT COLUMN: Live Interactive Preview Stage + Exact KB Compressor & Export */}
      <div className="lg:col-span-5 lg:sticky lg:top-4 space-y-5">
        <section
          aria-label="Passport Photo Preview"
          className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Live Photo Frame · लाइव फोटो प्रीव्यू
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
              mode="photo"
              onFileSelected={handleFile}
              onLoadDemo={handleLoadDemo}
              loadingDemo={loadingDemo}
              errorMessage={errorMsg}
            />
          ) : (
            <div className="space-y-4">
              {/* Interactive Canvas Stage */}
              <div className="canvas-stage-grid rounded-xl p-4 sm:p-6 flex flex-col items-center justify-center border border-slate-200">
                <div
                  className="relative shadow-md ring-1 ring-slate-900/15 bg-white overflow-hidden"
                  style={{
                    width: aspect >= 1 ? 'min(100%, 300px)' : 'min(100%, 248px)',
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

                  {/* Optional Face Alignment Guide Overlay (Preview Only, Never Exported) */}
                  {settings.showFaceGuide && (
                    <svg
                      viewBox="0 0 100 128"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="absolute inset-0 w-full pointer-events-none"
                      style={{ height: settings.showStrip ? '79%' : '100%' }}
                    >
                      <ellipse
                        cx="50"
                        cy="48"
                        rx="27"
                        ry="34"
                        fill="none"
                        stroke="#1d4ed8"
                        strokeWidth="0.9"
                        strokeDasharray="3 2.5"
                      />
                      <line
                        x1="12"
                        y1="44"
                        x2="88"
                        y2="44"
                        stroke="#1d4ed8"
                        strokeWidth="0.6"
                        strokeDasharray="2 2"
                        opacity="0.7"
                      />
                      <line
                        x1="50"
                        y1="8"
                        x2="50"
                        y2="118"
                        stroke="#1d4ed8"
                        strokeWidth="0.5"
                        strokeDasharray="2 2"
                        opacity="0.5"
                      />
                    </svg>
                  )}
                </div>

                <p className="mt-3 text-[11px] text-slate-600 flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>Drag photo to position inside frame · फोटो खींचकर सेट करें</span>
                </p>
              </div>

              {/* Zoom & Quick Alignment Toolbar */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        zoom: Number(Math.max(0.5, prev.zoom - 0.1).toFixed(2)),
                      }))
                    }
                    className="w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>

                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">Zoom · ज़ूम</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {Math.round(settings.zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Photo zoom"
                      min={0.5}
                      max={3.5}
                      step={0.02}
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

                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        zoom: Number(Math.min(3.5, prev.zoom + 0.1).toFixed(2)),
                      }))
                    }
                    className="w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        showFaceGuide: !prev.showFaceGuide,
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      settings.showFaceGuide
                        ? 'bg-blue-50 border-blue-300 text-blue-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {settings.showFaceGuide ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>Face Guide · गाइड</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        zoom: 1,
                        panX: 0,
                        panY: 0,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Center Photo · रीसेट</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Exact KB Compressor & Export */}
        <ExportCompressorCard
          mode="photo"
          hasImage={Boolean(image)}
          targetKB={targetKB}
          kbPresets={PHOTO_KB_PRESETS}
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

      {/* RIGHT COLUMN: Exam Presets, Name & DOP Strip, Brightness & Contrast */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
        {/* Section 1: Exam Presets & Dimensions */}
        <section className="p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              1. Exam Preset &amp; Photo Size · परीक्षा प्रीसेट और साइज़
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose an Indian exam standard or enter custom pixels / centimeters
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PHOTO_PRESETS.map((preset) => {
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
                {/* Unit Segmented Control */}
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                  {(['cm', 'px'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        if (unit === u) return;
                        setPresetId('custom-photo');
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
                    aria-label="DPI resolution"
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
                  htmlFor="photo-width-input"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Width · चौड़ाई ({unit})
                </label>
                <input
                  id="photo-width-input"
                  type="number"
                  step={unit === 'cm' ? 0.1 : 1}
                  min={unit === 'cm' ? 0.5 : 40}
                  max={unit === 'cm' ? 20 : 2400}
                  value={dimWidth}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      setPresetId('custom-photo');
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
                  htmlFor="photo-height-input"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Height · ऊँचाई ({unit})
                </label>
                <input
                  id="photo-height-input"
                  type="number"
                  step={unit === 'cm' ? 0.1 : 1}
                  min={unit === 'cm' ? 0.5 : 40}
                  max={unit === 'cm' ? 20 : 2400}
                  value={dimHeight}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      setPresetId('custom-photo');
                      setDimHeight(v);
                    }
                  }}
                  className="w-full px-3 py-2 min-h-[42px] font-mono text-sm tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Optional Name & Date of Photo (DOP) White Strip */}
        <section className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                2. Name &amp; Date of Photo Strip · नाम व दिनांक पट्टी
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Clean white bottom strip with bold black Candidate Name &amp; DOP (DD-MM-YYYY)
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.showStrip}
              aria-label="Toggle Name and Date strip"
              onClick={() =>
                setSettings((prev) => ({ ...prev, showStrip: !prev.showStrip }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                settings.showStrip ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.showStrip ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.showStrip && (
            <div className="space-y-4 pt-1">
              {/* Candidate Name */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="candidate-name"
                    className="text-xs font-medium text-slate-700"
                  >
                    Candidate Name · अभ्यर्थी का नाम
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.uppercaseName}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          uppercaseName: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span>ALL CAPS</span>
                  </label>
                </div>
                <input
                  id="candidate-name"
                  type="text"
                  maxLength={40}
                  placeholder="e.g. RAHUL SHARMA"
                  value={settings.candidateName}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      candidateName: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              {/* Date of Photo (DOP) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="dop-date-text"
                    className="text-xs font-medium text-slate-700"
                  >
                    Date of Photo (DOP) · फोटो खींचने की तारीख (DD-MM-YYYY)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.showDopPrefix}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          showDopPrefix: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span>Prefix &ldquo;DOP:&rdquo;</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="dop-date-text"
                    type="text"
                    maxLength={14}
                    placeholder="DD-MM-YYYY"
                    value={settings.dopDate}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        dopDate: e.target.value,
                      }))
                    }
                    className="flex-1 px-3.5 py-2.5 min-h-[44px] font-mono text-sm tabular-nums font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
                  />

                  {/* Native calendar picker button synced to DD-MM-YYYY */}
                  <label className="relative inline-flex items-center justify-center w-11 h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shrink-0 cursor-pointer">
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    <span className="sr-only">Pick date from calendar</span>
                    <input
                      type="date"
                      value={ddMmYyyyToIso(settings.dopDate)}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSettings((prev) => ({
                            ...prev,
                            dopDate: isoToDdMmYyyy(e.target.value),
                          }));
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        dopDate: getTodayDDMMYYYY(),
                      }))
                    }
                    className="px-3 py-2 min-h-[44px] text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Today · आज
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Brightness & Contrast Adjustments */}
        <section className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                3. Light &amp; Clarity · चमक और कंट्रास्ट
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Brighten dim indoor photos without washing out the Name/DOP strip
              </p>
            </div>
            {(settings.brightness !== 0 || settings.contrast !== 0) && (
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    brightness: 0,
                    contrast: 0,
                  }))
                }
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset · रीसेट
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="photo-brightness" className="font-medium text-slate-700">
                  Brightness · चमक
                </label>
                <span className="font-mono tabular-nums text-slate-600">
                  {settings.brightness > 0 ? `+${settings.brightness}` : settings.brightness}
                </span>
              </div>
              <input
                id="photo-brightness"
                type="range"
                min={-50}
                max={50}
                step={1}
                value={settings.brightness}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    brightness: parseInt(e.target.value, 10),
                  }))
                }
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="photo-contrast" className="font-medium text-slate-700">
                  Contrast · कंट्रास्ट
                </label>
                <span className="font-mono tabular-nums text-slate-600">
                  {settings.contrast > 0 ? `+${settings.contrast}` : settings.contrast}
                </span>
              </div>
              <input
                id="photo-contrast"
                type="range"
                min={-50}
                max={50}
                step={1}
                value={settings.contrast}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contrast: parseInt(e.target.value, 10),
                  }))
                }
                className="studio-slider"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
});
