import { useRef, useState } from 'react';
import { Check, Crop, RotateCcw, Sparkles, X } from 'lucide-react';
import type { NormalizedCropRect } from '../types/editor';
import { autoDetectSignatureCrop } from '../utils/canvasProcessor';

interface SignatureCropModalProps {
  image: HTMLImageElement;
  initialCrop: NormalizedCropRect;
  threshold: number;
  onApply: (crop: NormalizedCropRect) => void;
  onClose: () => void;
}

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export function SignatureCropModal({
  image,
  initialCrop,
  threshold,
  onApply,
  onClose,
}: SignatureCropModalProps) {
  const [crop, setCrop] = useState<NormalizedCropRect>(initialCrop);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: NormalizedCropRect;
  } | null>(null);

  const aspectRatio = image.naturalWidth / Math.max(1, image.naturalHeight);

  const handlePointerDown = (mode: DragMode, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - dragRef.current.startX) / rect.width;
    const dy = (e.clientY - dragRef.current.startY) / rect.height;
    const sc = dragRef.current.startCrop;
    const minSize = 0.08;

    let { x, y, w, h } = sc;

    if (dragRef.current.mode === 'move') {
      x = Math.max(0, Math.min(1 - w, sc.x + dx));
      y = Math.max(0, Math.min(1 - h, sc.y + dy));
    } else if (dragRef.current.mode === 'nw') {
      const nextX = Math.max(0, Math.min(sc.x + sc.w - minSize, sc.x + dx));
      const nextY = Math.max(0, Math.min(sc.y + sc.h - minSize, sc.y + dy));
      w = sc.x + sc.w - nextX;
      h = sc.y + sc.h - nextY;
      x = nextX;
      y = nextY;
    } else if (dragRef.current.mode === 'ne') {
      const nextY = Math.max(0, Math.min(sc.y + sc.h - minSize, sc.y + dy));
      w = Math.max(minSize, Math.min(1 - sc.x, sc.w + dx));
      h = sc.y + sc.h - nextY;
      y = nextY;
    } else if (dragRef.current.mode === 'sw') {
      const nextX = Math.max(0, Math.min(sc.x + sc.w - minSize, sc.x + dx));
      w = sc.x + sc.w - nextX;
      h = Math.max(minSize, Math.min(1 - sc.y, sc.h + dy));
      x = nextX;
    } else if (dragRef.current.mode === 'se') {
      w = Math.max(minSize, Math.min(1 - sc.x, sc.w + dx));
      h = Math.max(minSize, Math.min(1 - sc.y, sc.h + dy));
    }

    setCrop({ x, y, w, h });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleAutoDetect = () => {
    const detected = autoDetectSignatureCrop(image, threshold);
    setCrop(detected);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Crop className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
            <div>
              <h3 id="crop-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
                Crop Signature Area · हस्ताक्षर का हिस्सा चुनें
              </h3>
              <p className="text-xs text-slate-500">
                Drag corners or move box to trim desk &amp; extra paper margins
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crop dialog"
            className="w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Crop Stage */}
        <div className="p-4 sm:p-6 bg-slate-900/95 flex items-center justify-center overflow-auto">
          <div
            ref={stageRef}
            className="relative select-none touch-none max-w-full"
            style={{
              width: aspectRatio >= 1 ? 'min(100%, 540px)' : 'auto',
              height: aspectRatio < 1 ? 'min(52vh, 420px)' : 'auto',
              aspectRatio: `${image.naturalWidth} / ${image.naturalHeight}`,
            }}
          >
            <img
              src={image.src}
              alt="Full signature photo for cropping"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain block pointer-events-none select-none"
            />

            {/* Darkened outer mask regions */}
            <div
              className="absolute inset-x-0 top-0 bg-slate-950/60 pointer-events-none"
              style={{ height: `${crop.y * 100}%` }}
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-slate-950/60 pointer-events-none"
              style={{ height: `${(1 - crop.y - crop.h) * 100}%` }}
            />
            <div
              className="absolute left-0 bg-slate-950/60 pointer-events-none"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${crop.x * 100}%`,
              }}
            />
            <div
              className="absolute right-0 bg-slate-950/60 pointer-events-none"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${(1 - crop.x - crop.w) * 100}%`,
              }}
            />

            {/* Draggable Crop Box */}
            <div
              onPointerDown={(e) => handlePointerDown('move', e)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute border-2 border-blue-400 cursor-move"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
            >
              {/* Rule-of-thirds subtle grid */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* 4 large touch-friendly corner handles */}
              {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                const posClass =
                  corner === 'nw'
                    ? '-top-3 -left-3 cursor-nwse-resize'
                    : corner === 'ne'
                    ? '-top-3 -right-3 cursor-nesw-resize'
                    : corner === 'sw'
                    ? '-bottom-3 -left-3 cursor-nesw-resize'
                    : '-bottom-3 -right-3 cursor-nwse-resize';
                return (
                  <div
                    key={corner}
                    onPointerDown={(e) => handlePointerDown(corner, e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`absolute w-7 h-7 flex items-center justify-center ${posClass}`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600 shadow" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoDetect}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Auto-Detect · ऑटो क्रॉप</span>
            </button>
            <button
              type="button"
              onClick={() => setCrop({ x: 0, y: 0, w: 1, h: 1 })}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Full</span>
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onApply(crop)}
              className="inline-flex items-center gap-1.5 px-5 py-2 min-h-[40px] rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Apply Crop · क्रॉप करें</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
