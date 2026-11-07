import type { RequirementsProfile } from "@/lib/requirements/profile";
import { formatRange } from "@/lib/requirements/profile";
import type {
  FacialMeasurements,
  ModelAvailability,
  ValidationCheck,
} from "@/types/validation";

const MEASUREMENT_MARGIN_PERCENT = 1;

function reviewCompositionCheck(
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
    category: "composition",
    verification: "automated",
    status: "review",
    measured: "Not measurable",
    expected: "A single, analysable face",
    explanation: reason,
    correction,
    method:
      "MediaPipe Face Landmarker + Selfie Multiclass segmentation geometry",
  };
}

export function validateComposition(
  measurements: FacialMeasurements,
  profile: RequirementsProfile,
  availability: ModelAvailability,
): ValidationCheck[] {
  const { composition } = profile;
  const {
    faceCount,
    headHeightPercent,
    eyeHeightPercent,
    horizontalOffsetPercent,
    eyeLineAngleDeg,
    yawDeg,
    pitchDeg,
    headBox,
    chinY,
    headTopFromSegmentation,
  } = measurements;

  if (
    availability.faceLandmarker === "unavailable" ||
    faceCount !== 1
  ) {
    const reason =
      availability.faceLandmarker === "unavailable"
        ? "The local face model could not run, so composition cannot be measured."
        : "Composition cannot be measured reliably unless exactly one face is detected.";
    return [
      reviewCompositionCheck(
        "COMP-01",
        "Full head visible",
        "The full head — top of hair to bottom of chin — must be visible.",
        reason,
        "Upload a single-person portrait and retake it if the head is near or beyond the frame edge.",
      ),
      reviewCompositionCheck(
        "COMP-02",
        "Head height 50–69% of image",
        "The head must occupy between 50% and 69% of the total image height.",
        reason,
        "Retake with appropriate distance from the camera, or use the editor's face-centering guide.",
      ),
      reviewCompositionCheck(
        "COMP-03",
        "Eye position 56–69% from bottom",
        "The eyes must sit between 56% and 69% of the image height measured from the bottom.",
        reason,
        "Retake with appropriate camera framing, or use the editor's face-centering guide.",
      ),
      reviewCompositionCheck(
        "COMP-04",
        "Head horizontally centered",
        "The head must be horizontally centered in the image.",
        reason,
        "Crop the photo so the head is centered.",
      ),
      reviewCompositionCheck(
        "COMP-05",
        "Head not excessively tilted",
        "The head must not be excessively tilted.",
        reason,
        "Retake with the head level and eyes parallel to the image's horizontal axis.",
      ),
      reviewCompositionCheck(
        "COMP-06",
        "Facing the camera",
        "The person must be directly facing the camera.",
        reason,
        "Retake with the person looking straight into the lens and shoulders square to the camera.",
      ),
    ];
  }

  const headHeight = headHeightPercent;
  const eyeHeight = eyeHeightPercent;
  const horizontalOffset = horizontalOffsetPercent;
  const tilt = eyeLineAngleDeg;
  const facingAngle =
    yawDeg !== null && pitchDeg !== null
      ? Math.max(yawDeg, pitchDeg)
      : yawDeg ?? pitchDeg;

  const fullHeadVisible = (() => {
    if (!headTopFromSegmentation || !headBox || chinY === null) {
      return {
        status: "review" as const,
        measured: "Crown position not reliably segmented",
        explanation:
          "The segmentation model could not reliably locate the top of the head or hair. Face-mesh landmarks alone do not include the crown.",
      };
    }

    const margin = composition.headEdgeMarginPercent / 100;
    const topCut = headBox.top <= 0.001;
    const bottomCut = chinY >= 0.999;
    const closeToEdge =
      headBox.top < margin ||
      headBox.bottom > 1 - margin ||
      headBox.left < margin / 2 ||
      headBox.right > 1 - margin / 2;

    if (topCut || bottomCut) {
      return {
        status: "fail" as const,
        measured: "Head touches or crosses the image boundary",
        explanation:
          "The segmented head is cut off at an image edge. The full head must remain inside the frame.",
      };
    }

    if (closeToEdge) {
      return {
        status: "review" as const,
        measured: "Head is very close to an image edge",
        explanation:
          "The full head appears to be inside the frame, but the margin is too small for a confident pass.",
      };
    }

    return {
      status: "pass" as const,
      measured: `Head top at ${(headBox.top * 100).toFixed(1)}% from top; chin at ${(chinY * 100).toFixed(1)}%`,
      explanation:
        "The segmented hair/head region and chin are fully inside the image with a visible margin. Face-mesh and segmentation boundaries are estimates at the pixel level.",
    };
  })();

  const headStatus = (() => {
    if (!headTopFromSegmentation || headHeight === null) {
      return {
        status: "review" as const,
        explanation:
          "The top of the head could not be segmented, so an official top-of-hair-to-chin measurement cannot be made reliably.",
      };
    }
    const { min, max } = composition.headHeightPercent;
    if (headHeight >= min + MEASUREMENT_MARGIN_PERCENT && headHeight <= max - MEASUREMENT_MARGIN_PERCENT) {
      return {
        status: "pass" as const,
        explanation:
          "The measured head height is comfortably inside the official range. The tool estimates the crown from segmentation, so small pixel-level differences are possible.",
      };
    }
    if (headHeight < min - MEASUREMENT_MARGIN_PERCENT || headHeight > max + MEASUREMENT_MARGIN_PERCENT) {
      return {
        status: "fail" as const,
        explanation:
          headHeight > max
            ? "The head is too large in the frame. Move farther from the camera or crop with more room above the head."
            : "The head is too small in the frame. Move closer to the camera or crop more tightly.",
      };
    }
    return {
      status: "review" as const,
      explanation:
        "The measured head height is at or very near the official boundary. Pixel-level segmentation uncertainty prevents a confident pass or fail. Verify manually against the official composition template.",
    };
  })();

  const eyeStatus = (() => {
    if (eyeHeight === null) {
      return {
        status: "review" as const,
        explanation:
          "The eye line could not be measured from the face landmarks.",
      };
    }
    const { min, max } = composition.eyeHeightPercent;
    if (eyeHeight >= min + MEASUREMENT_MARGIN_PERCENT && eyeHeight <= max - MEASUREMENT_MARGIN_PERCENT) {
      return {
        status: "pass" as const,
        explanation:
          "The eye line is comfortably inside the official range when measured from the bottom of the image.",
      };
    }
    if (eyeHeight < min - MEASUREMENT_MARGIN_PERCENT || eyeHeight > max + MEASUREMENT_MARGIN_PERCENT) {
      return {
        status: "fail" as const,
        explanation:
          eyeHeight > max
            ? "The eyes are too high in the frame."
            : "The eyes are too low in the frame.",
      };
    }
    return {
      status: "review" as const,
      explanation:
        "The eye position is at or very near an official boundary. Confirm visually with the official composition template.",
    };
  })();

  const centerStatus = (() => {
    if (horizontalOffset === null) {
      return {
        status: "review" as const,
        explanation: "Horizontal head position could not be measured.",
      };
    }
    if (horizontalOffset <= composition.horizontalCenter.passMax) {
      return {
        status: "pass" as const,
        explanation:
          "The measured head center is close to the image's horizontal center. This operational tolerance applies the qualitative 'centered' requirement.",
      };
    }
    if (horizontalOffset <= composition.horizontalCenter.reviewMax) {
      return {
        status: "review" as const,
        explanation:
          "The head is slightly off-center. The official requirement says centered but gives no pixel-level tolerance, so this needs manual review.",
      };
    }
    return {
      status: "fail" as const,
      explanation:
        "The head is clearly off-center. Center the head in the square crop.",
    };
  })();

  const tiltStatus = (() => {
    if (tilt === null) {
      return {
        status: "review" as const,
        explanation: "Head tilt could not be measured.",
      };
    }
    if (tilt <= composition.headTilt.passMax) {
      return {
        status: "pass" as const,
        explanation:
          "The eye line is close to horizontal, indicating no excessive head roll.",
      };
    }
    if (tilt <= composition.headTilt.reviewMax) {
      return {
        status: "review" as const,
        explanation:
          "A small head tilt was measured. The official guidance is qualitative; review the photo closely.",
      };
    }
    return {
      status: "fail" as const,
      explanation:
        "The head is noticeably tilted. Keep the head level and eyes parallel to the bottom of the image.",
    };
  })();

  const facingStatus = (() => {
    if (facingAngle === null) {
      return {
        status: "review" as const,
        explanation:
          "The face-orientation model did not return enough information to estimate yaw and pitch.",
      };
    }
    if (facingAngle <= composition.headOrientation.passMax) {
      return {
        status: "pass" as const,
        explanation:
          "The estimated yaw and pitch are small; the person appears to be facing the camera. This is a geometric estimate, not identity analysis.",
      };
    }
    if (facingAngle <= composition.headOrientation.reviewMax) {
      return {
        status: "review" as const,
        explanation:
          "The face appears slightly turned or tilted toward/away from the camera. The official requirement is qualitative, so verify manually.",
      };
    }
    return {
      status: "fail" as const,
      explanation:
        "The face is turned significantly away from the camera. Retake with the person looking directly into the lens.",
    };
  })();

  const measuredOrientation =
    yawDeg !== null && pitchDeg !== null
      ? `${Math.max(yawDeg, pitchDeg).toFixed(1)}° (max of yaw ${yawDeg.toFixed(1)}° / pitch ${pitchDeg.toFixed(1)}°)`
      : "Not available";

  return [
    {
      id: "COMP-01",
      title: "Full head visible",
      requirement:
        "The full head — top of hair to bottom of chin — must be visible.",
      category: "composition",
      verification: "automated",
      status: fullHeadVisible.status,
      measured: fullHeadVisible.measured,
      expected: "Entire head inside the frame with visible margins",
      explanation: fullHeadVisible.explanation,
      correction:
        fullHeadVisible.status === "pass"
          ? "No action needed."
          : "Retake with the full head inside the frame. Do not paint in or reconstruct missing hair or head edges.",
      method:
        "MediaPipe face mesh + Selfie Multiclass segmentation (hair/head region)",
    },
    {
      id: "COMP-02",
      title: "Head height 50–69% of image",
      requirement:
        "The head must occupy between 50% and 69% of the total image height.",
      category: "composition",
      verification: "automated",
      status: headStatus.status,
      measured:
        headHeight === null
          ? "Not measured"
          : `Head is ${headHeight.toFixed(1)}% of image height`,
      expected: formatRange(composition.headHeightPercent),
      explanation: headStatus.explanation,
      correction:
        headStatus.status === "pass"
          ? "No action needed."
          : "Use the editor to crop the head to approximately 60–64% of the square image, or retake with a different camera distance. The editor only crops; it does not reshape the face.",
      method:
        "Top of segmented hair/head to chin, using MediaPipe face mesh and segmentation",
    },
    {
      id: "COMP-03",
      title: "Eye position 56–69% from bottom",
      requirement:
        "The eyes must sit between 56% and 69% of the image height measured upward from the bottom.",
      category: "composition",
      verification: "automated",
      status: eyeStatus.status,
      measured:
        eyeHeight === null
          ? "Not measured"
          : `Eye line is ${eyeHeight.toFixed(1)}% from the bottom`,
      expected: formatRange(composition.eyeHeightPercent),
      explanation: eyeStatus.explanation,
      correction:
        eyeStatus.status === "pass"
          ? "No action needed."
          : "Adjust the square crop vertically so the eyes sit around 62–64% from the bottom. Retake if the required framing cannot be achieved without cropping the head.",
      method:
        "Average iris/eye-corner position from MediaPipe face landmarks",
    },
    {
      id: "COMP-04",
      title: "Head horizontally centered",
      requirement: "The head must be horizontally centered in the image.",
      category: "composition",
      verification: "automated",
      status: centerStatus.status,
      measured:
        horizontalOffset === null
          ? "Not measured"
          : `${horizontalOffset.toFixed(1)}% off horizontal center`,
      expected: `Within ${composition.horizontalCenter.passMax}% for a confident pass (operational tolerance)`,
      explanation: centerStatus.explanation,
      correction:
        centerStatus.status === "pass"
          ? "No action needed."
          : "Center the head horizontally in the editor's square crop.",
      method:
        "Segmented head bounding box center; operational tolerance, not an official numeric limit",
    },
    {
      id: "COMP-05",
      title: "Head not excessively tilted",
      requirement: "The head must not be excessively tilted.",
      category: "composition",
      verification: "automated",
      status: tiltStatus.status,
      measured:
        tilt === null ? "Not measured" : `${tilt.toFixed(1)}° eye-line tilt`,
      expected: `≤ ${composition.headTilt.passMax}° for a confident pass (operational tolerance)`,
      explanation: tiltStatus.explanation,
      correction:
        tiltStatus.status === "pass"
          ? "No action needed."
          : "Retake with the head upright. A technical crop rotation can correct a rotated photograph, but it cannot correct a tilted pose.",
      method: "MediaPipe outer-eye landmark geometry",
    },
    {
      id: "COMP-06",
      title: "Facing the camera",
      requirement: "The person must be directly facing the camera.",
      category: "composition",
      verification: "automated",
      status: facingStatus.status,
      measured: measuredOrientation,
      expected: `≤ ${composition.headOrientation.passMax}° off-axis for a confident pass (operational tolerance)`,
      explanation: facingStatus.explanation,
      correction:
        facingStatus.status === "pass"
          ? "No action needed."
          : "Retake with the face square to the camera and both ears visible if practical.",
      method:
        "MediaPipe facial transformation matrix forward-axis geometry (local model)",
    },
  ];
}
