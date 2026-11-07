"use client";

import { detectFaceAndSegmentation } from "@/lib/computer-vision/models";
import type { VisionResult } from "@/lib/computer-vision/types";
import { computeFacialMeasurements } from "@/lib/computer-vision/measurements";
import {
  createAnalysisRaster,
  createScaledImageData,
  releaseAnalysisRaster,
} from "@/lib/image/decode";
import { inspectUploadFile } from "@/lib/image/file-safety";
import { inspectColorSpace } from "@/lib/image/format";
import { computeChromaP95 } from "@/lib/image/pixels";
import {
  getActiveRequirementsProfile,
  getRequirementsProfile,
  type RequirementsProfile,
} from "@/lib/requirements/profile";
import {
  measureBackground,
  validateBackground,
  type BackgroundMetrics,
} from "@/lib/validation/background";
import {
  validateComposition,
} from "@/lib/validation/composition";
import { validateConfirmations } from "@/lib/validation/confirmation";
import { validateExpression } from "@/lib/validation/expression";
import { validateFace } from "@/lib/validation/face";
import { validateFileSpecs } from "@/lib/validation/file";
import {
  measureQuality,
  validateExportResolution,
  validateQuality,
} from "@/lib/validation/quality";
import type {
  AnalysisProgress,
  ExportContext,
  ModelAvailability,
  PhotoAnalysis,
  UserConfirmations,
  ValidationCheck,
} from "@/types/validation";

const HEADER_INSPECTION_BYTES = 4 * 1024 * 1024;

