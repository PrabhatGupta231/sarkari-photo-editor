import type {
  CompressionResult,
  NormalizedCropRect,
  PassportPhotoSettings,
  SignatureSettings,
} from '../types/editor';

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file. Please select a valid JPG, PNG, or WEBP file.'));
    };
    img.src = objectUrl;
  });
}

export function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load sample image.'));
    img.src = url;
  });
}

function clampByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return v | 0;
}

/**
 * Applies pixel-accurate brightness and contrast adjustment directly on ImageData
 * so behavior is 100% deterministic across desktop Chrome, Firefox, and iOS Safari.
 */
function applyBrightnessContrast(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  brightness: number,
  contrast: number
): void {
  if (brightness === 0 && contrast === 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Brightness offset in [-127, 127]
  const bOffset = (brightness / 50) * 65;
  // Standard Photoshop-like contrast curve
  const cVal = (contrast / 50) * 100; // -100..100
  const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));

  for (let i = 0; i < data.length; i += 4) {
    const r = cFactor * (data[i] + bOffset - 128) + 128;
    const g = cFactor * (data[i + 1] + bOffset - 128) + 128;
    const b = cFactor * (data[i + 2] + bOffset - 128) + 128;
    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Renders the Passport Photo onto the supplied HTMLCanvasElement at exact pixel dimensions.
 */
export function renderPassportPhotoCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  widthPx: number,
  heightPx: number,
  settings: PassportPhotoSettings
): void {
  const safeW = Math.max(20, Math.round(widthPx));
  const safeH = Math.max(20, Math.round(heightPx));

  if (canvas.width !== safeW) canvas.width = safeW;
  if (canvas.height !== safeH) canvas.height = safeH;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Fill clean white base
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, safeW, safeH);

  // Calculate bottom Name & DOP white strip height
  const stripHeight = settings.showStrip
    ? Math.max(36, Math.round(safeH * 0.21))
    : 0;
  const photoAreaHeight = Math.max(20, safeH - stripHeight);

  // Clip strictly to photo region
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, safeW, photoAreaHeight);
  ctx.clip();

  // Compute baseline "cover" scale for photo region
  const coverScale = Math.max(
    safeW / img.naturalWidth,
    photoAreaHeight / img.naturalHeight
  );
  const effectiveScale = coverScale * Math.max(0.4, settings.zoom);

  const drawW = img.naturalWidth * effectiveScale;
  const drawH = img.naturalHeight * effectiveScale;

  const centerX = safeW / 2 + settings.panX;
  const centerY = photoAreaHeight / 2 + settings.panY;

  ctx.drawImage(img, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
  ctx.restore();

  // Apply brightness & contrast only to the photo area (keeps bottom white strip pure #FFFFFF & ink #000000)
  if (settings.brightness !== 0 || settings.contrast !== 0) {
    applyBrightnessContrast(
      ctx,
      safeW,
      photoAreaHeight,
      settings.brightness,
      settings.contrast
    );
  }

  // Render clean white bottom strip with crisp bold black Name + DOP text
  if (settings.showStrip && stripHeight > 0) {
    const stripY = photoAreaHeight;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, stripY, safeW, stripHeight);

    // Subtle crisp divider line between photo and white slate
    ctx.fillStyle = '#D1D5DB';
    ctx.fillRect(0, stripY, safeW, 1);

    const rawName = settings.candidateName.trim();
    const displayName = settings.uppercaseName ? rawName.toUpperCase() : rawName;
    const rawDate = settings.dopDate.trim();
    const displayDate = rawDate
      ? settings.showDopPrefix
        ? `DOP: ${rawDate}`
        : rawDate
      : '';

    const lines: string[] = [];
    if (displayName) lines.push(displayName);
    if (displayDate) lines.push(displayDate);

    if (lines.length > 0) {
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxTextWidth = safeW * 0.92;
      const fontFamily = '"Plus Jakarta Sans", "Noto Sans Devanagari", Arial, sans-serif';

      if (lines.length === 2) {
        // Two-line layout: Name on top, DOP below
        let nameFontSize = Math.max(10, Math.round(stripHeight * 0.31));
        ctx.font = `700 ${nameFontSize}px ${fontFamily}`;
        while (ctx.measureText(lines[0]).width > maxTextWidth && nameFontSize > 8) {
          nameFontSize -= 1;
          ctx.font = `700 ${nameFontSize}px ${fontFamily}`;
        }
        ctx.fillText(lines[0], safeW / 2, stripY + stripHeight * 0.34, maxTextWidth);

        let dateFontSize = Math.max(9, Math.round(stripHeight * 0.27));
        ctx.font = `700 ${dateFontSize}px ${fontFamily}`;
        while (ctx.measureText(lines[1]).width > maxTextWidth && dateFontSize > 8) {
          dateFontSize -= 1;
          ctx.font = `700 ${dateFontSize}px ${fontFamily}`;
        }
        ctx.fillText(lines[1], safeW / 2, stripY + stripHeight * 0.72, maxTextWidth);
      } else {
        // Single-line centered layout
        let singleFontSize = Math.max(11, Math.round(stripHeight * 0.38));
        ctx.font = `700 ${singleFontSize}px ${fontFamily}`;
        while (ctx.measureText(lines[0]).width > maxTextWidth && singleFontSize > 9) {
          singleFontSize -= 1;
          ctx.font = `700 ${singleFontSize}px ${fontFamily}`;
        }
        ctx.fillText(lines[0], safeW / 2, stripY + stripHeight * 0.52, maxTextWidth);
      }
    }
  }
}

