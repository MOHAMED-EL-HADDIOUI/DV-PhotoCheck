"use client";

import type {
  FaceLandmarker,
  ImageSegmenter,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import type {
  BlendshapeScores,
  FaceObservation,
  SegmentationObservation,
  VisionResult,
} from "./types";
import { suppressMediaPipeWasmLogs } from "./wasm-log-filter";

suppressMediaPipeWasmLogs();

const ASSET_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const WASM_ROOT = `${ASSET_BASE}/mediapipe/wasm`;
const FACE_MODEL = `${ASSET_BASE}/models/face_landmarker.task`;
const SEGMENTATION_MODEL = `${ASSET_BASE}/models/selfie_multiclass_256x256.tflite`;

let faceLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let segmenterPromise: Promise<ImageSegmenter> | null = null;
let faceLandmarkerInstance: FaceLandmarker | null = null;
let segmenterInstance: ImageSegmenter | null = null;

async function getFileset() {
  const { FilesetResolver } = await import("@mediapipe/tasks-vision");
  return FilesetResolver.forVisionTasks(WASM_ROOT);
}

async function loadFaceLandmarker(): Promise<FaceLandmarker> {
  const [{ FaceLandmarker }, fileset] = await Promise.all([
    import("@mediapipe/tasks-vision"),
    getFileset(),
  ]);

  const landmarker = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: FACE_MODEL,
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    numFaces: 4,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  });

  faceLandmarkerInstance = landmarker;
  return landmarker;
}

async function loadSegmenter(): Promise<ImageSegmenter> {
  const [{ ImageSegmenter }, fileset] = await Promise.all([
    import("@mediapipe/tasks-vision"),
    getFileset(),
  ]);

  const segmenter = await ImageSegmenter.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: SEGMENTATION_MODEL,
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  });

  segmenterInstance = segmenter;
  return segmenter;
}

export async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = loadFaceLandmarker().catch((error: unknown) => {
      faceLandmarkerPromise = null;
      throw error;
    });
  }
  return faceLandmarkerPromise;
}

export async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = loadSegmenter().catch((error: unknown) => {
      segmenterPromise = null;
      throw error;
    });
  }
  return segmenterPromise;
}

function toBlendshapeScores(
  result: Awaited<ReturnType<FaceLandmarker["detect"]>>,
  faceIndex: number,
): BlendshapeScores {
  const categories = result.faceBlendshapes[faceIndex]?.categories ?? [];
  const scores: Record<string, number> = {};
  for (const category of categories) {
    if (category.categoryName) {
      scores[category.categoryName] = category.score;
    }
  }
  return scores;
}

function toLandmarks(
  landmarks: readonly NormalizedLandmark[],
): FaceObservation["landmarks"] {
  return landmarks.map((landmark) => ({
    x: landmark.x,
    y: landmark.y,
    z: landmark.z,
  }));
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs both local MediaPipe tasks on an image canvas. The tasks are loaded
 * lazily so the initial page load does not download approximately 20 MB of
 * model data. A failure in one model does not prevent the other checks from
 * running; the report is downgraded to manual review where necessary.
 */
export async function detectFaceAndSegmentation(
  canvas: HTMLCanvasElement,
): Promise<VisionResult> {
  const notes: string[] = [];
  let faces: readonly FaceObservation[] = [];
  let segmentation: SegmentationObservation | null = null;

  let faceAvailable: "available" | "unavailable" = "available";
  try {
    const landmarker = await getFaceLandmarker();
    const result = landmarker.detect(canvas);
    faces = result.faceLandmarks.map((landmarks, index) => ({
      landmarks: toLandmarks(landmarks),
      blendshapes: toBlendshapeScores(result, index),
      transformationMatrix:
        result.facialTransformationMatrixes[index]?.data ?? null,
    }));
  } catch (error) {
    faceAvailable = "unavailable";
    notes.push(
      `Face detection could not run on this device. Face, composition, and expression checks need manual review. (${errorMessage(error)})`,
    );
  }

  let segmenterAvailable: "available" | "unavailable" = "available";
  try {
    const segmenter = await getSegmenter();
    const result = segmenter.segment(canvas);
    const mask = result.categoryMask;

    if (!mask) {
      throw new Error("The background segmentation model returned no mask.");
    }

    try {
      const labels = new Uint8Array(mask.getAsUint8Array());
      segmentation = {
        width: mask.width,
        height: mask.height,
        labels,
        categoryNames: segmenter.getLabels(),
      };
    } finally {
      mask.close();
    }
  } catch (error) {
    segmenterAvailable = "unavailable";
    notes.push(
      `Background segmentation could not run on this device. Background and lighting checks need manual review. (${errorMessage(error)})`,
    );
  }

  return {
    faces,
    segmentation,
    modelAvailability: {
      faceLandmarker: faceAvailable,
      segmenter: segmenterAvailable,
      notes,
    },
  };
}

/**
 * Release model resources when the user clears the session. No image data is
 * held by MediaPipe after a detection call returns.
 */
export function disposeVisionModels(): void {
  faceLandmarkerInstance?.close();
  segmenterInstance?.close();
  faceLandmarkerInstance = null;
  segmenterInstance = null;
  faceLandmarkerPromise = null;
  segmenterPromise = null;
}
