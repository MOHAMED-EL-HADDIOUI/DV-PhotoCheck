import type { RequirementsProfile } from "@/lib/requirements/profile";
import type {
  ExportContext,
  NormalizedBox,
  ValidationCheck,
} from "@/types/validation";
import type { SupportedImageFormat } from "@/lib/image/format";
import {
  computeLaplacianVariance,
  computeLumaStats,
  estimateBlockiness,
  extractLumaGrid,
  normalizedBoxToRegion,
} from "@/lib/image/pixels";

export interface QualityMetrics {
  sharpness: number;
  exposureMean: number;
  clippedFraction: number;
  blockiness: number;
  roi: "face" | "center";
  sourceWidth: number;
  sourceHeight: number;
}

export function measureQuality(
  imageData: ImageData,
  faceBox: NormalizedBox | null,
  sourceWidth: number,
  sourceHeight: number,
): QualityMetrics {
  const region = faceBox
    ? normalizedBoxToRegion(faceBox, imageData.width, imageData.height, 0.25)
    : normalizedBoxToRegion(
        { left: 0.1, top: 0.1, right: 0.9, bottom: 0.9, width: 0.8, height: 0.8 },
        imageData.width,
        imageData.height,
      );
  const grid = extractLumaGrid(imageData, region, 512);
  const stats = computeLumaStats(grid);

  return {
    sharpness: computeLaplacianVariance(grid),
    exposureMean: stats.mean,
    clippedFraction: stats.clippedFraction,
    blockiness: estimateBlockiness(grid),
    roi: faceBox ? "face" : "center",
    sourceWidth,
    sourceHeight,
  };
}

export function validateExportResolution(
  context: ExportContext,
  profile: RequirementsProfile,
): ValidationCheck {
  const outputPx = profile.technical.outputWidthPx;
  const ratio = context.effectiveSourcePx / outputPx;
  const status: ValidationCheck["status"] =
    ratio >= 1 ? "pass" : ratio >= 0.75 ? "review" : "fail";

  return {
    id: "QUAL-05",
    title: "Export crop has sufficient source detail",
    requirement:
      "The photograph must have acceptable image quality and resolution for the 600 × 600 submission.",
    category: "quality",
    verification: "automated",
    status,
    measured: `${Math.round(context.effectiveSourcePx)} source px across the square crop, enlarged to ${outputPx} px`,
    expected: `At least ${outputPx} source px across the crop for no upscaling`,
    explanation:
      status === "pass"
        ? "The crop contains at least as many source pixels as the final 600 × 600 output, so this export does not upscale the selected area."
        : status === "review"
          ? "The selected crop has less detail than the final 600 × 600 output. It is slightly enlarged, which may soften the face. This operational check is not an official numeric limit."
          : "The selected crop is significantly smaller than the final output and is being upscaled. Cropping more tightly cannot create detail that the original did not capture.",
    correction:
      status === "pass"
        ? "No action needed."
        : "Zoom out in the editor to select a larger crop, or use a higher-resolution original. Do not sharpen or reconstruct the face.",
    method:
      "Effective crop dimension reported by the local editor, compared with the 600 px output (operational quality guard)",
  };
}

