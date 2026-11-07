import type { RequirementsProfile } from "@/lib/requirements/profile";
import type { FacialMeasurements } from "@/types/validation";

export type QuarterTurn = 0 | 90 | 180 | 270;

export interface CropState {
  /**
   * Side length of the square crop as a fraction (0–1) of the shorter side of
   * the oriented image.
   */
  sideFraction: number;
  /** Crop center in normalized oriented-image coordinates. */
  centerX: number;
  centerY: number;
}

export interface CropRectPx {
  x: number;
  y: number;
  size: number;
}

export const MIN_CROP_FRACTION = 0.2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampCropState(state: CropState): CropState {
  return {
    sideFraction: clamp(state.sideFraction, MIN_CROP_FRACTION, 1),
    centerX: clamp(state.centerX, 0, 1),
    centerY: clamp(state.centerY, 0, 1),
  };
}

export function cropRectFromState(
  state: CropState,
  imageWidth: number,
  imageHeight: number,
): CropRectPx {
  const safeState = clampCropState(state);
  const shorterSide = Math.min(imageWidth, imageHeight);
  const size = clamp(
    safeState.sideFraction * shorterSide,
    Math.max(1, shorterSide * MIN_CROP_FRACTION),
    shorterSide,
  );
  const x = clamp(safeState.centerX * imageWidth - size / 2, 0, imageWidth - size);
  const y = clamp(
    safeState.centerY * imageHeight - size / 2,
    0,
    imageHeight - size,
  );

  return { x, y, size };
}

/**
 * Choose a square crop that places the head near the middle of the official
 * ranges. This uses only measurements already produced by the analysis and
 * never stretches, warps, or retouches the face.
 */
export function autoCropState(
  measurements: FacialMeasurements,
  imageWidth: number,
  imageHeight: number,
  profile: RequirementsProfile,
): CropState {
  const shorterSide = Math.min(imageWidth, imageHeight);
  const defaultState: CropState = {
    sideFraction: 1,
    centerX: 0.5,
    centerY: 0.5,
  };

  const {
    headTopY,
    chinY,
    eyeLineY,
    faceBox,
    headBox,
  } = measurements;

  if (headTopY === null || chinY === null || chinY <= headTopY) {
    return defaultState;
  }

  const headHeightPx = (chinY - headTopY) * imageHeight;
  const targetHeadFraction =
    profile.composition.targetHeadHeightPercent / 100;
  const targetEyeFraction = profile.composition.targetEyeHeightPercent / 100;

  let size = headHeightPx / targetHeadFraction;
  size = clamp(size, shorterSide * MIN_CROP_FRACTION, shorterSide);

  const eyeCenterY =
    eyeLineY !== null
      ? eyeLineY * imageHeight
      : (headTopY + chinY) * 0.5 * imageHeight;
  const cropTop = eyeCenterY - (1 - targetEyeFraction) * size;

  const centerSourceX =
    headBox !== null
      ? ((headBox.left + headBox.right) / 2) * imageWidth
      : faceBox !== null
        ? ((faceBox.left + faceBox.right) / 2) * imageWidth
        : imageWidth / 2;
  const cropLeft = centerSourceX - size / 2;

  return clampCropState({
    sideFraction: size / shorterSide,
    centerX: (cropLeft + size / 2) / imageWidth,
    centerY: (cropTop + size / 2) / imageHeight,
  });
}

/**
 * Rotate the crop center so the same image region remains selected after a
 * quarter-turn. A 90° turn swaps the image's axes, which keeps the square crop
 * side and its area unchanged.
 */
export function rotateCropState(
  state: CropState,
  direction: "clockwise" | "counterclockwise",
): CropState {
  const safeState = clampCropState(state);
  if (direction === "clockwise") {
    return {
      sideFraction: safeState.sideFraction,
      centerX: 1 - safeState.centerY,
      centerY: safeState.centerX,
    };
  }
  return {
    sideFraction: safeState.sideFraction,
    centerX: safeState.centerY,
    centerY: 1 - safeState.centerX,
  };
}

export function normalizeRotation(rotation: number): QuarterTurn {
  const turn = ((Math.round(rotation / 90) * 90) % 360 + 360) % 360;
  return turn as QuarterTurn;
}

export function rotateCropTo(
  state: CropState,
  rotation: QuarterTurn,
): CropState {
  let next = state;
  for (let turns = 0; turns < rotation / 90; turns += 1) {
    next = rotateCropState(next, "clockwise");
  }
  return next;
}

export function rotatedDimensions(
  width: number,
  height: number,
  rotation: QuarterTurn,
): { width: number; height: number } {
  return rotation === 90 || rotation === 270
    ? { width: height, height: width }
    : { width, height };
}
