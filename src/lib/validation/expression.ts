import type { RequirementsProfile } from "@/lib/requirements/profile";
import type {
  FacialMeasurements,
  ModelAvailability,
  ValidationCheck,
} from "@/types/validation";

function reviewExpressionCheck(
  id: string,
  title: string,
  requirement: string,
  reason: string,
  correction: string,
): ValidationCheck {
  return {
    id,
    title,
    requirement,
    category: "expression",
    verification: "automated",
    status: "review",
    measured: "Not measurable",
    expected: "One analysable face",
    explanation: reason,
    correction,
    method: "MediaPipe Face Landmarker blendshapes / eye geometry",
  };
}

export function validateExpression(
  measurements: FacialMeasurements,
  profile: RequirementsProfile,
  availability: ModelAvailability,
): ValidationCheck[] {
  const { expression } = profile;

  if (
    availability.faceLandmarker === "unavailable" ||
    measurements.faceCount !== 1
  ) {
    const reason =
      availability.faceLandmarker === "unavailable"
        ? "The local face model could not run, so eyes and expression could not be evaluated."
        : "Eyes and expression cannot be evaluated reliably unless exactly one face is detected.";
    return [
      reviewExpressionCheck(
        "EXP-01",
        "Both eyes open",
        "Both eyes must be open and visible.",
        reason,
        "Retake with both eyes open and clearly visible, and verify manually.",
      ),
      reviewExpressionCheck(
        "EXP-02",
        "Neutral facial expression",
        "The facial expression must be neutral, with the mouth closed.",
        reason,
        "Retake with a relaxed, neutral expression and the mouth closed.",
      ),
    ];
  }

  const blinkScores = [
    measurements.eyeBlinkLeft,
    measurements.eyeBlinkRight,
  ].filter((value): value is number => value !== null);
  const earScores = [
    measurements.eyeAspectRatioLeft,
    measurements.eyeAspectRatioRight,
  ].filter((value): value is number => value !== null);

  const eyeStatus: ValidationCheck["status"] =
    blinkScores.length === 2
      ? blinkScores.some((score) => score > expression.eyeBlink.reviewMax)
        ? "fail"
        : blinkScores.every((score) => score <= expression.eyeBlink.passMax)
          ? "pass"
          : "review"
      : earScores.length === 2
        ? earScores.some(
            (ratio) => ratio <= expression.eyeAspectRatio.closedMax,
          )
          ? "fail"
          : earScores.every(
                (ratio) => ratio >= expression.eyeAspectRatio.openMin,
              )
            ? "pass"
            : "review"
        : "review";

  const maxBlink =
    blinkScores.length > 0 ? Math.max(...blinkScores) : null;
  const minEar = earScores.length > 0 ? Math.min(...earScores) : null;

  const smile = measurements.smileScore;
  const jawOpen = measurements.jawOpenScore;
  const mouthMeasured = smile !== null || jawOpen !== null;

  const neutralFail =
    (smile !== null && smile > expression.smile.reviewMax) ||
    (jawOpen !== null && jawOpen > expression.jawOpen.reviewMax);
  const neutralPass =
    smile !== null &&
    jawOpen !== null &&
    smile <= expression.smile.passMax &&
    jawOpen <= expression.jawOpen.passMax;

  const neutralStatus: ValidationCheck["status"] = neutralFail
    ? "fail"
    : neutralPass
      ? "pass"
      : "review";

  return [
    {
      id: "EXP-01",
      title: "Both eyes open",
      requirement: "Both eyes must be open and visible.",
      category: "expression",
      verification: "automated",
      status: eyeStatus,
      measured:
        maxBlink !== null
          ? `Eye-blink model scores: L ${(measurements.eyeBlinkLeft ?? 0).toFixed(2)}, R ${(measurements.eyeBlinkRight ?? 0).toFixed(2)}${minEar !== null ? `; min eye aspect ratio ${minEar.toFixed(2)}` : ""}`
          : minEar !== null
            ? `Minimum eye aspect ratio ${minEar.toFixed(2)}`
            : "No eye-openness measurement",
      expected: `Blink score ≤ ${expression.eyeBlink.passMax.toFixed(2)} and natural eye aperture`,
      explanation:
        eyeStatus === "pass"
          ? "Both eyes appear open according to the local blendshape model and eye geometry."
          : eyeStatus === "fail"
            ? "At least one eye appears closed or partially closed. Blinking, squinting, or hair across an eye can trigger this result."
            : "Eye openness is ambiguous. The result is shown as needs review rather than guessed.",
      correction:
        eyeStatus === "pass"
          ? "No action needed."
          : "Retake with both eyes naturally open and looking at the camera. Do not digitally open closed eyes.",
      method:
        "MediaPipe blendshape blink scores with eye-landmark aspect ratio as supporting evidence",
    },
    {
      id: "EXP-02",
      title: "Neutral facial expression",
      requirement:
        "The facial expression must be neutral, with the mouth closed and no smile.",
      category: "expression",
      verification: "automated",
      status: mouthMeasured ? neutralStatus : "review",
      measured:
        smile !== null || jawOpen !== null
          ? `Smile score ${smile?.toFixed(2) ?? "n/a"}; jaw-open score ${jawOpen?.toFixed(2) ?? "n/a"}`
          : "No expression measurement",
      expected: `Smile ≤ ${expression.smile.passMax.toFixed(2)} and jaw-open ≤ ${expression.jawOpen.passMax.toFixed(2)}`,
      explanation:
        neutralStatus === "pass"
          ? "The local expression model found a relaxed mouth and no strong smile."
          : neutralStatus === "fail"
            ? "A smile, open mouth, or other non-neutral expression was detected."
            : "The expression model could not make a confident neutral-expression determination.",
      correction:
        neutralStatus === "pass"
          ? "No action needed."
          : "Retake with a relaxed, neutral expression and the mouth closed. Natural appearance should not be retouched in editing.",
      method:
        "MediaPipe blendshape scores (mouth smile and jaw open); real model outputs, not identity analysis",
    },
  ];
}
