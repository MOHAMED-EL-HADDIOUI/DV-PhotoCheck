import type {
  OverallSummary,
  RuleCategory,
  UserConfirmations,
  ValidationCheck,
  ValidationStatus,
} from "@/types/validation";

export const CHECK_CATEGORY_LABELS: Record<RuleCategory, string> = {
  technical: "Technical requirements",
  face: "Face detection",
  composition: "Facial composition",
  expression: "Expression & eyes",
  background: "Background & lighting",
  quality: "Image quality",
  accessories: "Clothing & accessories",
  confirmation: "Photo authenticity",
};

export const CHECK_CATEGORY_ORDER: readonly RuleCategory[] = [
  "technical",
  "face",
  "composition",
  "expression",
  "quality",
  "background",
  "accessories",
  "confirmation",
];

export const STATUS_LABELS: Record<ValidationStatus, string> = {
  pass: "Pass",
  fail: "Needs correction",
  review: "Needs review",
};

export function countByStatus(checks: readonly ValidationCheck[]): {
  pass: number;
  fail: number;
  review: number;
} {
  return checks.reduce(
    (counts, check) => {
      counts[check.status] += 1;
      return counts;
    },
    { pass: 0, fail: 0, review: 0 },
  );
}

export function getAutomatedChecks(
  checks: readonly ValidationCheck[],
): ValidationCheck[] {
  return checks.filter((check) => check.verification === "automated");
}

export function getUserChecks(
  checks: readonly ValidationCheck[],
): ValidationCheck[] {
  return checks.filter((check) => check.verification === "user-confirmed");
}

export function groupChecksByCategory(
  checks: readonly ValidationCheck[],
): Map<RuleCategory, ValidationCheck[]> {
  const groups = new Map<RuleCategory, ValidationCheck[]>();
  for (const category of CHECK_CATEGORY_ORDER) {
    groups.set(category, []);
  }
  for (const check of checks) {
    groups.get(check.category)?.push(check);
  }
  return groups;
}

/**
 * Derive the overall label from evidence. Automated failures take precedence;
 * an uncertain automated rule or an incomplete user confirmation results in
 * manual review rather than a misleading "passed" label.
 */
export function summariseChecks(
  checks: readonly ValidationCheck[],
): OverallSummary {
  const automated = getAutomatedChecks(checks);
  const user = getUserChecks(checks);
  const autoCounts = countByStatus(automated);
  const userCounts = countByStatus(user);

  const technicalExportBlocked = automated.some(
    (check) =>
      check.category === "technical" &&
      check.blocksExport === true &&
      check.status !== "pass",
  );

  if (autoCounts.fail > 0 || userCounts.fail > 0) {
    return {
      status: "corrections",
      label: "PHOTO NEEDS CORRECTION",
      headline: "This photo needs changes before you submit it.",
      description:
        "One or more requirements clearly failed or a confirmation indicates the photo does not meet the rules. Review the corrections below and prepare a new export or retake the photo.",
      automatedPasses: autoCounts.pass,
      automatedIssues: autoCounts.fail,
      automatedReviews: autoCounts.review,
      userPasses: userCounts.pass,
      userPending: userCounts.review,
      userFailures: userCounts.fail,
      technicalExportBlocked,
    };
  }

  if (autoCounts.review > 0 || userCounts.review > 0) {
    return {
      status: "manual-review",
      label: "MANUAL REVIEW REQUIRED",
      headline: "A few items still need your attention.",
      description:
        "No confirmed failure was found, but some checks could not be verified automatically or a required confirmation is still missing. A passing report still does not guarantee government acceptance.",
      automatedPasses: autoCounts.pass,
      automatedIssues: 0,
      automatedReviews: autoCounts.review,
      userPasses: userCounts.pass,
      userPending: userCounts.review,
      userFailures: 0,
      technicalExportBlocked,
    };
  }

  return {
    status: "passed",
    label: "PHOTO CHECK PASSED",
    headline: "Your photo passes the checks available to this tool.",
    description:
      "The measurable DV photo requirements passed and you completed every required confirmation. This is not a guarantee of government acceptance; review the report and the official instructions before submitting.",
    automatedPasses: autoCounts.pass,
    automatedIssues: 0,
    automatedReviews: 0,
    userPasses: userCounts.pass,
    userPending: 0,
    userFailures: 0,
    technicalExportBlocked,
  };
}

export function isTechnicalCompliant(
  checks: readonly ValidationCheck[],
): boolean {
  return checks
    .filter((check) => check.category === "technical")
    .every((check) => check.status === "pass");
}

export function getCorrectionChecks(
  checks: readonly ValidationCheck[],
): ValidationCheck[] {
  return checks.filter((check) => check.status === "fail");
}

export function getReviewChecks(
  checks: readonly ValidationCheck[],
): ValidationCheck[] {
  return checks.filter((check) => check.status === "review");
}

export function getNextSteps(checks: readonly ValidationCheck[]): string[] {
  const summary = summariseChecks(checks);
  const failures = getCorrectionChecks(checks);
  const reviews = getReviewChecks(checks);
  const steps: string[] = [];

  if (failures.some((check) => check.category === "technical")) {
    steps.push(
      "Open the photo editor and prepare a 600 × 600 JPEG export. Technical checks are re-run on the exported file.",
    );
  }

  if (
    failures.some(
      (check) =>
        check.category === "background" ||
        (check.category === "face" && check.id === "FACE-02"),
    )
  ) {
    steps.push(
      "If the face is cropped, the lighting is poor, or the background is not plain white/off-white, retake the photograph. Cropping cannot create details that were not captured.",
    );
  }

  if (
    failures.some(
      (check) =>
        check.category === "expression" || check.category === "composition",
    )
  ) {
    steps.push(
      "Retake with the person facing the camera directly, eyes open, neutral expression, and the full head inside the frame.",
    );
  }

  if (summary.technicalExportBlocked) {
    steps.push(
      "Do not submit the current file. A compliant export must be a JPEG at exactly 600 × 600 pixels and no more than 240,000 bytes.",
    );
  }

  if (reviews.length > 0) {
    steps.push(
      "Review every item marked needs review. Computer vision cannot prove these requirements.",
    );
  }

  if (summary.status === "passed") {
    steps.push(
      "Download the validation report for your records, then verify the current DV program instructions on travel.state.gov before submitting.",
    );
  } else if (summary.status === "manual-review") {
    steps.push(
      "Complete the missing confirmations in the report. If you are unsure about any item, retake the photo rather than guessing.",
    );
  }

  return steps;
}

export function getUserConfirmationProgress(
  confirmations: UserConfirmations,
): number {
  const booleanFields = [
    confirmations.appearanceCurrent,
    confirmations.notPreviouslySubmitted,
    confirmations.noAppearanceAlteration,
    confirmations.noEyewear,
    confirmations.noHeadphones,
    confirmations.everydayClothing,
    confirmations.headwearCompliant,
  ];
  const completed =
    booleanFields.filter(Boolean).length +
    (confirmations.photoDate.trim() ? 1 : 0);
  return Math.round((completed / (booleanFields.length + 1)) * 100);
}
