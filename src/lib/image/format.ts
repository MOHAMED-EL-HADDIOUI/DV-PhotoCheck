export type SupportedImageFormat = "jpeg" | "png" | "webp";

export interface DetectedFileType {
  format: SupportedImageFormat;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  label: string;
}

export interface EncodedImageDimensions {
  width: number;
  height: number;
  source: "header";
}

function startsWith(data: Uint8Array, bytes: readonly number[]): boolean {
  if (data.length < bytes.length) return false;
  return bytes.every((byte, index) => data[index] === byte);
}

/**
 * Detect image type from content, never from the filename or declared MIME
 * type. Only formats the app can safely decode and export qualify.
 */
export function detectImageFormat(data: Uint8Array): DetectedFileType | null {
  if (startsWith(data, [0xff, 0xd8, 0xff])) {
    return { format: "jpeg", mimeType: "image/jpeg", label: "JPEG" };
  }

  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { format: "png", mimeType: "image/png", label: "PNG" };
  }

  if (
    data.length >= 12 &&
    String.fromCharCode(...data.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...data.subarray(8, 12)) === "WEBP"
  ) {
    return { format: "webp", mimeType: "image/webp", label: "WebP" };
  }

  return null;
}

function readUint16BigEndian(data: Uint8Array, offset: number): number {
  return (data[offset] << 8) | data[offset + 1];
}

function readUint16LittleEndian(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8);
}

function readUint24LittleEndian(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16);
}

function parseJpegDimensions(data: Uint8Array): EncodedImageDimensions | null {
  let offset = 2;

  while (offset + 9 < data.length) {
    if (data[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    let marker = data[offset + 1];
    offset += 2;

    // Padding bytes may occur between markers.
    while (marker === 0xff && offset < data.length) {
      marker = data[offset];
      offset += 1;
    }

    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) continue;
    if (marker >= 0xd0 && marker <= 0xd7) continue;
    if (marker === 0xda || offset + 2 > data.length) break;

    const segmentLength = readUint16BigEndian(data, offset);
    if (segmentLength < 2 || offset + segmentLength > data.length) break;

    const isStartOfFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isStartOfFrame) {
      const height = readUint16BigEndian(data, offset + 3);
      const width = readUint16BigEndian(data, offset + 5);
      if (width > 0 && height > 0) {
        return { width, height, source: "header" };
      }
      return null;
    }

    offset += segmentLength;
  }

  return null;
}

function parsePngDimensions(data: Uint8Array): EncodedImageDimensions | null {
  if (data.length < 24) return null;
  const width =
    (data[16] << 24) | (data[17] << 16) | (data[18] << 8) | data[19];
  const height =
    (data[20] << 24) | (data[21] << 16) | (data[22] << 8) | data[23];
  if (width <= 0 || height <= 0) return null;
  return { width, height, source: "header" };
}

function parseWebpDimensions(data: Uint8Array): EncodedImageDimensions | null {
  if (data.length < 30) return null;
  const chunkType = String.fromCharCode(...data.subarray(12, 16));

  if (chunkType === "VP8X") {
    const width = readUint24LittleEndian(data, 24) + 1;
    const height = readUint24LittleEndian(data, 27) + 1;
    return { width, height, source: "header" };
  }

  if (chunkType === "VP8 ") {
    if (data[23] !== 0x9d || data[24] !== 0x01 || data[25] !== 0x2a) {
      return null;
    }
    const width = readUint16LittleEndian(data, 26) & 0x3fff;
    const height = readUint16LittleEndian(data, 28) & 0x3fff;
    return width && height ? { width, height, source: "header" } : null;
  }

  if (chunkType === "VP8L") {
    if (data[20] !== 0x2f) return null;
    const bits = data[21] | (data[22] << 8) | (data[23] << 16) | (data[24] << 24);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height, source: "header" };
  }

  return null;
}

/**
 * Read encoded dimensions without decoding pixels. This is a first line of
 * defence against decompression bombs. Orientation metadata is applied later
 * by createImageBitmap.
 */
export function readEncodedDimensions(
  data: Uint8Array,
  format: SupportedImageFormat,
): EncodedImageDimensions | null {
  switch (format) {
    case "jpeg":
      return parseJpegDimensions(data);
    case "png":
      return parsePngDimensions(data);
    case "webp":
      return parseWebpDimensions(data);
  }
}

export interface ColorSpaceInspection {
  hasIccProfile: boolean;
  likelySrgb: boolean;
  description: string;
}

function containsAscii(
  data: Uint8Array,
  needle: string,
  start = 0,
  end = data.length,
): boolean {
  const target = new TextEncoder().encode(needle);
  const limit = Math.min(end, data.length) - target.length;
  for (let index = start; index <= limit; index += 1) {
    let matched = true;
    for (let targetIndex = 0; targetIndex < target.length; targetIndex += 1) {
      if (data[index + targetIndex] !== target[targetIndex]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

/**
 * ICC parsing is intentionally conservative. We only claim sRGB when the file
 * exposes a recognizable ICC marker. When there is no conflict the browser's
 * standard sRGB rendering pipeline is used and the editor always exports
 * through an sRGB canvas.
 */
export function inspectColorSpace(
  data: Uint8Array,
  format: SupportedImageFormat | null,
): ColorSpaceInspection {
  const hasIccProfile =
    containsAscii(data, "ICC_PROFILE") ||
    containsAscii(data, "iCCP") ||
    containsAscii(data, "cICP");

  const likelySrgb =
    containsAscii(data, "sRGB") ||
    containsAscii(data, "RGB IEC61966") ||
    containsAscii(data, "srgb");

  if (format === null) {
    return {
      hasIccProfile: false,
      likelySrgb: false,
      description: "Color profile could not be inspected.",
    };
  }

  if (hasIccProfile && likelySrgb) {
    return {
      hasIccProfile: true,
      likelySrgb: true,
      description: "Embedded ICC profile identifies an sRGB-compatible space.",
    };
  }

  if (hasIccProfile) {
    return {
      hasIccProfile: true,
      likelySrgb: false,
      description:
        "An embedded ICC profile was found but could not be identified as sRGB. The browser applies color management when preparing an export.",
    };
  }

  return {
    hasIccProfile: false,
    likelySrgb: true,
    description:
      "No conflicting embedded ICC profile detected. Browsers decode untagged images as sRGB, and the editor exports through an sRGB canvas.",
  };
}

export function getExtensionForMimeType(mimeType: string): string {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}
