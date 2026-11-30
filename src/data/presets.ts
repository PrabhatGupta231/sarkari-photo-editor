import type { DimensionUnit, ExamPreset } from '../types/editor';

export const DEMO_PHOTO_URL = '/src/assets/images/demo_passport_portrait_1796044219864.jpg';
export const DEMO_SIGNATURE_URL = '/src/assets/images/demo_handwritten_signature_1796044221763.jpg';

export const PHOTO_PRESETS: ExamPreset[] = [
  {
    id: 'ssc-upsc-railway',
    nameEn: 'SSC / UPSC / Railway',
    nameHi: 'एसएससी / यूपीएससी / रेलवे',
    specNote: '3.5 × 4.5 cm · 20–50 KB',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKB: 20,
    maxKB: 50,
    defaultTargetKB: 45,
  },
  {
    id: 'up-police-upsssc',
    nameEn: 'UP Police / UPSSSC',
    nameHi: 'यूपी पुलिस / यूपीएसएसएससी',
    specNote: '3.5 × 4.5 cm · 20–50 KB',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKB: 20,
    maxKB: 50,
    defaultTargetKB: 45,
  },
  {
    id: 'ibps',
    nameEn: 'IBPS Banking',
    nameHi: 'आईबीपीएस / बैंक परीक्षा',
    specNote: '4.5 × 3.5 cm · 20–50 KB',
    unit: 'cm',
    width: 4.5,
    height: 3.5,
    dpi: 200,
    minKB: 20,
    maxKB: 50,
    defaultTargetKB: 45,
  },
  {
    id: 'custom-photo',
    nameEn: 'Custom Size',
    nameHi: 'कस्टम साइज़ (px / cm)',
    specNote: 'Set custom px or cm',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKB: 10,
    maxKB: 100,
    defaultTargetKB: 50,
    isCustom: true,
  },
];

export const SIGNATURE_PRESETS: ExamPreset[] = [
  {
    id: 'sig-ssc-upsc',
    nameEn: 'SSC / UPSC / Railway',
    nameHi: 'एसएससी / यूपीएससी / रेलवे',
    specNote: '4.0 × 2.0 cm · 10–20 KB',
    unit: 'cm',
    width: 4.0,
    height: 2.0,
    dpi: 200,
    minKB: 10,
    maxKB: 20,
    defaultTargetKB: 18,
  },
  {
    id: 'sig-up-police',
    nameEn: 'UP Police / UPSSSC',
    nameHi: 'यूपी पुलिस / यूपीएसएसएससी',
    specNote: '3.5 × 1.5 cm · 5–20 KB',
    unit: 'cm',
    width: 3.5,
    height: 1.5,
    dpi: 200,
    minKB: 5,
    maxKB: 20,
    defaultTargetKB: 18,
  },
  {
    id: 'sig-ibps',
    nameEn: 'IBPS / SBI Bank',
    nameHi: 'आईबीपीएस / एसबीआई',
    specNote: '140 × 60 px · 10–20 KB',
    unit: 'px',
    width: 140,
    height: 60,
    dpi: 200,
    minKB: 10,
    maxKB: 20,
    defaultTargetKB: 18,
  },
  {
    id: 'sig-custom',
    nameEn: 'Custom Size',
    nameHi: 'कस्टम साइज़ (px / cm)',
    specNote: 'Set custom px or cm',
    unit: 'px',
    width: 300,
    height: 120,
    dpi: 200,
    minKB: 5,
    maxKB: 50,
    defaultTargetKB: 20,
    isCustom: true,
  },
];

export const PHOTO_KB_PRESETS = [20, 30, 45, 50, 100];
export const SIGNATURE_KB_PRESETS = [10, 15, 20, 30, 50];

export function cmToPx(cm: number, dpi = 200): number {
  return Math.max(20, Math.min(2400, Math.round((cm / 2.54) * dpi)));
}

export function pxToCm(px: number, dpi = 200): number {
  return Number(((px * 2.54) / dpi).toFixed(2));
}

export function resolveDimensionsPx(
  unit: DimensionUnit,
  width: number,
  height: number,
  dpi: number
): { widthPx: number; heightPx: number; widthCm: number; heightCm: number } {
  const safeW = Number.isFinite(width) && width > 0 ? width : 3.5;
  const safeH = Number.isFinite(height) && height > 0 ? height : 4.5;
  const safeDpi = Number.isFinite(dpi) && dpi >= 72 ? dpi : 200;

  if (unit === 'cm') {
    const widthPx = cmToPx(safeW, safeDpi);
    const heightPx = cmToPx(safeH, safeDpi);
    return {
      widthPx,
      heightPx,
      widthCm: Number(safeW.toFixed(2)),
      heightCm: Number(safeH.toFixed(2)),
    };
  }

  const widthPx = Math.max(20, Math.min(2400, Math.round(safeW)));
  const heightPx = Math.max(20, Math.min(2400, Math.round(safeH)));
  return {
    widthPx,
    heightPx,
    widthCm: pxToCm(widthPx, safeDpi),
    heightCm: pxToCm(heightPx, safeDpi),
  };
}

export function getTodayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function ddMmYyyyToIso(value: string): string {
  const match = value.trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return '';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function isoToDdMmYyyy(iso: string): string {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return getTodayDDMMYYYY();
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export interface ExamGuideRow {
  exam: string;
  examHi: string;
  photoDim: string;
  photoSize: string;
  sigDim: string;
  sigSize: string;
  dopRequired: string;
}

export const EXAM_GUIDE_ROWS: ExamGuideRow[] = [
  {
    exam: 'SSC (CGL / CHSL / GD / MTS)',
    examHi: 'कर्मचारी चयन आयोग',
    photoDim: '3.5 × 4.5 cm',
    photoSize: '20 – 50 KB',
    sigDim: '4.0 × 2.0 cm',
    sigSize: '10 – 20 KB',
    dopRequired: 'Recommended / Optional',
  },
  {
    exam: 'UPSC (IAS / NDA / CDS)',
    examHi: 'संघ लोक सेवा आयोग',
    photoDim: '350 × 350 to 1000 px',
    photoSize: '20 – 300 KB',
    sigDim: '350 × 150 px',
    sigSize: '20 – 300 KB',
    dopRequired: 'Name & DOP Mandatory',
  },
  {
    exam: 'Railway RRB (NTPC / Group D)',
    examHi: 'भारतीय रेलवे भर्ती बोर्ड',
    photoDim: '3.5 × 4.5 cm',
    photoSize: '30 – 70 KB',
    sigDim: '4.0 × 2.0 cm',
    sigSize: '30 – 70 KB',
    dopRequired: 'Optional (White BG)',
  },
  {
    exam: 'UP Police / UPSSSC PET',
    examHi: 'उ.प्र. पुलिस व अधीनस्थ चयन',
    photoDim: '3.5 × 4.5 cm',
    photoSize: '20 – 50 KB',
    sigDim: '3.5 × 1.5 cm',
    sigSize: '5 – 20 KB',
    dopRequired: 'Optional (Recent Photo)',
  },
  {
    exam: 'IBPS / SBI (PO / Clerk)',
    examHi: 'बैंकिंग कार्मिक चयन संस्थान',
    photoDim: '4.5 × 3.5 cm',
    photoSize: '20 – 50 KB',
    sigDim: '140 × 60 px',
    sigSize: '10 – 20 KB',
    dopRequired: 'No (Plain Background)',
  },
];
