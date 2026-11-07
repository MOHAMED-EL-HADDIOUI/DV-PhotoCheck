import type { RequirementsProfile } from "@/lib/requirements/profile";
import type {
  FacialMeasurements,
  ModelAvailability,
  ValidationCheck,
} from "@/types/validation";

function unavailableFaceCheck(
  id: string,
  title: string,
  requirement: string,
  correction: string,
): ValidationCheck {
  return {
    id,
    title,
    requirement,
    category: "face",
    verification: "automated",
    status: "review",
    measured: "Face model unavailable",
    expected: "One face that can be analysed",
    explanation:
      "The local face-landmark model could not run, so this requirement cannot be evaluated on this device.",
    correction,
    method: "MediaPipe Face Landmarker (local)",
  };
}

export function validateFace(
  measurements: FacialMeasurements,
  availability: ModelAvailability,
): ValidationCheck[] {
  if (availability.faceLandmarker === "unavailable") {
    return [
      unavailableFaceCheck(
        "FACE-01",
        "Exactly one face",
        "The photo must contain exactly one clearly identifiable face.",
        "Use a modern browser with WebAssembly support and try again. If the model still cannot run, verify this requirement manually.",
      ),
      unavailableFaceCheck(
        "FACE-02",
        "Full-face view",
        "The applicant must be facing the camera with the full face visible.",
        "Verify manually that the face is fully visible and not obscured, or try a supported browser.",
      ),
    ];
  }

  const { faceCount, faceBox, landmarkCount } = measurements;

  const completeFaceMesh = landmarkCount >= 400;
  const faceInsideFrame = faceBox
    ? faceBox.left > 0.005 &&
      faceBox.top > 0.005 &&
      faceBox.right < 0.995 &&
      faceBox.bottom < 0.995
    : false;

  return [
    {
      id: "FACE-01",
      title: "Exactly one face",
      requirement:
        "The photo must contain exactly one clearly identifiable face.",
      category: "face",
      verification: "automated",
      status: faceCount === 1 ? "pass" : "fail",
      measured:
        faceCount === 1
          ? "1 face detected"
          : faceCount === 0
            ? "No face detected"
            : `${faceCount} faces detected`,
      expected: "Exactly 1 face",
      explanation:
        faceCount === 1
          ? "The local face model found a single high-confidence face. Face recognition is not performed and no identity is stored."
          : faceCount === 0
            ? "No face passed the local detector's confidence threshold. The photo may contain no face, or the face may be too small, turned away, poorly lit, or obscured."
            : "More than one face was found. DV entry photos must show only the applicant.",
      correction:
        faceCount === 1
          ? "No action needed."
          : faceCount === 0
            ? "Upload a clear, front-facing portrait with one person. If you believe a face is present, retake the photo with better lighting and no obstructions."
            : "Crop to one person only, but do not digitally remove another person. Retaking the photograph is safer.",
      method: "MediaPipe Face Landmarker, local CPU inference",
    },
    {
      id: "FACE-02",
      title: "Full-face view",
      requirement:
        "The applicant must be facing the camera with the full face clearly visible and unobscured.",
      category: "face",
      verification: "automated",
      status:
        faceCount !== 1 || !faceBox
          ? "review"
          : completeFaceMesh && faceInsideFrame
            ? "pass"
            : "fail",
      measured:
        faceCount !== 1
          ? "Not measurable with the current face count"
          : faceBox
            ? `Face box ${(faceBox.width * 100).toFixed(1)}% × ${(faceBox.height * 100).toFixed(1)}% of image; ${landmarkCount} landmarks`
            : "Face box unavailable",
      expected:
        "A complete, unobstructed face inside the image frame",
      explanation:
        faceCount !== 1
          ? "Face visibility cannot be evaluated because exactly one face was not detected."
          : completeFaceMesh && faceInsideFrame
            ? "A complete face mesh was detected within the frame. Hair, eyewear, or other objects that still allow detection require manual confirmation."
            : "Part of the face appears cropped or the face mesh is incomplete. Verify the original photo manually.",
      correction:
        faceCount !== 1
          ? "Use a photo with exactly one clearly visible face."
          : completeFaceMesh && faceInsideFrame
            ? "No action needed. Confirm accessories and headwear are not obscuring the face."
            : "Retake the photograph with the full face inside the frame and no objects covering the face.",
      method: "MediaPipe Face Landmarker face oval and landmark completeness",
    },
  ];
}
