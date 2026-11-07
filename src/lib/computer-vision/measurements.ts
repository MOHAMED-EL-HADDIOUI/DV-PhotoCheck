import type {
  FacialMeasurements,
  NormalizedBox,
  NormalizedPoint,
} from "@/types/validation";
import type {
  FaceObservation,
  Landmark,
  SegmentationObservation,
} from "./types";

export const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379,
  378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127,
  162, 21, 54, 103, 67, 109,
] as const;

const LEFT_IRIS_INDICES = [468, 469, 470, 471, 472] as const;
const RIGHT_IRIS_INDICES = [473, 474, 475, 476, 477] as const;

export interface EyeAspectRatioLandmarks {
  left: readonly [Landmark, Landmark, Landmark, Landmark, Landmark, Landmark];
  right: readonly [Landmark, Landmark, Landmark, Landmark, Landmark, Landmark];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function averagePoints(
  points: readonly Landmark[],
): NormalizedPoint | null {
  if (points.length === 0) return null;
  const sum = points.reduce(
    (accumulator, point) => ({
      x: accumulator.x + point.x,
      y: accumulator.y + point.y,
    }),
    { x: 0, y: 0 },
  );
  return { x: sum.x / points.length, y: sum.y / points.length };
}

export function boxFromPoints(
  points: readonly NormalizedPoint[],
): NormalizedBox | null {
  if (points.length === 0) return null;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const point of points) {
    left = Math.min(left, point.x);
    top = Math.min(top, point.y);
    right = Math.max(right, point.x);
    bottom = Math.max(bottom, point.y);
  }

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

export function getFaceOval(
  face: FaceObservation,
): readonly NormalizedPoint[] {
  return FACE_OVAL_INDICES.map((index) => face.landmarks[index]).filter(
    (point): point is Landmark => Boolean(point),
  );
}

export function getIrisCenter(
  face: FaceObservation,
  side: "left" | "right",
): NormalizedPoint | null {
  const indices = side === "left" ? LEFT_IRIS_INDICES : RIGHT_IRIS_INDICES;
  const irisPoints = indices
    .map((index) => face.landmarks[index])
    .filter((point): point is Landmark => Boolean(point));

  if (irisPoints.length > 0) {
    return averagePoints(irisPoints);
  }

  const eyeIndices = side === "left" ? [33, 133] : [362, 263];
  const eyePoints = eyeIndices
    .map((index) => face.landmarks[index])
    .filter((point): point is Landmark => Boolean(point));
  return averagePoints(eyePoints);
}

/** Eye aspect ratio from six points around each eye. */
export function calculateEyeAspectRatio(
  landmarks: readonly Landmark[],
  side: "left" | "right",
): number | null {
  const indices =
    side === "left"
      ? { outer: 33, topA: 160, topB: 158, inner: 133, bottomA: 153, bottomB: 144 }
      : {
          inner: 362,
          topB: 385,
          topA: 387,
          outer: 263,
          bottomB: 380,
          bottomA: 373,
        };

  const outer = landmarks[indices.outer];
  const inner = landmarks[indices.inner];
  const topA = landmarks[indices.topA];
  const topB = landmarks[indices.topB];
  const bottomA = landmarks[indices.bottomA];
  const bottomB = landmarks[indices.bottomB];

  if (!outer || !inner || !topA || !topB || !bottomA || !bottomB) return null;

  const horizontal = Math.hypot(outer.x - inner.x, outer.y - inner.y);
  if (horizontal === 0) return null;

  const verticalA = Math.hypot(topA.x - bottomA.x, topA.y - bottomA.y);
  const verticalB = Math.hypot(topB.x - bottomB.x, topB.y - bottomB.y);

  return (verticalA + verticalB) / (2 * horizontal);
}

function getBlendshape(
  face: FaceObservation,
  name: string,
): number | null {
  const score = face.blendshapes[name];
  return typeof score === "number" && Number.isFinite(score) ? score : null;
}

/**
 * Compute yaw and pitch magnitudes from the third basis column of the
 * transformation matrix. A frontal face aligns its forward axis with the
 * camera axis, so the off-axis components become zero. Taking absolute values
 * avoids depending on MediaPipe's coordinate-sign convention.
 */
export function calculateHeadOrientation(
  transformationMatrix: readonly number[] | null,
): { yawDeg: number | null; pitchDeg: number | null } {
  if (!transformationMatrix || transformationMatrix.length < 16) {
    return { yawDeg: null, pitchDeg: null };
  }

  const forwardX = transformationMatrix[8];
  const forwardY = transformationMatrix[9];
  const forwardZ = transformationMatrix[10];
  const values = [forwardX, forwardY, forwardZ];
  if (!values.every((value) => Number.isFinite(value))) {
    return { yawDeg: null, pitchDeg: null };
  }

  const magnitude = Math.hypot(forwardX, forwardY, forwardZ);
  if (magnitude === 0) {
    return { yawDeg: null, pitchDeg: null };
  }

  const yawRad = Math.atan2(
    Math.abs(forwardX / magnitude),
    Math.abs(forwardZ / magnitude) || Number.EPSILON,
  );
  const pitchRad = Math.asin(
    clamp(Math.abs(forwardY / magnitude), 0, 1),
  );

  return {
    yawDeg: (yawRad * 180) / Math.PI,
    pitchDeg: (pitchRad * 180) / Math.PI,
  };
}

function findSegmentationBandBounds(
  faceBox: NormalizedBox,
): { xMin: number; xMax: number } {
  const centerX = (faceBox.left + faceBox.right) / 2;
  const halfWidth = faceBox.width * 0.78;
  return {
    xMin: Math.max(0, centerX - halfWidth),
    xMax: Math.min(1, centerX + halfWidth),
  };
}

/**
 * Walk upward from the forehead through the continuous person/head region.
 * This uses the segmentation mask so the estimate includes hair or a head
 * covering, excluding separate background objects above a gap.
 */
export function estimateHeadTopFromSegmentation(
  segmentation: SegmentationObservation,
  faceBox: NormalizedBox,
): { headTopY: number; found: boolean } {
  const { width, height, labels } = segmentation;
  const { xMin, xMax } = findSegmentationBandBounds(faceBox);
  const xStart = Math.floor(xMin * width);
  const xEnd = Math.ceil(xMax * width);
  const faceTopRow = clamp(
    Math.floor(faceBox.top * height),
    0,
    height - 1,
  );

  const rowHasForeground = (row: number): boolean => {
    let count = 0;
    const requiredPixels = Math.max(2, Math.floor((xEnd - xStart) * 0.04));
    for (let x = xStart; x < xEnd; x += 1) {
      const label = labels[row * width + x];
      // The multiclass model uses category 0 for background. Treat every
      // non-background pixel as possible head material near the face band.
      if (label !== 0) {
        count += 1;
        if (count >= requiredPixels) return true;
      }
    }
    return false;
  };

  let lastForegroundRow = faceTopRow;
  let emptyRows = 0;
  const maxSearchRows = Math.floor(height * 0.55);

  for (let row = faceTopRow; row >= 0; row -= 1) {
    if (rowHasForeground(row)) {
      lastForegroundRow = row;
      emptyRows = 0;
    } else {
      emptyRows += 1;
      if (emptyRows >= 2) break;
    }

    if (faceTopRow - row > maxSearchRows) break;
  }

  const found =
    lastForegroundRow < faceTopRow &&
    (rowHasForeground(lastForegroundRow) ||
      rowHasForeground(Math.min(faceTopRow, lastForegroundRow + 1)));

  return {
    headTopY: lastForegroundRow / height,
    found,
  };
}

function estimateHeadWidth(
  segmentation: SegmentationObservation,
  faceBox: NormalizedBox,
  headTopY: number,
  chinY: number,
): { left: number; right: number } | null {
  const { width, height, labels } = segmentation;
  const centerX = (faceBox.left + faceBox.right) / 2;
  const xMin = Math.max(0, Math.floor((centerX - faceBox.width) * width));
  const xMax = Math.min(width, Math.ceil((centerX + faceBox.width) * width));
  const yMin = Math.max(0, Math.floor(headTopY * height));
  const yMax = Math.min(height - 1, Math.ceil(chinY * height));

  let left = width;
  let right = -1;
  for (let y = yMin; y <= yMax; y += 1) {
    for (let x = xMin; x < xMax; x += 1) {
      if (labels[y * width + x] !== 0) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }

  if (right < left) return null;
  return { left: left / width, right: (right + 1) / width };
}

export function createEmptyMeasurements(
  imageWidth: number,
  imageHeight: number,
  faceCount = 0,
): FacialMeasurements {
  return {
    faceCount,
    faceBox: null,
    headBox: null,
    headTopY: null,
    chinY: null,
    eyeLineY: null,
    eyeLineAngleDeg: null,
    yawDeg: null,
    pitchDeg: null,
    headHeightPercent: null,
    eyeHeightPercent: null,
    horizontalOffsetPercent: null,
    leftEye: null,
    rightEye: null,
    faceCenterX: null,
    headTopFromSegmentation: false,
    eyeBlinkLeft: null,
    eyeBlinkRight: null,
    smileScore: null,
    jawOpenScore: null,
    eyeAspectRatioLeft: null,
    eyeAspectRatioRight: null,
    imageWidth,
    imageHeight,
    landmarkCount: 0,
  };
}

/**
 * Compute face and composition geometry from local model outputs. This module
 * is side-effect free so its maths can be unit tested without a browser.
 */
export function computeFacialMeasurements(input: {
  faces: readonly FaceObservation[];
  segmentation: SegmentationObservation | null;
  imageWidth: number;
  imageHeight: number;
}): FacialMeasurements {
  const { faces, segmentation, imageWidth, imageHeight } = input;
  if (faces.length !== 1) {
    return createEmptyMeasurements(imageWidth, imageHeight, faces.length);
  }

  const face = faces[0];
  const oval = getFaceOval(face);
  const faceBox = boxFromPoints(oval);
  if (!faceBox) {
    return createEmptyMeasurements(imageWidth, imageHeight, faces.length);
  }

  const leftEye = getIrisCenter(face, "left");
  const rightEye = getIrisCenter(face, "right");
  const eyeLineY =
    leftEye && rightEye ? (leftEye.y + rightEye.y) / 2 : null;
  const eyeLineAngleDeg =
    leftEye && rightEye
      ? Math.abs(
          (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) /
            Math.PI,
        )
      : null;

  let headTopY: number | null = null;
  let headTopFromSegmentation = false;
  if (segmentation) {
    const headTop = estimateHeadTopFromSegmentation(segmentation, faceBox);
    if (headTop.found) {
      headTopY = headTop.headTopY;
      headTopFromSegmentation = true;
    }
  }

  if (headTopY === null) {
    // Fallback for an unavailable/poor segmentation mask. Validators will
    // mark head-size compliance as review rather than pass because the crown
    // and hair are not represented by face-mesh landmarks.
    headTopY = Math.max(0, faceBox.top - faceBox.height * 0.08);
  }

  const chinY = faceBox.bottom;
  const headWidth = segmentation
    ? estimateHeadWidth(segmentation, faceBox, headTopY, chinY)
    : null;

  const headLeft = headWidth?.left ?? faceBox.left;
  const headRight = headWidth?.right ?? faceBox.right;
  const headBox: NormalizedBox = {
    left: headLeft,
    top: headTopY,
    right: headRight,
    bottom: chinY,
    width: headRight - headLeft,
    height: chinY - headTopY,
  };

  const { yawDeg, pitchDeg } = calculateHeadOrientation(
    face.transformationMatrix,
  );
  const blinkLeft = getBlendshape(face, "eyeBlinkLeft");
  const blinkRight = getBlendshape(face, "eyeBlinkRight");
  const smileLeft = getBlendshape(face, "mouthSmileLeft");
  const smileRight = getBlendshape(face, "mouthSmileRight");
  const smileScore =
    smileLeft !== null || smileRight !== null
      ? Math.max(smileLeft ?? 0, smileRight ?? 0)
      : null;

  return {
    faceCount: 1,
    faceBox,
    headBox,
    headTopY,
    chinY,
    eyeLineY,
    eyeLineAngleDeg,
    yawDeg,
    pitchDeg,
    headHeightPercent:
      headTopY !== null && chinY !== null
        ? ((chinY - headTopY) / 1) * 100
        : null,
    eyeHeightPercent: eyeLineY !== null ? (1 - eyeLineY) * 100 : null,
    horizontalOffsetPercent:
      Math.abs((headBox.left + headBox.right) / 2 - 0.5) * 100,
    leftEye,
    rightEye,
    faceCenterX: (faceBox.left + faceBox.right) / 2,
    headTopFromSegmentation,
    eyeBlinkLeft: blinkLeft,
    eyeBlinkRight: blinkRight,
    smileScore,
    jawOpenScore: getBlendshape(face, "jawOpen"),
    eyeAspectRatioLeft: calculateEyeAspectRatio(face.landmarks, "left"),
    eyeAspectRatioRight: calculateEyeAspectRatio(face.landmarks, "right"),
    imageWidth,
    imageHeight,
    landmarkCount: face.landmarks.length,
  };
}
