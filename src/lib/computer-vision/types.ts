import type { NormalizedPoint } from "@/types/validation";

export interface Landmark extends NormalizedPoint {
  z?: number;
}

export type BlendshapeScores = Readonly<Record<string, number>>;

export interface FaceObservation {
  landmarks: readonly Landmark[];
  blendshapes: BlendshapeScores;
  /**
   * Column-major 4×4 facial transformation matrix from MediaPipe, if
   * supplied. Used only for head-orientation estimates.
   */
  transformationMatrix: readonly number[] | null;
}

export interface SegmentationObservation {
  width: number;
  height: number;
  /** Each value is a category index from the selfie-multiclass model. */
  labels: Uint8Array;
  categoryNames: readonly string[];
}

export interface VisionResult {
  faces: readonly FaceObservation[];
  segmentation: SegmentationObservation | null;
  modelAvailability: {
    faceLandmarker: "available" | "unavailable";
    segmenter: "available" | "unavailable";
    notes: string[];
  };
}

export interface SegmentationCategoryIndexes {
  background: ReadonlySet<number>;
  hair: ReadonlySet<number>;
  faceSkin: ReadonlySet<number>;
  bodySkin: ReadonlySet<number>;
  clothes: ReadonlySet<number>;
  other: ReadonlySet<number>;
}

export function getSegmentationCategoryIndexes(
  names: readonly string[],
): SegmentationCategoryIndexes {
  const find = (...candidates: string[]): Set<number> => {
    const result = new Set<number>();
    names.forEach((name, index) => {
      const normalized = name.toLowerCase().replaceAll("_", "-");
      if (candidates.some((candidate) => normalized.includes(candidate))) {
        result.add(index);
      }
    });
    return result;
  };

  return {
    background: find("background"),
    hair: find("hair"),
    faceSkin: find("face-skin", "face skin", "face"),
    bodySkin: find("body-skin", "body skin"),
    clothes: find("clothes", "clothing"),
    other: find("other"),
  };
}
