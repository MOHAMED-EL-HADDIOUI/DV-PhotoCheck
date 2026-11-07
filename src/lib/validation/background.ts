import type { RequirementsProfile } from "@/lib/requirements/profile";
import type {
  SegmentationObservation,
} from "@/lib/computer-vision/types";
import { getSegmentationCategoryIndexes } from "@/lib/computer-vision/types";
import type { NormalizedBox, ValidationCheck } from "@/types/validation";
import {
  computeSaturation,
  percentile,
  srgbLuma,
} from "@/lib/image/pixels";

export interface BackgroundMetrics {
  assessed: boolean;
  backgroundRatio: number;
  borderBackgroundRatio: number;
  meanLuma: number | null;
  meanSaturation: number | null;
  lumaStandardDeviation: number | null;
  lumaP05: number | null;
  lumaP95: number | null;
  edgeDensity: number | null;
  shadowDelta: number | null;
  pixelsAnalyzed: number;
}

const EMPTY_METRICS: BackgroundMetrics = {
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

/**
 * Measure background properties on the 256×256 raster aligned with the
 * segmentation mask. Semantic background labels exclude the person, so
 * clothing and skin do not distort color or uniformity statistics.
 */
export function measureBackground(
  imageData: ImageData,
  segmentation: SegmentationObservation | null,
  faceBox: NormalizedBox | null,
): BackgroundMetrics {
  if (
    !segmentation ||
    segmentation.labels.length !==
      segmentation.width * segmentation.height ||
    imageData.width !== segmentation.width ||
    imageData.height !== segmentation.height
  ) {
    return EMPTY_METRICS;
  }

  const indexes = getSegmentationCategoryIndexes(segmentation.categoryNames);
  const background = indexes.background.size
    ? indexes.background
    : new Set([0]);
  const { width, height, labels } = segmentation;
  const totalPixels = width * height;
  const isBackground = new Uint8Array(totalPixels);
  const luma = new Float32Array(totalPixels);
  const backgroundLumas: number[] = [];
  let backgroundSaturationSum = 0;
  let backgroundPixels = 0;
  let borderPixels = 0;
  let borderBackgroundPixels = 0;
  const borderSize = Math.max(1, Math.floor(Math.min(width, height) * 0.02));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixelIndex = y * width + x;
      const dataIndex = pixelIndex * 4;
      const red = imageData.data[dataIndex];
      const green = imageData.data[dataIndex + 1];
      const blue = imageData.data[dataIndex + 2];
      const pixelLuma = srgbLuma(red, green, blue);
      const pixelSaturation = computeSaturation(red, green, blue);
      luma[pixelIndex] = pixelLuma;

      const isBorder =
        x < borderSize ||
        y < borderSize ||
        x >= width - borderSize ||
        y >= height - borderSize;

      if (isBorder) {
        borderPixels += 1;
        if (background.has(labels[pixelIndex])) borderBackgroundPixels += 1;
      }

      if (background.has(labels[pixelIndex])) {
        isBackground[pixelIndex] = 1;
        backgroundPixels += 1;
        backgroundLumas.push(pixelLuma);
        backgroundSaturationSum += pixelSaturation;
      }
    }
  }

  if (backgroundPixels < 64 || backgroundLumas.length < 64) {
    return {
      ...EMPTY_METRICS,
      backgroundRatio: backgroundPixels / totalPixels,
      borderBackgroundRatio:
        borderPixels > 0 ? borderBackgroundPixels / borderPixels : 0,
      pixelsAnalyzed: backgroundPixels,
    };
  }

  backgroundLumas.sort((a, b) => a - b);
  const meanLuma =
    backgroundLumas.reduce((accumulator, value) => accumulator + value, 0) /
    backgroundLumas.length;
  const variance =
    backgroundLumas.reduce(
      (accumulator, value) => accumulator + (value - meanLuma) ** 2,
      0,
    ) / backgroundLumas.length;

  let edgeCount = 0;
  let neighborPairs = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!isBackground[index]) continue;
      if (x > 0 && isBackground[index - 1]) {
        neighborPairs += 1;
        if (Math.abs(luma[index] - luma[index - 1]) > 18) edgeCount += 1;
      }
      if (y > 0 && isBackground[index - width]) {
        neighborPairs += 1;
        if (Math.abs(luma[index] - luma[index - width]) > 18) edgeCount += 1;
      }
    }
  }

  let shadowDelta: number | null = null;
  if (faceBox) {
    const faceCenterX = faceBox.left + faceBox.width / 2;
    const faceCenterY = faceBox.top + faceBox.height / 2;
    const innerLeft = Math.max(0, faceBox.left - faceBox.width * 0.4);
    const innerRight = Math.min(1, faceBox.right + faceBox.width * 0.4);
    const innerTop = Math.max(0, faceBox.top - faceBox.height * 0.2);
    const innerBottom = Math.min(1, faceBox.bottom + faceBox.height * 0.25);
    const outerLeft = faceCenterX - faceBox.width * 1.5;
    const outerRight = faceCenterX + faceBox.width * 1.5;
    const outerTop = faceCenterY - faceBox.height * 1.3;
    const outerBottom = faceCenterY + faceBox.height * 1.3;

    let innerSum = 0;
    let innerCount = 0;
    let outerSum = 0;
    let outerCount = 0;

    for (let y = 0; y < height; y += 1) {
      const normalizedY = y / height;
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (!isBackground[index]) continue;
        const normalizedX = x / width;
        const insideInner =
          normalizedX >= innerLeft &&
          normalizedX <= innerRight &&
          normalizedY >= innerTop &&
          normalizedY <= innerBottom;
        const insideOuterBox =
          normalizedX >= outerLeft &&
          normalizedX <= outerRight &&
          normalizedY >= outerTop &&
          normalizedY <= outerBottom;

        if (insideInner) {
          innerSum += luma[index];
          innerCount += 1;
        } else if (!insideOuterBox) {
          outerSum += luma[index];
          outerCount += 1;
        }
      }
    }

    if (innerCount >= 50 && outerCount >= 50) {
      shadowDelta = outerSum / outerCount - innerSum / innerCount;
    }
  }

  return {
    assessed: true,
    backgroundRatio: backgroundPixels / totalPixels,
    borderBackgroundRatio:
      borderPixels > 0 ? borderBackgroundPixels / borderPixels : 0,
    meanLuma: meanLuma / 255,
    meanSaturation: backgroundSaturationSum / backgroundPixels,
    lumaStandardDeviation: Math.sqrt(variance),
    lumaP05: percentile(backgroundLumas, 0.05) / 255,
    lumaP95: percentile(backgroundLumas, 0.95) / 255,
    edgeDensity: neighborPairs > 0 ? edgeCount / neighborPairs : null,
    shadowDelta,
    pixelsAnalyzed: backgroundPixels,
  };
}

