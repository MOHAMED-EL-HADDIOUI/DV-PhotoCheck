"use client";

import type { RequirementsProfile } from "@/lib/requirements/profile";
import { drawCropIntoCanvas } from "./render";
import type { CropRectPx } from "./crop";

export interface JpegExportResult {
  blob: Blob;
  fileName: string;
  width: number;
  height: number;
  quality: number;
  byteSize: number;
  generatedAt: string;
}

const MIN_QUALITY = 0.4;
const MAX_QUALITY = 0.98;
const SEARCH_ITERATIONS = 9;

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(
            new Error(
              "The browser could not encode a JPEG. Try a different browser or close other tabs and retry.",
            ),
          );
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

function fileStamp(date: Date): string {
  return date
    .toISOString()
    .replaceAll(/[:.]/g, "-")
    .slice(0, 19);
}

/**
 * Create an exact-size sRGB canvas export and search for the highest JPEG
 * quality that remains at or below the profile byte limit. The browser's
 * encoder always writes a plain JPEG with no source metadata.
 */
export async function createCompliantJpeg(options: {
  sourceCanvas: HTMLCanvasElement;
  crop: CropRectPx;
  profile: RequirementsProfile;
}): Promise<JpegExportResult> {
  const { sourceCanvas, crop, profile } = options;
  const width = profile.technical.outputWidthPx;
  const height = profile.technical.outputHeightPx;
  const maxBytes = profile.technical.maxFileBytes;
  const output = drawCropIntoCanvas(sourceCanvas, crop, width, height);

  let bestBlob = await canvasToJpeg(output, MIN_QUALITY);
  let bestQuality = MIN_QUALITY;

  if (bestBlob.size > maxBytes) {
    throw new Error(
      `Even the lowest safe JPEG quality produced ${bestBlob.size.toLocaleString()} bytes, over the ${maxBytes.toLocaleString()}-byte limit. Choose a simpler background or retake the photo.`,
    );
  }

  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  const highest = await canvasToJpeg(output, MAX_QUALITY);
  if (highest.size <= maxBytes) {
    bestBlob = highest;
    bestQuality = MAX_QUALITY;
  } else {
    for (let attempt = 0; attempt < SEARCH_ITERATIONS; attempt += 1) {
      const quality = (low + high) / 2;
      const blob = await canvasToJpeg(output, quality);
      if (blob.size <= maxBytes) {
        low = quality;
        bestBlob = blob;
        bestQuality = quality;
      } else {
        high = quality;
      }
    }
  }

  const generatedAt = new Date().toISOString();
  return {
    blob: bestBlob,
    fileName: `dv-photocheck-600x600-${fileStamp(new Date(generatedAt))}.jpg`,
    width,
    height,
    quality: Math.round(bestQuality * 1000) / 1000,
    byteSize: bestBlob.size,
    generatedAt,
  };
}
