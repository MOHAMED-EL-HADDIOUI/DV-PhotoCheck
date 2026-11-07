/**
 * Shared, UI-agnostic types for the photo-validation engine.
 *
 * Every measurement in this application is either derived deterministically
 * from file/image data, produced by a local MediaPipe model, or explicitly
 * reported by the user. Confidence is deliberately optional: it is only shown
 * when the model or inspection method supplies a meaningful value.
 */

export type ValidationStatus = "pass" | "fail" | "review";

export type RuleCategory =
  | "technical"
  | "face"
  | "composition"
  | "expression"
  | "background"
  | "quality"
  | "accessories"
  | "confirmation";

export type VerificationMethod = "automated" | "user-confirmed";

export type OverallStatus = "passed" | "corrections" | "manual-review";

export interface CheckConfidence {
  /** A model or measurement confidence in the range 0–1. */
  value: number;
  method: string;
}

export interface ValidationCheck {
  id: string;
  title: string;
  /** A concise statement of the official requirement. */
  requirement: string;
  category: RuleCategory;
  verification: VerificationMethod;
  status: ValidationStatus;
  /** Human-readable measured value, including its unit. */
  measured?: string;
  /** Human-readable expected value, including its unit. */
  expected?: string;
  confidence?: CheckConfidence;
  /** What the evidence means. Never claim more than was measured. */
  explanation: string;
  /** A practical correction for a failed or unconfirmed rule. */
  correction: string;
  /** The tool, model, or source of the evidence. */
  method: string;
  /** Set when an automated rule blocks final technical export. */
  blocksExport?: boolean;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface NormalizedBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FacialMeasurements {
  faceCount: number;
  faceBox: NormalizedBox | null;
  headBox: NormalizedBox | null;
  headTopY: number | null;
  chinY: number | null;
  eyeLineY: number | null;
  eyeLineAngleDeg: number | null;
  yawDeg: number | null;
  pitchDeg: number | null;
  headHeightPercent: number | null;
  eyeHeightPercent: number | null;
  horizontalOffsetPercent: number | null;
  leftEye: NormalizedPoint | null;
  rightEye: NormalizedPoint | null;
  faceCenterX: number | null;
  /** True when the head-top estimate is backed by segmentation. */
  headTopFromSegmentation: boolean;
  /** Average MediaPipe eye-blink scores, lower is more open. */
  eyeBlinkLeft: number | null;
  eyeBlinkRight: number | null;
  smileScore: number | null;
  jawOpenScore: number | null;
  eyeAspectRatioLeft: number | null;
  eyeAspectRatioRight: number | null;
  /** Source image dimensions. */
  imageWidth: number;
  imageHeight: number;
  landmarkCount: number;
}

export interface ImageMetadata {
  fileName: string;
  fileSize: number;
  declaredMimeType: string;
  detectedMimeType: string | null;
  detectedFormat: string | null;
  width: number;
  height: number;
  colorProfile: string;
  hasIccProfile: boolean;
}

export interface AnalysisProgress {
  stage: string;
  description: string;
  /** Overall progress from 0 to 100. */
  percent: number;
}

export interface ModelAvailability {
  faceLandmarker: "available" | "unavailable";
  segmenter: "available" | "unavailable";
  notes: string[];
}

export interface ExportContext {
  originalWidth: number;
  originalHeight: number;
  /** Source pixels actually available inside the exported 600 × 600 crop. */
  effectiveSourcePx: number;
  editorOperations: string[];
}

export interface PhotoAnalysis {
  id: string;
  /** Stable identifier for the local source/export that produced this analysis. */
  sourceId: string;
  analyzedAt: string;
  requirementsProfileId: string;
  checks: ValidationCheck[];
  measurements: FacialMeasurements;
  metadata: ImageMetadata;
  modelAvailability: ModelAvailability;
  /** Present when this report is for a JPEG produced by the local editor. */
  exportContext?: ExportContext;
  /** Machine-readable provenance for the report. */
  engine: {
    face: string;
    segmentation: string;
    image: string;
  };
  warnings: string[];
  durationMs: number;
}

export interface UserConfirmations {
  /** ISO calendar date (YYYY-MM-DD) entered by the user. */
  photoDate: string;
  appearanceCurrent: boolean;
  notPreviouslySubmitted: boolean;
  noAppearanceAlteration: boolean;
  noEyewear: boolean;
  noHeadphones: boolean;
  everydayClothing: boolean;
  headwearCompliant: boolean;
}

export type ConfirmationField = keyof UserConfirmations;

export interface OverallSummary {
  status: OverallStatus;
  label:
    | "PHOTO CHECK PASSED"
    | "PHOTO NEEDS CORRECTION"
    | "MANUAL REVIEW REQUIRED";
  headline: string;
  description: string;
  automatedPasses: number;
  automatedIssues: number;
  automatedReviews: number;
  userPasses: number;
  userPending: number;
  userFailures: number;
  technicalExportBlocked: boolean;
}

export interface ExportedPhoto {
  blob: Blob;
  objectUrl: string;
  fileName: string;
  width: number;
  height: number;
  quality: number;
  byteSize: number;
  generatedAt: string;
  analysis: PhotoAnalysis | null;
}
