import type { NormalizedBox } from "@/types/validation";

export interface PixelRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LumaStats {
  mean: number;
  median: number;
  standardDeviation: number;
  p05: number;
  p95: number;
  clippedFraction: number;
}

export interface LumaGrid {
  values: Float32Array;
  width: number;
  height: number;
  meanLuma: number;
}

export function clampRegion(
  region: PixelRegion,
  imageWidth: number,
  imageHeight: number,
): PixelRegion {
  const x = Math.max(0, Math.min(imageWidth - 1, Math.floor(region.x)));
  const y = Math.max(0, Math.min(imageHeight - 1, Math.floor(region.y)));
  const right = Math.max(
    x + 1,
    Math.min(imageWidth, Math.ceil(region.x + region.width)),
  );
  const bottom = Math.max(
    y + 1,
    Math.min(imageHeight, Math.ceil(region.y + region.height)),
  );
  return { x, y, width: right - x, height: bottom - y };
}

export function normalizedBoxToRegion(
  box: NormalizedBox,
  imageWidth: number,
  imageHeight: number,
  paddingFraction = 0,
): PixelRegion {
  const paddingX = box.width * paddingFraction;
  const paddingY = box.height * paddingFraction;
  return clampRegion(
    {
      x: (box.left - paddingX) * imageWidth,
      y: (box.top - paddingY) * imageHeight,
      width: (box.width + paddingX * 2) * imageWidth,
      height: (box.height + paddingY * 2) * imageHeight,
    },
    imageWidth,
    imageHeight,
  );
}

export function srgbLuma(red: number, green: number, blue: number): number {
  // Perceptual weights applied to gamma-encoded sRGB values.
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function extractLumaGrid(
  imageData: ImageData,
  region: PixelRegion,
  maximumDimension = 512,
): LumaGrid {
  const bounds = clampRegion(region, imageData.width, imageData.height);
  const scale = Math.min(
    1,
    maximumDimension / Math.max(bounds.width, bounds.height),
  );
  const width = Math.max(1, Math.round(bounds.width * scale));
  const height = Math.max(1, Math.round(bounds.height * scale));
  const values = new Float32Array(width * height);
  let sum = 0;

  for (let y = 0; y < height; y += 1) {
    const sourceY = bounds.y + Math.min(bounds.height - 1, Math.floor(y / scale));
    for (let x = 0; x < width; x += 1) {
      const sourceX =
        bounds.x + Math.min(bounds.width - 1, Math.floor(x / scale));
      const index = (sourceY * imageData.width + sourceX) * 4;
      const luma = srgbLuma(
        imageData.data[index],
        imageData.data[index + 1],
        imageData.data[index + 2],
      );
      values[y * width + x] = luma;
      sum += luma;
    }
  }

  return {
    values,
    width,
    height,
    meanLuma: sum / values.length,
  };
}

export function percentile(
  sortedValues: readonly number[] | Float32Array,
  fraction: number,
): number {
  if (sortedValues.length === 0) return 0;
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.round((sortedValues.length - 1) * fraction)),
  );
  return sortedValues[index];
}

export function computeLumaStats(grid: LumaGrid): LumaStats {
  const values = Array.from(grid.values).sort((a, b) => a - b);
  const mean =
    values.reduce((accumulator, value) => accumulator + value, 0) /
    Math.max(1, values.length);
  const variance =
    values.reduce(
      (accumulator, value) => accumulator + (value - mean) ** 2,
      0,
    ) / Math.max(1, values.length);
  let clipped = 0;
  for (const value of values) {
    if (value <= 7.65 || value >= 247.35) clipped += 1;
  }

  return {
    mean: mean / 255,
    median: percentile(values, 0.5) / 255,
    standardDeviation: Math.sqrt(variance),
    p05: percentile(values, 0.05) / 255,
    p95: percentile(values, 0.95) / 255,
    clippedFraction: clipped / Math.max(1, values.length),
  };
}

export function computeChromaP95(
  imageData: ImageData,
  region: PixelRegion = {
    x: 0,
    y: 0,
    width: imageData.width,
    height: imageData.height,
  },
): number {
  const bounds = clampRegion(region, imageData.width, imageData.height);
  const total = bounds.width * bounds.height;
  const stride = Math.max(1, Math.floor(total / 250_000));
  const chromaValues: number[] = [];

  for (let y = bounds.y; y < bounds.y + bounds.height; y += 1) {
    for (let x = bounds.x; x < bounds.x + bounds.width; x += stride) {
      const index = (y * imageData.width + x) * 4;
      const red = imageData.data[index];
      const green = imageData.data[index + 1];
      const blue = imageData.data[index + 2];
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      chromaValues.push((max - min) / 255);
    }
  }

  chromaValues.sort((a, b) => a - b);
  return percentile(chromaValues, 0.95);
}

export function computeSaturation(
  red: number,
  green: number,
  blue: number,
): number {
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  return max === 0 ? 0 : (max - min) / max;
}

/** Variance of a 4-neighbour Laplacian. Higher values indicate a sharper ROI. */
export function computeLaplacianVariance(grid: LumaGrid): number {
  if (grid.width < 3 || grid.height < 3) return 0;
  const laplacians: number[] = [];
  const { values, width, height } = grid;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const center = values[y * width + x];
      const laplacian =
        4 * center -
        values[y * width + x - 1] -
        values[y * width + x + 1] -
        values[(y - 1) * width + x] -
        values[(y + 1) * width + x];
      laplacians.push(laplacian);
    }
  }

  if (laplacians.length === 0) return 0;
  const mean =
    laplacians.reduce((accumulator, value) => accumulator + value, 0) /
    laplacians.length;
  return (
    laplacians.reduce(
      (accumulator, value) => accumulator + (value - mean) ** 2,
      0,
    ) / laplacians.length
  );
}

/**
 * A coarse JPEG blocking estimate. A ratio near 1 means gradients at 8-pixel
 * boundaries are no stronger than elsewhere. The metric is intentionally
 * flagged as an estimate, not a definitive quality verdict.
 */
export function estimateBlockiness(grid: LumaGrid): number {
  if (grid.width < 16 || grid.height < 16) return 1;
  const { values, width, height } = grid;
  let boundarySum = 0;
  let boundaryCount = 0;
  let allSum = 0;
  let allCount = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 1; x < width; x += 1) {
      const difference = Math.abs(
        values[y * width + x] - values[y * width + x - 1],
      );
      allSum += difference;
      allCount += 1;
      if (x % 8 === 0) {
        boundarySum += difference;
        boundaryCount += 1;
      }
    }
  }

  const allAverage = allSum / Math.max(1, allCount);
  const boundaryAverage = boundarySum / Math.max(1, boundaryCount);
  if (allAverage < 0.5) return 1;
  return boundaryAverage / allAverage;
}