/**
 * Renders the Signature onto the supplied HTMLCanvasElement with crop, rotation,
 * pan/zoom, and smooth anti-aliased paper-to-white threshold cleaning.
 */
export function renderSignatureCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  widthPx: number,
  heightPx: number,
  settings: SignatureSettings,
  bypassCleaner = false
): void {
  const safeW = Math.max(20, Math.round(widthPx));
  const safeH = Math.max(20, Math.round(heightPx));

  if (canvas.width !== safeW) canvas.width = safeW;
  if (canvas.height !== safeH) canvas.height = safeH;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Pure white sheet backdrop
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, safeW, safeH);

  // Source crop coordinates in natural image pixels
  const sx = Math.max(0, Math.round(settings.crop.x * img.naturalWidth));
  const sy = Math.max(0, Math.round(settings.crop.y * img.naturalHeight));
  const sw = Math.max(10, Math.round(settings.crop.w * img.naturalWidth));
  const sh = Math.max(10, Math.round(settings.crop.h * img.naturalHeight));

  const clampedSw = Math.min(sw, img.naturalWidth - sx);
  const clampedSh = Math.min(sh, img.naturalHeight - sy);

  const totalAngleDeg = settings.rotation90 + settings.fineAngle;
  const rad = (totalAngleDeg * Math.PI) / 180;

  // Compute bounding box of the rotated cropped region so initial zoom=1 fits neatly inside frame
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  const rotW = clampedSw * absCos + clampedSh * absSin;
  const rotH = clampedSw * absSin + clampedSh * absCos;

  // Fit inside frame with 6% clean breathing margin
  const containScale = Math.min((safeW * 0.94) / rotW, (safeH * 0.94) / rotH);
  const effectiveScale = containScale * Math.max(0.25, settings.zoom);

  ctx.save();
  ctx.translate(safeW / 2 + settings.panX, safeH / 2 + settings.panY);
  ctx.rotate(rad);
  ctx.scale(effectiveScale, effectiveScale);
  ctx.drawImage(
    img,
    sx,
    sy,
    clampedSw,
    clampedSh,
    -clampedSw / 2,
    -clampedSh / 2,
    clampedSw,
    clampedSh
  );
  ctx.restore();

  // Paper-to-White Threshold Cleaner with smooth anti-aliased edge transition
  if (settings.cleanEnabled && !bypassCleaner) {
    const imageData = ctx.getImageData(0, 0, safeW, safeH);
    const data = imageData.data;

    const threshold = settings.threshold; // 80..245
    const feather = 22; // soft anti-alias knee for crisp non-jagged ink curves
    const lowerCut = Math.max(0, threshold - feather);
    const strength = settings.inkStrength / 100; // 0..1

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Perceptual luminance
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (lum >= threshold) {
        // Pure white paper background
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        continue;
      }

      // Compute ink opacity factor (1 = solid ink, 0 = white paper)
      let inkAlpha = 1;
      if (lum > lowerCut) {
        // Smoothstep transition across feather band keeps curves crisp
        const t = (threshold - lum) / Math.max(1, threshold - lowerCut);
        inkAlpha = t * t * (3 - 2 * t);
      }

      // Darkness boost based on how dark the ink pixel already is
      const darkness = Math.min(1, Math.max(0, (threshold - lum) / Math.max(1, threshold)));
      const darkenCurve = Math.pow(darkness, 1 - strength * 0.55);

      let outR: number;
      let outG: number;
      let outB: number;

      if (settings.inkMode === 'black') {
        const gray = 255 * (1 - darkenCurve * (0.85 + 0.15 * strength));
        outR = gray;
        outG = gray;
        outB = gray;
      } else if (settings.inkMode === 'blue') {
        // Crisp royal/navy ballpoint ink (#0C2D82)
        const targetR = 12;
        const targetG = 45;
        const targetB = 130;
        const mix = darkenCurve * (0.85 + 0.15 * strength);
        outR = 255 - (255 - targetR) * mix;
        outG = 255 - (255 - targetG) * mix;
        outB = 255 - (255 - targetB) * mix;
      } else {
        // Preserve original ink color while deepening contrast & cleaning paper cast
        const boost = 1 - strength * 0.45;
        outR = r * boost;
        outG = g * boost;
        outB = b * boost;
      }

      // Blend cleanly against pure white using anti-aliased inkAlpha
      data[i] = clampByte(255 - (255 - outR) * inkAlpha);
      data[i + 1] = clampByte(255 - (255 - outG) * inkAlpha);
      data[i + 2] = clampByte(255 - (255 - outB) * inkAlpha);
    }

    ctx.putImageData(imageData, 0, 0);
  }
}

