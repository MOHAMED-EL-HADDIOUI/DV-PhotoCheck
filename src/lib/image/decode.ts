"use client";

import { ImageValidationError } from "./file-safety";

export interface AnalysisRaster {
  canvas: HTMLCanvasElement;
  imageData: ImageData;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

const MAX_ANALYSIS_DIMENSION = 1200;

async function decodeToBitmap(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // Older Safari builds may not accept the options bag. Retry with browser
    // defaults, which also honour EXIF orientation.
    try {
      return await createImageBitmap(file);
    } catch {
      throw new ImageValidationError(
        "DECODE_FAILED",
        "The browser could not decode this image. It may be corrupt or in an unsupported encoding.",
      );
    }
  }
}

/**
 * Decode a file once into an analysis-sized canvas. The source bitmap is
 * closed immediately after drawing to avoid retaining a second full-resolution
 * copy in memory.
 */
export async function createAnalysisRaster(file: Blob): Promise<AnalysisRaster> {
  const bitmap = await decodeToBitmap(file);
  try {
    if (
      !Number.isFinite(bitmap.width) ||
      !Number.isFinite(bitmap.height) ||
      bitmap.width <= 0 ||
      bitmap.height <= 0
    ) {
      throw new ImageValidationError(
        "DECODE_FAILED",
        "The decoded image has invalid dimensions.",
      );
    }

    const scale = Math.min(
      1,
      MAX_ANALYSIS_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", {
      alpha: false,
      willReadFrequently: true,
    });

    if (!context) {
      throw new Error("Canvas 2D rendering is unavailable in this browser.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);

    return {
      canvas,
      imageData: context.getImageData(0, 0, width, height),
      width,
      height,
      sourceWidth: bitmap.width,
      sourceHeight: bitmap.height,
    };
  } finally {
    bitmap.close();
  }
}

export function createScaledImageData(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): ImageData {
  const scaled = document.createElement("canvas");
  scaled.width = width;
  scaled.height = height;
  const context = scaled.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  if (!context) {
    throw new Error("Canvas 2D rendering is unavailable in this browser.");
  }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(canvas, 0, 0, width, height);
  const imageData = context.getImageData(0, 0, width, height);
  scaled.width = 0;
  scaled.height = 0;
  return imageData;
}

export function releaseAnalysisRaster(raster: AnalysisRaster): void {
  raster.canvas.width = 0;
  raster.canvas.height = 0;
  // ImageData is garbage-collected once this explicit copy is no longer held.
  raster.imageData = new ImageData(1, 1);
}