export interface AnalyzePhotoOptions {
  file: File;
  sourceId: string;
  confirmations: UserConfirmations;
  profileId?: string;
  /** Supplied only for a JPEG produced by the local editor. */
  exportContext?: ExportContext;
  onProgress?: (progress: AnalysisProgress) => void;
  /** Checked between expensive stages so stale runs can stop reporting. */
  isCancelled?: () => boolean;
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function modelAvailability(vision: VisionResult): ModelAvailability {
  return {
    faceLandmarker: vision.modelAvailability.faceLandmarker,
    segmenter: vision.modelAvailability.segmenter,
    notes: vision.modelAvailability.notes,
  };
}

function collectWarnings(
  availability: ModelAvailability,
  faceCount: number,
  checks: readonly ValidationCheck[],
): string[] {
  const warnings = [...availability.notes];
  const exportResolution = checks.find((check) => check.id === "QUAL-05");
  if (exportResolution && exportResolution.status !== "pass") {
    warnings.push(
      "The editor crop is being enlarged to the 600 × 600 output. The source contains less detail than the export, so review sharpness carefully or zoom out.",
    );
  }

  if (faceCount === 0 && availability.faceLandmarker === "available") {
    warnings.push(
      "No face was detected. If the photo clearly contains a face, improve the lighting, remove obstructions, and try again. Never assume a zero-face result is correct without reviewing the photo.",
    );
  }

  if (faceCount > 1 && availability.faceLandmarker === "available") {
    warnings.push(
      "More than one face was detected. Every DV entry photo must show only the applicant.",
    );
  }

  const boundaryChecks = checks.filter(
    (check) =>
      check.status === "review" &&
      /boundary|close to|ambiguous|borderline/i.test(check.explanation),
  );
  if (boundaryChecks.length > 0) {
    warnings.push(
      "At least one measurement is near an operational threshold. A small difference in crop, lighting, or model output could change the result, so review those checks carefully.",
    );
  }

  warnings.push(
    "Automated results are evidence, not a government decision. Requirements marked as user-confirmed are not verified by computer vision.",
  );

  return warnings;
}

/**
 * Orchestrates a complete local analysis. The uploaded bytes never leave the
 * browser: file inspection, decoding, WASM model inference, pixel statistics,
 * and validation all happen in this tab. If a model cannot run, the affected
 * checks become NEEDS REVIEW rather than being silently skipped or passed.
 */
export async function analyzePhoto(
  options: AnalyzePhotoOptions,
): Promise<PhotoAnalysis> {
  const startedAt = performance.now();
  const profile: RequirementsProfile = options.profileId
    ? getRequirementsProfile(options.profileId)
    : getActiveRequirementsProfile();
  const reportProgress = (progress: AnalysisProgress) => {
    if (!options.isCancelled?.()) options.onProgress?.(progress);
  };

  reportProgress({
    stage: "inspect",
    description: "Inspecting file content and encoded dimensions",
    percent: 4,
  });

  const inspection = await inspectUploadFile(options.file);
  const headerBytes = new Uint8Array(
    await options.file
      .slice(0, Math.min(HEADER_INSPECTION_BYTES, options.file.size))
      .arrayBuffer(),
  );
  const colorSpace = inspectColorSpace(headerBytes, inspection.detected.format);

  if (options.isCancelled?.()) {
    throw new Error("Analysis cancelled.");
  }

  reportProgress({
    stage: "decode",
    description: "Decoding the photo locally in this browser",
    percent: 14,
  });

  const raster = await createAnalysisRaster(options.file);

  try {
    reportProgress({
      stage: "models",
      description:
        "Loading local face and background models and running inference",
      percent: 28,
    });

    const vision = await detectFaceAndSegmentation(raster.canvas);

    if (options.isCancelled?.()) {
      throw new Error("Analysis cancelled.");
    }

    reportProgress({
      stage: "measure",
      description: "Measuring head position, expression, and background",
      percent: 68,
    });

    const measurements = computeFacialMeasurements({
      faces: vision.faces,
      segmentation: vision.segmentation,
      imageWidth: raster.width,
      imageHeight: raster.height,
    });
    const availability = modelAvailability(vision);

    let backgroundMetrics: BackgroundMetrics = {
      assessed: false,
      backgroundRatio: 0,
      borderBackgroundRatio: 0,
      meanLuma: null,
      meanSaturation: null,
      lumaStandardDeviation: null,
      lumaP05: null,
      lumaP95: null,
      edgeDensity: null,
      shadowDelta: null,
      pixelsAnalyzed: 0,
    };

    if (vision.segmentation) {
      const segmentationRaster = createScaledImageData(
        raster.canvas,
        vision.segmentation.width,
        vision.segmentation.height,
      );
      backgroundMetrics = measureBackground(
        segmentationRaster,
        vision.segmentation,
        measurements.faceBox,
      );
    }

    const qualityMetrics = measureQuality(
      raster.imageData,
      measurements.faceBox,
      raster.sourceWidth,
      raster.sourceHeight,
    );
    const chromaP95 = computeChromaP95(raster.imageData);

    if (options.isCancelled?.()) {
      throw new Error("Analysis cancelled.");
    }

    reportProgress({
      stage: "validate",
      description: "Applying the versioned DV requirements profile",
      percent: 90,
    });

    const qualityChecks = validateQuality(
      qualityMetrics,
      inspection.detected.format,
      profile,
    );
    if (options.exportContext) {
      qualityChecks.push(
        validateExportResolution(options.exportContext, profile),
      );
    }

    const checks: ValidationCheck[] = [
      ...validateFileSpecs(
        {
          fileName: options.file.name,
          fileSize: options.file.size,
          declaredMimeType: options.file.type,
          detected: inspection.detected,
          width: raster.sourceWidth,
          height: raster.sourceHeight,
          colorSpace,
          chromaP95,
          decodePassed: true,
        },
        profile,
      ),
      ...validateFace(measurements, availability),
      ...validateComposition(measurements, profile, availability),
      ...validateExpression(measurements, profile, availability),
      ...qualityChecks,
      ...validateBackground(backgroundMetrics, profile),
      ...validateConfirmations(options.confirmations, profile),
    ];

    reportProgress({
      stage: "complete",
      description: "Preparing your detailed report",
      percent: 100,
    });

    const durationMs = Math.round(performance.now() - startedAt);

    return {
      id: makeId(),
      sourceId: options.sourceId,
      analyzedAt: new Date().toISOString(),
      requirementsProfileId: profile.id,
      checks,
      measurements,
      metadata: {
        fileName: options.file.name,
        fileSize: options.file.size,
        declaredMimeType: options.file.type || "unknown",
        detectedMimeType: inspection.detected.mimeType,
        detectedFormat: inspection.detected.format,
        width: raster.sourceWidth,
        height: raster.sourceHeight,
        colorProfile: colorSpace.description,
        hasIccProfile: colorSpace.hasIccProfile,
      },
      modelAvailability: availability,
      ...(options.exportContext
        ? { exportContext: options.exportContext }
        : {}),
      engine: {
        face: "MediaPipe Face Landmarker 1.2.0 (local WASM, CPU)",
        segmentation:
          "MediaPipe Selfie Multiclass 256×256 1.2.0 (local WASM, CPU)",
        image:
          "Browser Canvas 2D decode + deterministic pixel analysis (local)",
      },
      warnings: collectWarnings(availability, measurements.faceCount, checks),
      durationMs,
    };
  } finally {
    releaseAnalysisRaster(raster);
  }
}