function reviewChecks(
  reason: string,
): ValidationCheck[] {
  const base = {
    category: "background" as const,
    verification: "automated" as const,
    status: "review" as const,
    measured: "Not assessed reliably",
    method: "MediaPipe Selfie Multiclass segmentation + pixel statistics",
  };

  return [
    {
      ...base,
      id: "BG-01",
      title: "Plain, uniform background",
      requirement: "The background must be plain.",
      expected: "Plain white or off-white backdrop with no patterns",
      explanation: reason,
      correction:
        "Retake the photo in front of a plain white or off-white wall or backdrop. Do not replace the background digitally.",
    },
    {
      ...base,
      id: "BG-02",
      title: "White or off-white background",
      requirement: "The background must be white or off-white.",
      expected: "White or off-white",
      explanation: reason,
      correction:
        "Retake the photo against a white or off-white background with even lighting.",
    },
    {
      ...base,
      id: "BG-03",
      title: "No distracting background objects or patterns",
      requirement:
        "The background must contain no distracting objects, prominent patterns, or lines.",
      expected: "No visible objects, text, patterns, or strong lines",
      explanation: reason,
      correction:
        "Remove objects from the background and use a seamless, plain backdrop.",
    },
    {
      ...base,
      id: "BG-04",
      title: "No problematic shadows",
      requirement:
        "There must be no shadows behind or around the head that obscure the face or background.",
      expected: "Even lighting without shadows on the backdrop",
      explanation: reason,
      correction:
        "Move away from the wall and use soft, even front lighting so the head does not cast a shadow.",
    },
    {
      ...base,
      id: "BG-05",
      title: "Even background lighting",
      requirement: "Lighting must be sufficiently uniform.",
      expected: "Even illumination across the background",
      explanation: reason,
      correction:
        "Use diffuse lighting from the front. Avoid a single strong side light or nearby flash.",
    },
  ];
}

