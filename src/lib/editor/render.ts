"use client";

import { rotatedDimensions, type CropRectPx, type QuarterTurn } from "./crop";

const MAX_EDITOR_DIMENSION = 2_400;

async function decodeBitmap(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(file);
  }
}

/**
 * Decode a fresh bitmap from the original file and draw an oriented working
 * copy. The bitmap is closed immediately. Every editor change is rendered from
 * this working copy; the source file itself is never modified.
 */
export async function createOrientedEditorCanvas(
  file: Blob,
  rotation: QuarterTurn,
): Promise<HTMLCanvasElement> {
  const bitmap = await decodeBitmap(file);
  try {
    const oriented = rotatedDimensions(bitmap.width, bitmap.height, rotation);
    const scale = Math.min(
      1,
      MAX_EDITOR_DIMENSION / Math.max(oriented.width, oriented.height),
    );
    const width = Math.max(1, Math.round(oriented.width * scale));
    const height = Math.max(1, Math.round(oriented.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", {
      alpha: false,
      willReadFrequently: false,
    });

    if (!context) {
      throw new Error("Canvas 2D rendering is unavailable in this browser.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(
      bitmap,
      (-bitmap.width * scale) / 2,
      (-bitmap.height * scale) / 2,
      bitmap.width * scale,
      bitmap.height * scale,
    );
    context.restore();
    return canvas;
  } finally {
    bitmap.close();
  }
}

/**
 * Render the selected square crop to an output canvas. Only cropping, rotation
 * (already baked into the oriented source), and high-quality resampling occur.
 */
export function drawCropIntoCanvas(
  source: HTMLCanvasElement,
  crop: CropRectPx,
  outputWidth: number,
  outputHeight: number,
): HTMLCanvasElement {
  const output = document.createElement("canvas");
  output.width = outputWidth;
  output.height = outputHeight;
  const context = output.getContext("2d", { alpha: false });
  if (!context) {
    throw new Error("Canvas 2D rendering is unavailable in this browser.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, outputWidth, outputHeight);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    crop.x,
    crop.y,
    crop.size,
    crop.size,
    0,
    0,
    outputWidth,
    outputHeight,
  );
  return output;
}

/**
 * Draw the editor preview: the oriented image, a dimmed area outside the crop,
 * rule-of-thirds guides, and eye-level reference line. This preview is for
 * framing only and is not used to judge the final image.
 */
export function drawEditorScene(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  crop: CropRectPx,
  eyeLineY: number | null,
): void {
  if (canvas.width !== source.width || canvas.height !== source.height) {
    canvas.width = source.width;
    canvas.height = source.height;
  }
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0);

  context.fillStyle = "rgba(9, 24, 19, 0.58)";
  context.fillRect(0, 0, canvas.width, crop.y);
  context.fillRect(0, crop.y + crop.size, canvas.width, canvas.height - crop.y - crop.size);
  context.fillRect(0, crop.y, crop.x, crop.size);
  context.fillRect(
    crop.x + crop.size,
    crop.y,
    canvas.width - crop.x - crop.size,
    crop.size,
  );

  context.strokeStyle = "rgba(255, 255, 255, 0.92)";
  context.lineWidth = Math.max(2, canvas.width / 360);
  context.strokeRect(
    crop.x + context.lineWidth / 2,
    crop.y + context.lineWidth / 2,
    crop.size - context.lineWidth,
    crop.size - context.lineWidth,
  );

  context.strokeStyle = "rgba(255, 255, 255, 0.42)";
  context.lineWidth = Math.max(1, canvas.width / 900);
  for (let i = 1; i <= 2; i += 1) {
    const offset = (crop.size * i) / 3;
    context.beginPath();
    context.moveTo(crop.x + offset, crop.y);
    context.lineTo(crop.x + offset, crop.y + crop.size);
    context.stroke();
    context.beginPath();
    context.moveTo(crop.x, crop.y + offset);
    context.lineTo(crop.x + crop.size, crop.y + offset);
    context.stroke();
  }

  if (eyeLineY !== null) {
    const y = eyeLineY * canvas.height;
    context.setLineDash([canvas.width / 100, canvas.width / 150]);
    context.strokeStyle = "rgba(250, 204, 86, 0.85)";
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(canvas.width, y);
    context.stroke();
    context.setLineDash([]);
  }

  const handleSize = Math.max(14, canvas.width / 48);
  context.fillStyle = "rgba(255, 255, 255, 0.95)";
  for (const [x, y] of [
    [crop.x, crop.y],
    [crop.x + crop.size, crop.y],
    [crop.x, crop.y + crop.size],
    [crop.x + crop.size, crop.y + crop.size],
  ]) {
    context.fillRect(
      x - handleSize / 2,
      y - handleSize / 2,
      handleSize,
      handleSize,
    );
  }
}