export function validateQuality(
  metrics: QualityMetrics,
  fileFormat: SupportedImageFormat | null,
  profile: RequirementsProfile,
): ValidationCheck[] {
  const { quality, technical } = profile;
  const sharpnessStatus =
    metrics.sharpness >= quality.sharpnessPassMin
      ? "pass"
      : metrics.sharpness >= quality.sharpnessReviewMin
        ? "review"
        : "fail";

  const exposureClearlyBad =
    metrics.exposureMean < quality.exposureMeanMin - 0.12 ||
    metrics.exposureMean > quality.exposureMeanMax + 0.12 ||
    metrics.clippedFraction > quality.clippingReviewMax / 100;
  const exposureGood =
    metrics.exposureMean >= quality.exposureMeanMin &&
    metrics.exposureMean <= quality.exposureMeanMax &&
    metrics.clippedFraction <= quality.clippingPassMax / 100;
  const exposureStatus = exposureGood
    ? "pass"
    : exposureClearlyBad
      ? "fail"
      : "review";

  const resolutionStatus =
    metrics.sourceWidth >= technical.minSourceDimensionPx &&
    metrics.sourceHeight >= technical.minSourceDimensionPx
      ? "pass"
      : "fail";

  const blockinessStatus =
    fileFormat !== "jpeg"
      ? "pass"
      : metrics.blockiness <= quality.blockinessPassMax
        ? "pass"
        : metrics.blockiness <= quality.blockinessReviewMax
          ? "review"
          : "fail";

  return [
    {
      id: "QUAL-01",
      title: "Face is in focus",
      requirement:
        "The photograph must be in focus and the face must be clearly visible.",
      category: "quality",
      verification: "automated",
      status: sharpnessStatus,
      measured: `Sharpness index ${metrics.sharpness.toFixed(0)} (${metrics.roi} region)`,
      expected: `≥ ${quality.sharpnessPassMin} for a confident pass`,
      explanation:
        sharpnessStatus === "pass"
          ? "Strong edge detail was measured in the face region. Focus can still depend on the original capture and print/scan quality."
          : sharpnessStatus === "review"
            ? "Edge detail is low or ambiguous. The face may be soft, over-smoothed, or the photo may be slightly out of focus."
            : "Very little edge detail was detected in the face region, consistent with a blurry photo.",
      correction:
        sharpnessStatus === "pass"
          ? "No action needed."
          : "Retake the photograph with the camera focused on the eyes. Do not sharpen or reconstruct facial features digitally.",
      method:
        "Variance-of-Laplacian on the face region (or image center when no face is available)",
    },
    {
      id: "QUAL-02",
      title: "Adequate source resolution",
      requirement:
        "The photograph must have sufficient resolution and acceptable image quality.",
      category: "quality",
      verification: "automated",
      status: resolutionStatus,
      measured: `${metrics.sourceWidth} × ${metrics.sourceHeight} px source`,
      expected: `At least ${technical.minSourceDimensionPx} × ${technical.minSourceDimensionPx} px before cropping`,
      explanation:
        resolutionStatus === "pass"
          ? "The source image has at least 600 pixels on both axes, so a 600 × 600 export can avoid upscaling."
          : "The source is smaller than 600 pixels on at least one axis. Upscaling cannot restore detail and the DV submission must still be exactly 600 × 600.",
      correction:
        resolutionStatus === "pass"
          ? "No action needed."
          : "Use a higher-resolution original or retake the photograph. Do not upscale a small image and call it compliant.",
      method: "Decoded image dimensions compared with the 600 × 600 output requirement",
    },
    {
      id: "QUAL-03",
      title: "Exposure and lighting",
      requirement:
        "The photograph must have acceptable lighting, without underexposure, overexposure, or severe clipping.",
      category: "quality",
      verification: "automated",
      status: exposureStatus,
      measured: `Mean face-region luma ${metrics.exposureMean.toFixed(2)}; clipped pixels ${(metrics.clippedFraction * 100).toFixed(1)}%`,
      expected: `Mean luma ${quality.exposureMeanMin.toFixed(2)}–${quality.exposureMeanMax.toFixed(2)} and clipping ≤ ${quality.clippingPassMax}%`,
      explanation:
        exposureStatus === "pass"
          ? "The face region's exposure is within a usable range with little clipping."
          : exposureStatus === "review"
            ? "Exposure is borderline. Lighting may obscure facial detail; review the image at full size."
            : "The face region is significantly underexposed, overexposed, or clipped.",
      correction:
        exposureStatus === "pass"
          ? "No action needed."
          : "Retake with soft, even front lighting. Do not use heavy digital brightening or skin retouching to compensate.",
      method:
        "Face-region luminance statistics and highlight/shadow clipping ratio",
    },
    {
      id: "QUAL-04",
      title: "No severe compression artifacts",
      requirement:
        "The photograph must be of acceptable quality, without severe image artifacts.",
      category: "quality",
      verification: "automated",
      status: blockinessStatus,
      measured:
        fileFormat === "jpeg"
          ? `Blocking estimate ${metrics.blockiness.toFixed(2)}`
          : `Source format ${fileFormat?.toUpperCase() ?? "unknown"} — JPEG blocking not present`,
      expected:
        fileFormat === "jpeg"
          ? `≤ ${quality.blockinessPassMax.toFixed(2)} for a confident pass`
          : "No JPEG recompression blocking in the source",
      explanation:
        blockinessStatus === "pass"
          ? "No severe 8-pixel JPEG blocking was detected at analysis scale. The final export is re-checked."
          : blockinessStatus === "review"
            ? "Some block-like structure was detected. This may be compression or image texture; inspect the face at 100% zoom."
            : "Strong block-like artifacts were detected, consistent with aggressive JPEG compression or repeated re-saving.",
      correction:
        blockinessStatus === "pass"
          ? "No action needed."
          : "Use a less-compressed original photo. The editor avoids unnecessary recompression, but it cannot restore detail lost in the source.",
      method:
        "8-pixel boundary gradient ratio on the analysis raster (estimate, not a definitive verdict)",
    },
  ];
}