/**
 * Automatically detects the ink bounding box inside a signature image
 * (ignoring outer desk border margins if the inner region is mostly bright paper)
 * and returns a clean padded NormalizedCropRect.
 */
export function autoDetectSignatureCrop(
  img: HTMLImageElement,
  threshold: number
): NormalizedCropRect {
  const sampleMax = 420;
  const scale = Math.min(1, sampleMax / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(20, Math.round(img.naturalWidth * scale));
  const h = Math.max(20, Math.round(img.naturalHeight * scale));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = w;
  tempCanvas.height = h;
  const ctx = tempCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { x: 0, y: 0, w: 1, h: 1 };

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  // Step 1: Trim outer dark desk border (like wooden table around white paper)
  // Scan inward from each edge until we hit mostly light paper pixels
  const isLightPaper = (x: number, y: number): boolean => {
    const idx = (y * w + x) * 4;
    const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    return lum >= Math.min(threshold, 155);
  };

  let paperLeft = 0;
  let paperRight = w - 1;
  let paperTop = 0;
  let paperBottom = h - 1;

  // Check if outer edges are dark (desk surface); if so, step inside to the white paper
  const edgeTrimLimitX = Math.floor(w * 0.14);
  const edgeTrimLimitY = Math.floor(h * 0.14);

  while (paperLeft < edgeTrimLimitX) {
    let lightCount = 0;
    for (let y = Math.floor(h * 0.2); y < Math.floor(h * 0.8); y += 2) {
      if (isLightPaper(paperLeft, y)) lightCount++;
    }
    if (lightCount > h * 0.2) break;
    paperLeft++;
  }

  while (paperRight > w - 1 - edgeTrimLimitX) {
    let lightCount = 0;
    for (let y = Math.floor(h * 0.2); y < Math.floor(h * 0.8); y += 2) {
      if (isLightPaper(paperRight, y)) lightCount++;
    }
    if (lightCount > h * 0.2) break;
    paperRight--;
  }

  while (paperTop < edgeTrimLimitY) {
    let lightCount = 0;
    for (let x = Math.floor(w * 0.2); x < Math.floor(w * 0.8); x += 2) {
      if (isLightPaper(x, paperTop)) lightCount++;
    }
    if (lightCount > w * 0.2) break;
    paperTop++;
  }

  while (paperBottom > h - 1 - edgeTrimLimitY) {
    let lightCount = 0;
    for (let x = Math.floor(w * 0.2); x < Math.floor(w * 0.8); x += 2) {
      if (isLightPaper(x, paperBottom)) lightCount++;
    }
    if (lightCount > w * 0.2) break;
    paperBottom--;
  }

  // Add slight inset past the paper edge shadow
  const insetX = Math.max(4, Math.round(w * 0.03));
  const insetY = Math.max(4, Math.round(h * 0.04));
  const scanLeft = Math.min(w - 10, paperLeft + insetX);
  const scanRight = Math.max(scanLeft + 10, paperRight - insetX);
  const scanTop = Math.min(h - 10, paperTop + insetY);
  const scanBottom = Math.max(scanTop + 10, paperBottom - insetY);

  // Step 2: Detect ink pixels inside the paper area
  // Use slightly stricter ink threshold so subtle paper shadow doesn't count as ink
  const inkCutoff = Math.min(135, threshold - 20);
  let minX = scanRight;
  let maxX = scanLeft;
  let minY = scanBottom;
  let maxY = scanTop;
  let foundInk = false;

  for (let y = scanTop; y <= scanBottom; y++) {
    for (let x = scanLeft; x <= scanRight; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < inkCutoff) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInk = true;
      }
    }
  }

  if (!foundInk || maxX - minX < 10 || maxY - minY < 6) {
    return { x: 0.05, y: 0.1, w: 0.9, h: 0.8 };
  }

  // Add generous comfortable whitespace padding around signature ink
  const inkW = maxX - minX;
  const inkH = maxY - minY;
  const padX = Math.max(10, Math.round(inkW * 0.12));
  const padY = Math.max(10, Math.round(inkH * 0.24));

  const x1 = Math.max(paperLeft, minX - padX);
  const y1 = Math.max(paperTop, minY - padY);
  const x2 = Math.min(paperRight, maxX + padX);
  const y2 = Math.min(paperBottom, maxY + padY);

  return {
    x: Math.max(0, x1 / w),
    y: Math.max(0, y1 / h),
    w: Math.min(1, Math.max(0.1, (x2 - x1) / w)),
    h: Math.min(1, Math.max(0.1, (y2 - y1) / h)),
  };
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas JPEG encoding failed.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Exact KB Target Compressor using a binary-search JPEG quality loop on HTML5 Canvas.
 * Finds the highest JPEG quality whose exact byte length is strictly <= targetKB * 1024.
 */
