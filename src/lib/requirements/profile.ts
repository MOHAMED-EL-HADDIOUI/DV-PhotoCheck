/**
 * Versioned U.S. Diversity Visa photo requirements.
 *
 * The official numerical requirements below were last reviewed against the
 * U.S. Department of State pages listed in `sources` on 2026-11-03. The
 * operational tolerances marked `appTolerance` are this application's way of
 * applying qualitative guidance ("centered", "neutral expression") and are not
 * presented as official government thresholds.
 *
 * Do not edit an existing profile in place when official instructions change.
 * Add a new version and make it active. This keeps historical reports
 * reproducible and makes a program-year change explicit.
 */

export interface RequirementSource {
  title: string;
  url: string;
  note?: string;
}

export interface NumericRange {
  min: number;
  max: number;
}

export interface ThresholdBand {
  passMax: number;
  reviewMax: number;
}

export interface RequirementsProfile {
  id: string;
  name: string;
  version: string;
  status: "active" | "archived";
  /** The publication/verification date of the source instructions. */
  verifiedOn: string;
  description: string;
  sources: RequirementSource[];
  technical: {
    requiredSubmissionMimeType: "image/jpeg";
    acceptedInputMimeTypes: readonly string[];
    outputWidthPx: number;
    outputHeightPx: number;
    /** Conservative cap: 240,000 bytes, not 240 KiB. */
    maxFileBytes: number;
    /** Local safety limit; files above this are rejected before decoding. */
    maxUploadBytes: number;
    /** Decompression-bomb guard. */
    maxSourcePixels: number;
    minSourceDimensionPx: number;
    requiredColor: boolean;
    requiredColorSpace: "sRGB";
  };
  composition: {
    headHeightPercent: NumericRange;
    eyeHeightPercent: NumericRange;
    /** Operational tolerance for horizontal head centering. */
    horizontalCenter: ThresholdBand;
    headTilt: ThresholdBand;
    headOrientation: ThresholdBand;
    headEdgeMarginPercent: number;
    targetHeadHeightPercent: number;
    targetEyeHeightPercent: number;
  };
  expression: {
    eyeBlink: { passMax: number; reviewMax: number };
    eyeAspectRatio: { closedMax: number; openMin: number };
    smile: { passMax: number; reviewMax: number };
    jawOpen: { passMax: number; reviewMax: number };
  };
  background: {
    whiteLumaMin: number;
    whiteLumaReviewMin: number;
    whiteSaturationMax: number;
    whiteSaturationReviewMax: number;
    uniformityStdPassMax: number;
    uniformityStdReviewMax: number;
    edgeDensityPassMax: number;
    edgeDensityReviewMax: number;
    shadowDeltaPassMax: number;
    shadowDeltaReviewMax: number;
    shadowDeltaFailMin: number;
    lightingRangePassMax: number;
    lightingRangeReviewMax: number;
    minVisibleBackgroundRatio: number;
    minBorderBackgroundRatio: number;
  };
  quality: {
    sharpnessPassMin: number;
    sharpnessReviewMin: number;
    exposureMeanMin: number;
    exposureMeanMax: number;
    clippingPassMax: number;
    clippingReviewMax: number;
    blockinessPassMax: number;
    blockinessReviewMax: number;
  };
  authenticity: {
    freshWithinMonths: number;
  };
  disclaimers: readonly string[];
}

const officialSources: RequirementSource[] = [
  {
    title: "Diversity Visa Program — Submit an Entry",
    url: "https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry/diversity-visa-submit-entry1.html",
    note: "DV entry process and photograph submission instructions.",
  },
  {
    title: "U.S. Visa Photograph Requirements",
    url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html",
    note: "General photo composition, lighting, and everyday-attire guidance.",
  },
  {
    title: "Digital Image Requirements",
    url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html",
    note: "JPEG, square image, 600 × 600 pixels, color, and file-size limits.",
  },
  {
    title: "Photo Composition Template",
    url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/photo-composition-template.html",
    note: "Head height and eye-height proportions; centered, full-face composition.",
  },
];

