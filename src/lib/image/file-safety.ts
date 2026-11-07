import { getActiveRequirementsProfile } from "@/lib/requirements/profile";
import type { DetectedFileType } from "./format";
import { detectImageFormat, readEncodedDimensions } from "./format";

export class ImageValidationError extends Error {
  readonly code:
    | "EMPTY_FILE"
    | "FILE_TOO_LARGE"
    | "UNSUPPORTED_FORMAT"
    | "DIMENSIONS_UNREADABLE"
    | "PIXEL_LIMIT"
    | "DECODE_FAILED";

  constructor(code: ImageValidationError["code"], message: string) {
    super(message);
    this.name = "ImageValidationError";
    this.code = code;
  }
}

export interface UploadInspection {
  file: File;
  detected: DetectedFileType;
  width: number;
  height: number;
}

const HEADER_BYTES_TO_INSPECT = 4 * 1024 * 1024;

/**
 * Content-based upload checks. The decorative extension is never trusted.
 * Decompression-bomb protection rejects images whose encoded dimensions cannot
 * be established before decoding.
 */
export async function inspectUploadFile(
  file: File,
  options: {
    maxUploadBytes?: number;
    maxSourcePixels?: number;
  } = {},
): Promise<UploadInspection> {
  const profile = getActiveRequirementsProfile();
  const maxUploadBytes = options.maxUploadBytes ?? profile.technical.maxUploadBytes;
  const maxSourcePixels =
    options.maxSourcePixels ?? profile.technical.maxSourcePixels;

  if (file.size === 0) {
    throw new ImageValidationError(
      "EMPTY_FILE",
      "This file is empty. Choose a JPEG, PNG, or WebP image.",
    );
  }

  if (file.size > maxUploadBytes) {
    throw new ImageValidationError(
      "FILE_TOO_LARGE",
      `This file is larger than the ${Math.round(maxUploadBytes / (1024 * 1024))} MB local safety limit. Choose a smaller image.`,
    );
  }

  const header = new Uint8Array(
    await file.slice(0, HEADER_BYTES_TO_INSPECT).arrayBuffer(),
  );
  const detected = detectImageFormat(header);
  if (!detected) {
    throw new ImageValidationError(
      "UNSUPPORTED_FORMAT",
      "The file content is not a supported JPEG, PNG, or WebP image. Renaming a file does not change its format.",
    );
  }

  const encodedDimensions = readEncodedDimensions(header, detected.format);
  if (!encodedDimensions) {
    throw new ImageValidationError(
      "DIMENSIONS_UNREADABLE",
      "The image dimensions could not be read before decoding. Re-save this image as a standard JPEG, PNG, or WebP and try again.",
    );
  }

  if (encodedDimensions.width * encodedDimensions.height > maxSourcePixels) {
    throw new ImageValidationError(
      "PIXEL_LIMIT",
      `This image is ${encodedDimensions.width} × ${encodedDimensions.height} pixels, above the ${(maxSourcePixels / 1_000_000).toFixed(0)} megapixel safety limit. Choose a smaller image.`,
    );
  }

  return {
    file,
    detected,
    width: encodedDimensions.width,
    height: encodedDimensions.height,
  };
}

export async function canDecodeImage(file: File): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    bitmap.close();
    return true;
  } catch {
    return false;
  }
}

export async function assertSafeUpload(file: File): Promise<UploadInspection> {
  const inspection = await inspectUploadFile(file);
  const decodable = await canDecodeImage(inspection.file);
  if (!decodable) {
    throw new ImageValidationError(
      "DECODE_FAILED",
      "The image could not be decoded. It may be corrupt or use an unsupported encoding.",
    );
  }
  return inspection;
}
