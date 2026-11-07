import type { RequirementsProfile } from "@/lib/requirements/profile";
import { formatBytes } from "@/lib/requirements/profile";
import type { ColorSpaceInspection, DetectedFileType } from "@/lib/image/format";
import type { ValidationCheck } from "@/types/validation";

export interface FileValidationInput {
  fileName: string;
  fileSize: number;
  declaredMimeType: string;
  detected: DetectedFileType | null;
  width: number;
  height: number;
  colorSpace: ColorSpaceInspection;
  chromaP95: number;
  decodePassed: boolean;
}

function chk(
  check: Omit<ValidationCheck, "category" | "verification" | "method"> & {
    category?: ValidationCheck["category"];
    method?: string;
  },
): ValidationCheck {
  return {
    category: "technical",
    verification: "automated",
    method: "Deterministic file inspection and image decoding",
    ...check,
  };
}

/**
 * Technical checks describe the uploaded file as it exists now. An editor
 * export is re-analysed separately, so a source PNG can fail here while the
 * final JPEG export still pass.
 */
export function validateFileSpecs(
  input: FileValidationInput,
  profile: RequirementsProfile,
): ValidationCheck[] {
  const { technical } = profile;
  const formatLabel = input.detected?.label ?? "Unknown";
  const isJpeg = input.detected?.mimeType === profile.technical.requiredSubmissionMimeType;
  const sizeKb = input.fileSize / 1024;
  const maxKb = technical.maxFileBytes / 1024;
  const exactDimensions =
    input.width === technical.outputWidthPx &&
    input.height === technical.outputHeightPx;
  const aspectRatio =
    input.width > 0 && input.height > 0
      ? input.width / input.height
      : 0;
  const squareTolerance = 1 / Math.max(input.width, input.height, 1);
  const isSquare = Math.abs(aspectRatio - 1) <= Math.max(0.005, squareTolerance);
  const colorStatus =
    input.chromaP95 <= 0.025
      ? "fail"
      : input.chromaP95 <= 0.05
        ? "review"
        : "pass";

  const checks: ValidationCheck[] = [
    chk({
      id: "TECH-01",
      title: "Readable image",
      requirement:
        "The file must be a valid, uncorrupted image that can be decoded.",
      status: input.decodePassed ? "pass" : "fail",
      measured: input.decodePassed
        ? `${formatLabel} decoded at ${input.width} × ${input.height} px`
        : "The image could not be decoded",
      expected: "A complete, readable image file",
      explanation: input.decodePassed
        ? "Browser image decoding completed without errors and dimensions were read from the decoded pixels."
        : "The file could not be decoded. Renaming or converting a corrupt file is not safe.",
      correction: input.decodePassed
        ? "No action needed."
        : "Upload a fresh, uncorrupted JPEG, PNG, or WebP image.",
      blocksExport: true,
    }),
    chk({
      id: "TECH-02",
      title: "JPEG submission format",
      requirement: "The submitted photograph must be a JPEG/JPG file.",
      status: isJpeg ? "pass" : "fail",
      measured: formatLabel,
      expected: "JPEG",
      explanation: isJpeg
        ? "Content-based inspection confirms a JPEG file. The file extension is not trusted."
        : "The file content is not JPEG. Renaming the extension does not convert the format.",
      correction: isJpeg
        ? "No action needed."
        : "Use the photo editor to export a real JPEG, or convert the image in a trusted image editor.",
      blocksExport: true,
    }),
    chk({
      id: "TECH-03",
      title: "Exact output dimensions",
      requirement:
        "The DV entry photograph must be exactly 600 × 600 pixels.",
      status: exactDimensions ? "pass" : "fail",
      measured: `${input.width} × ${input.height} px`,
      expected: `${technical.outputWidthPx} × ${technical.outputHeightPx} px`,
      explanation: exactDimensions
        ? "The decoded image has the required square dimensions."
        : "This is the current source file. The editor can create an exact 600 × 600 export without changing the person's appearance.",
      correction: exactDimensions
        ? "No action needed."
        : "Open the editor to crop and resize to a 600 × 600 JPEG export.",
      blocksExport: true,
    }),
    chk({
      id: "TECH-04",
      title: "Square aspect ratio",
      requirement: "The photograph must be square.",
      status: isSquare ? "pass" : "fail",
      measured:
        input.width > 0 && input.height > 0
          ? `${input.width}:${input.height}`
          : "Unknown",
      expected: "1:1 (square)",
      explanation: isSquare
        ? "The decoded image is square or within one source pixel of square."
        : "The image is not square. A square export is required.",
      correction: isSquare
        ? "No action needed."
        : "Crop the image to a square composition, keeping the full head inside the frame.",
      blocksExport: true,
    }),
    chk({
      id: "TECH-05",
      title: "File size limit",
      requirement:
        "The JPEG file must not exceed 240,000 bytes (240 KB).",
      status:
        input.fileSize <= technical.maxFileBytes ? "pass" : "fail",
      measured: `${formatBytes(input.fileSize)} (${input.fileSize.toLocaleString()} bytes)`,
      expected: `≤ ${formatBytes(technical.maxFileBytes)} (${technical.maxFileBytes.toLocaleString()} bytes)`,
      explanation:
        input.fileSize <= technical.maxFileBytes
          ? "The current file is within the conservative 240,000-byte limit."
          : `The current file is ${(sizeKb - maxKb).toFixed(1)} KB over the limit. The editor can compress the JPEG while preserving the 600 × 600 dimensions.`,
      correction:
        input.fileSize <= technical.maxFileBytes
          ? "No action needed."
          : "Export from the photo editor, which searches for the highest JPEG quality that stays under 240,000 bytes.",
      blocksExport: true,
    }),
    chk({
      id: "TECH-06",
      title: "Color photograph",
      requirement: "The photograph must be a color image in 24-bit color.",
      status: colorStatus,
      measured: `Chroma P95: ${(input.chromaP95 * 255).toFixed(1)}/255`,
      expected: "Visible color information",
      explanation:
        colorStatus === "pass"
          ? "The image contains measurable color information across its pixels."
          : colorStatus === "review"
            ? "Very little color information was detected. The image may be effectively monochrome."
            : "The image appears to be grayscale or contains no measurable color information.",
      correction:
        colorStatus === "pass"
          ? "No action needed."
          : "Use an original color photograph. The editor does not invent color where none exists.",
      blocksExport: colorStatus !== "pass",
    }),
    chk({
      id: "TECH-07",
      title: "sRGB color handling",
      requirement:
        "The image should use the sRGB color space where this can be verified.",
      status:
        input.colorSpace.hasIccProfile && !input.colorSpace.likelySrgb
          ? "review"
          : "pass",
      measured: input.colorSpace.description,
      expected: "sRGB",
      explanation:
        input.colorSpace.hasIccProfile && !input.colorSpace.likelySrgb
          ? "A color profile exists, but it could not be identified as sRGB. Browsers color-manage images during display and export, but verify the exported colors visually."
          : "No conflicting color profile was detected. Untagged images are decoded as sRGB, and the editor writes an sRGB JPEG.",
      correction:
        input.colorSpace.hasIccProfile && !input.colorSpace.likelySrgb
          ? "Compare the exported JPEG with the original and use the editor's sRGB export. If colors change visibly, prepare the photo in an sRGB workflow."
          : "No action needed.",
    }),
  ];

  return checks;
}