export const DV_ENTRY_2026_PROFILE: RequirementsProfile = {
  id: "us-dv-entry-2026.1",
  name: "U.S. Diversity Visa Entry Photo",
  version: "2026.1",
  status: "active",
  verifiedOn: "2026-11-03",
  description:
    "Initial DV entry photo profile. Applies the Department of State DV photo instructions reviewed on 2026-11-03. Always check the current program-year instructions before submitting an entry.",
  sources: officialSources,
  technical: {
    requiredSubmissionMimeType: "image/jpeg",
    acceptedInputMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    outputWidthPx: 600,
    outputHeightPx: 600,
    maxFileBytes: 240_000,
    maxUploadBytes: 25 * 1024 * 1024,
    maxSourcePixels: 50_000_000,
    minSourceDimensionPx: 600,
    requiredColor: true,
    requiredColorSpace: "sRGB",
  },
  composition: {
    headHeightPercent: { min: 50, max: 69 },
    eyeHeightPercent: { min: 56, max: 69 },
    horizontalCenter: { passMax: 4, reviewMax: 7 },
    headTilt: { passMax: 5, reviewMax: 8 },
    headOrientation: { passMax: 5, reviewMax: 10 },
    headEdgeMarginPercent: 1,
    targetHeadHeightPercent: 62,
    targetEyeHeightPercent: 63,
  },
  expression: {
    eyeBlink: { passMax: 0.3, reviewMax: 0.5 },
    eyeAspectRatio: { closedMax: 0.12, openMin: 0.18 },
    smile: { passMax: 0.35, reviewMax: 0.55 },
    jawOpen: { passMax: 0.2, reviewMax: 0.4 },
  },
  background: {
    whiteLumaMin: 0.78,
    whiteLumaReviewMin: 0.6,
    whiteSaturationMax: 0.16,
    whiteSaturationReviewMax: 0.28,
    uniformityStdPassMax: 9,
    uniformityStdReviewMax: 18,
    edgeDensityPassMax: 0.025,
    edgeDensityReviewMax: 0.07,
    shadowDeltaPassMax: 8,
    shadowDeltaReviewMax: 18,
    shadowDeltaFailMin: 30,
    lightingRangePassMax: 0.18,
    lightingRangeReviewMax: 0.32,
    minVisibleBackgroundRatio: 0.25,
    minBorderBackgroundRatio: 0.5,
  },
  quality: {
    sharpnessPassMin: 95,
    sharpnessReviewMin: 35,
    exposureMeanMin: 0.3,
    exposureMeanMax: 0.82,
    clippingPassMax: 1.5,
    clippingReviewMax: 4,
    blockinessPassMax: 1.18,
    blockinessReviewMax: 1.45,
  },
  authenticity: {
    freshWithinMonths: 6,
  },
  disclaimers: [
    "DV PhotoCheck is an independent photo-compliance assistant. It is not affiliated with, endorsed by, or connected to the U.S. Department of State or any government agency.",
    "A passing automated check does not guarantee that a photograph will be accepted. The Department of State makes the final decision.",
    "Some requirements — including photo date, current appearance, previous submission, accessories, and digital manipulation — require your confirmation and cannot be proven by an image-analysis model.",
    "Official requirements may change between Diversity Visa program years. Confirm the current instructions on travel.state.gov before submitting an entry.",
  ],
};

/**
 * Registry for versioned profiles. Add a new profile here when official
 * instructions change and select it as active. Historical versions should be
 * retained (status: "archived") rather than silently overwritten.
 */
export const REQUIREMENTS_PROFILES: readonly RequirementsProfile[] = [
  DV_ENTRY_2026_PROFILE,
];

export function getActiveRequirementsProfile(): RequirementsProfile {
  const active = REQUIREMENTS_PROFILES.find(
    (profile) => profile.status === "active",
  );

  if (!active) {
    throw new Error("No active requirements profile is configured.");
  }

  return active;
}

export function getRequirementsProfile(id: string): RequirementsProfile {
  const profile = REQUIREMENTS_PROFILES.find((item) => item.id === id);
  if (!profile) {
    throw new Error(`Unknown requirements profile: ${id}`);
  }
  return profile;
}

export function formatRange(range: NumericRange, unit = "%"): string {
  return `${range.min}${unit} – ${range.max}${unit}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
