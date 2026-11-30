export type EditorTab = 'photo' | 'signature';

export type DimensionUnit = 'cm' | 'px';

export interface ExamPreset {
  id: string;
  nameEn: string;
  nameHi: string;
  specNote: string;
  unit: DimensionUnit;
  width: number;
  height: number;
  dpi: number;
  minKB: number;
  maxKB: number;
  defaultTargetKB: number;
  isCustom?: boolean;
}

export interface PassportPhotoSettings {
  zoom: number; // 1.0 = cover fit, range 0.5 to 3.5
  panX: number; // normalized offset in output canvas pixels
  panY: number;
  brightness: number; // -50 to +50 (0 = neutral)
  contrast: number; // -50 to +50 (0 = neutral)
  showStrip: boolean;
  candidateName: string;
  dopDate: string; // DD-MM-YYYY
  showDopPrefix: boolean;
  uppercaseName: boolean;
  showFaceGuide: boolean;
}

export interface NormalizedCropRect {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

export type SignatureInkMode = 'original' | 'black' | 'blue';

export interface SignatureSettings {
  rotation90: number; // 0, 90, 180, 270
  fineAngle: number; // -30 to +30 degrees
  zoom: number; // 0.4 to 3.5
  panX: number;
  panY: number;
  crop: NormalizedCropRect;
  cleanEnabled: boolean;
  threshold: number; // 80 to 245 (higher removes more gray/paper)
  inkStrength: number; // 0 to 100 (sharpens & darkens ink strokes)
  inkMode: SignatureInkMode;
}

export interface CompressionResult {
  blob: Blob;
  sizeBytes: number;
  sizeKB: number;
  quality: number; // 0.05..0.99
  width: number;
  height: number;
  withinTarget: boolean;
}