export async function compressCanvasToTargetKB(
  canvas: HTMLCanvasElement,
  targetKB: number
): Promise<CompressionResult> {
  const safeTargetKB = Math.max(2, Math.min(2000, targetKB));
  const targetBytes = Math.floor(safeTargetKB * 1024);

  // Fast check at maximum practical quality (0.98)
  const highQuality = 0.98;
  const highBlob = await canvasToJpegBlob(canvas, highQuality);
  if (highBlob.size <= targetBytes) {
    return {
      blob: highBlob,
      sizeBytes: highBlob.size,
      sizeKB: highBlob.size / 1024,
      quality: highQuality,
      width: canvas.width,
      height: canvas.height,
      withinTarget: true,
    };
  }

  // Check lower bound quality (0.05)
  const lowQuality = 0.05;
  const lowBlob = await canvasToJpegBlob(canvas, lowQuality);
  if (lowBlob.size > targetBytes) {
    // Even minimum JPEG quality exceeds targetBytes at current resolution
    return {
      blob: lowBlob,
      sizeBytes: lowBlob.size,
      sizeKB: lowBlob.size / 1024,
      quality: lowQuality,
      width: canvas.width,
      height: canvas.height,
      withinTarget: false,
    };
  }

  // Binary search over [0.05, 0.98] for highest quality strictly <= targetBytes
  let low = lowQuality;
  let high = highQuality;
  let bestBlob = lowBlob;
  let bestQuality = lowQuality;

  for (let iter = 0; iter < 11; iter++) {
    const mid = (low + high) / 2;
    const midBlob = await canvasToJpegBlob(canvas, mid);

    if (midBlob.size <= targetBytes) {
      bestBlob = midBlob;
      bestQuality = mid;
      low = mid;
    } else {
      high = mid;
    }

    if (high - low < 0.005) break;
  }

  return {
    blob: bestBlob,
    sizeBytes: bestBlob.size,
    sizeKB: bestBlob.size / 1024,
    quality: bestQuality,
    width: canvas.width,
    height: canvas.height,
    withinTarget: bestBlob.size <= targetBytes,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