export function validateBackground(
  metrics: BackgroundMetrics,
  profile: RequirementsProfile,
): ValidationCheck[] {
  const { background } = profile;
  const reliable =
    metrics.assessed &&
    metrics.backgroundRatio >= background.minVisibleBackgroundRatio &&
    metrics.borderBackgroundRatio >= background.minBorderBackgroundRatio;

  if (!reliable) {
    return reviewChecks(
      "Too little background was visible, or the local segmentation was not reliable enough to assess the backdrop. This is not a pass or a fail.",
    );
  }

  const std = metrics.lumaStandardDeviation ?? Number.POSITIVE_INFINITY;
  const edgeDensity = metrics.edgeDensity ?? 1;
  const meanLuma = metrics.meanLuma ?? 0;
  const meanSaturation = metrics.meanSaturation ?? 1;
  const lumaRange =
    (metrics.lumaP95 ?? 1) - (metrics.lumaP05 ?? 0);
  const shadowDelta = metrics.shadowDelta;

  const uniformityStatus =
    std <= background.uniformityStdPassMax
      ? "pass"
      : std <= background.uniformityStdReviewMax
        ? "review"
        : "fail";

  const edgeStatus =
    edgeDensity <= background.edgeDensityPassMax
      ? "pass"
      : edgeDensity <= background.edgeDensityReviewMax
        ? "review"
        : "fail";

  const plainStatus =
    uniformityStatus === "fail" || edgeStatus === "fail"
      ? "fail"
      : uniformityStatus === "review" || edgeStatus === "review"
        ? "review"
        : "pass";

  const whiteStatus =
    meanLuma >= background.whiteLumaMin &&
    meanSaturation <= background.whiteSaturationMax
      ? "pass"
      : meanLuma < background.whiteLumaReviewMin ||
          meanSaturation > background.whiteSaturationReviewMax
        ? "fail"
        : "review";

  const shadowStatus: ValidationCheck["status"] =
    shadowDelta === null
      ? "review"
      : shadowDelta <= background.shadowDeltaPassMax
        ? "pass"
        : shadowDelta >= background.shadowDeltaFailMin
          ? "fail"
          : "review";

  const lightingStatus =
    lumaRange <= background.lightingRangePassMax
      ? "pass"
      : lumaRange <= background.lightingRangeReviewMax
        ? "review"
        : "fail";

  const measurementSummary = `Background ${(metrics.backgroundRatio * 100).toFixed(0)}% of frame · luma ${meanLuma.toFixed(2)} · saturation ${meanSaturation.toFixed(2)}`;
  const method =
    "MediaPipe Selfie Multiclass segmentation + background pixel statistics";

  return [
    {
      id: "BG-01",
      title: "Plain, uniform background",
      category: "background",
      verification: "automated",
      requirement: "The background must be plain.",
      status: plainStatus,
      measured: `Luma variation σ ${std.toFixed(1)}/255; local edge density ${(edgeDensity * 100).toFixed(1)}%`,
      expected: `Luma variation σ ≤ ${background.uniformityStdPassMax.toFixed(1)} and edge density ≤ ${(background.edgeDensityPassMax * 100).toFixed(1)}%`,
      explanation:
        plainStatus === "pass"
          ? `The segmented backdrop is smooth and uniform. ${measurementSummary}.`
          : plainStatus === "review"
            ? "The background is mostly uniform, but texture or variation prevents a confident plain-background pass."
            : "The segmented background contains substantial variation or texture, which is not plain.",
      correction:
        plainStatus === "pass"
          ? "No action needed."
          : "Retake against a smooth, plain white or off-white backdrop. The editor must not replace the background.",
      method,
    },
    {
      id: "BG-02",
      title: "White or off-white background",
      category: "background",
      verification: "automated",
      requirement: "The background must be white or off-white.",
      status: whiteStatus,
      measured: `Mean background luma ${meanLuma.toFixed(2)}; saturation ${meanSaturation.toFixed(2)}`,
      expected: `Luma ≥ ${background.whiteLumaMin.toFixed(2)} and saturation ≤ ${background.whiteSaturationMax.toFixed(2)}`,
      explanation:
        whiteStatus === "pass"
          ? "The segmented backdrop is light and close to neutral white/off-white."
          : whiteStatus === "review"
            ? "The background is light but its neutrality or brightness is borderline. Manual review is required."
            : "The background is too dark or too saturated to be white or off-white.",
      correction:
        whiteStatus === "pass"
          ? "No action needed."
          : "Retake with a white or off-white background. Do not digitally replace an unsuitable background.",
      method,
    },
    {
      id: "BG-03",
      title: "No distracting background objects or patterns",
      category: "background",
      verification: "automated",
      requirement:
        "The background must contain no distracting objects, prominent patterns, or lines.",
      status: edgeStatus,
      measured: `Local background edge density ${(edgeDensity * 100).toFixed(1)}%`,
      expected: `≤ ${(background.edgeDensityPassMax * 100).toFixed(1)}% for a confident pass`,
      explanation:
        edgeStatus === "pass"
          ? "No prominent object edges or patterns were detected in the segmented background."
          : edgeStatus === "review"
            ? "Some edges or texture were detected in the background. They may be objects, patterns, or image noise; review the original closely."
            : "The background contains prominent edges or patterns that are likely distracting or non-plain.",
      correction:
        edgeStatus === "pass"
          ? "No action needed."
          : "Remove objects, posters, furniture, and patterned fabric from the background before retaking.",
      method,
    },
    {
      id: "BG-04",
      title: "No problematic shadows",
      category: "background",
      verification: "automated",
      requirement:
        "There must be no shadows behind or around the head that obscure the face or background.",
      status: shadowStatus,
      measured:
        shadowDelta === null
          ? "Shadow contrast could not be measured"
          : `Background near head is ${shadowDelta.toFixed(1)} luma points darker than outer background`,
      expected: `≤ ${background.shadowDeltaPassMax.toFixed(0)} luma difference`,
      explanation:
        shadowStatus === "pass"
          ? "Background luminance around the head is consistent with the rest of the segmented backdrop."
          : shadowStatus === "review"
            ? "A modest luminance difference around the head could be a soft shadow or uneven lighting. It cannot be classified confidently."
            : "A strong dark region was detected in the background around the head, consistent with a problematic shadow.",
      correction:
        shadowStatus === "pass"
          ? "No action needed."
          : "Retake with the person standing 0.5–1 m from the backdrop and use soft, even lighting from the front.",
      method,
    },
    {
      id: "BG-05",
      title: "Even background lighting",
      category: "background",
      verification: "automated",
      requirement: "Lighting must be sufficiently uniform.",
      status: lightingStatus,
      measured: `Background luma range P05–P95: ${lumaRange.toFixed(2)}`,
      expected: `≤ ${background.lightingRangePassMax.toFixed(2)} for a confident pass`,
      explanation:
        lightingStatus === "pass"
          ? "Background luminance is even across the visible backdrop."
          : lightingStatus === "review"
            ? "Background luminance varies moderately. This may be vignetting, a gradient, or uneven lighting and needs manual review."
            : "Background lighting is strongly uneven.",
      correction:
        lightingStatus === "pass"
          ? "No action needed."
          : "Use diffuse, balanced lighting and avoid strong directional light or a flash close to the subject.",
      method,
    },
  ];
}
