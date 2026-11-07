import type { RequirementsProfile } from "@/lib/requirements/profile";
import type {
  UserConfirmations,
  ValidationCheck,
} from "@/types/validation";

export function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function subtractCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() - months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function formatIsoDateLong(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function userCheck(
  check: Omit<ValidationCheck, "verification" | "method">,
): ValidationCheck {
  return {
    ...check,
    verification: "user-confirmed",
    method: "User confirmation — not verified by image analysis",
  };
}

export function validateConfirmations(
  confirmations: UserConfirmations,
  profile: RequirementsProfile,
  now = new Date(),
): ValidationCheck[] {
  const months = profile.authenticity.freshWithinMonths;
  const today = startOfUtcDay(now);
  const earliest = subtractCalendarMonths(today, months);
  const photoDate = parseIsoDate(confirmations.photoDate);

  let dateStatus: ValidationCheck["status"] = "review";
  let dateMeasured = "No photo date entered";
  let dateExplanation =
    "The photo date is not checked by computer vision. Enter the date the photograph was taken so the six-month freshness requirement can be assessed from your statement.";
  let dateCorrection =
    "Enter the date the photo was taken, or use a photo taken within the last six months.";

  if (photoDate) {
    dateMeasured = `Reported photo date: ${formatIsoDateLong(photoDate)}`;
    if (photoDate.getTime() > today.getTime()) {
      dateStatus = "fail";
      dateExplanation =
        "The date you entered is in the future, so it cannot satisfy the six-month freshness requirement.";
      dateCorrection = "Enter the correct capture date or use a valid recent photo.";
    } else if (photoDate.getTime() < earliest.getTime()) {
      dateStatus = "fail";
      dateExplanation = `The date you entered is more than ${months} months before today. The photograph is not fresh enough under the stated requirements.`;
      dateCorrection = "Use a photograph taken within the last six months.";
    } else {
      dateStatus = "pass";
      dateExplanation = `Based on the date you entered, the photo is within the last ${months} months. This was not verified from EXIF metadata or by image analysis.`;
      dateCorrection = "No action needed if the date you entered is accurate.";
    }
  }

  return [
    userCheck({
      id: "CONF-01",
      title: "Taken within the last six months",
      requirement: "The photograph must have been taken within the last six months.",
      category: "confirmation",
      status: dateStatus,
      measured: dateMeasured,
      expected: `On or after ${formatIsoDateLong(earliest)}`,
      explanation: dateExplanation,
      correction: dateCorrection,
    }),
    userCheck({
      id: "CONF-02",
      title: "Reflects current appearance",
      requirement:
        "The photograph must reflect the applicant's current appearance.",
      category: "confirmation",
      status: confirmations.appearanceCurrent ? "pass" : "review",
      measured: confirmations.appearanceCurrent
        ? "Confirmed by you"
        : "Not yet confirmed",
      expected: "Your confirmation",
      explanation:
        "A model cannot establish whether a photograph reflects your current appearance. This status is based only on your confirmation.",
      correction: confirmations.appearanceCurrent
        ? "No action needed."
        : "Confirm that the photo reflects your current appearance, or use a current photograph.",
    }),
    userCheck({
      id: "CONF-03",
      title: "Not reused from a previous DV entry",
      requirement:
        "The same photograph must not have been submitted in a previous DV program year.",
      category: "confirmation",
      status: confirmations.notPreviouslySubmitted ? "pass" : "review",
      measured: confirmations.notPreviouslySubmitted
        ? "Confirmed by you"
        : "Not yet confirmed",
      expected: "Your confirmation",
      explanation:
        "DV PhotoCheck has no database of prior applications and cannot check this requirement. This status is based only on your confirmation.",
      correction: confirmations.notPreviouslySubmitted
        ? "No action needed."
        : "Confirm that this photo was never used in a previous DV entry, or take a new photograph.",
    }),
    userCheck({
      id: "CONF-04",
      title: "No appearance-changing manipulation",
      requirement:
        "The photograph must not be digitally altered to change the applicant's appearance.",
      category: "confirmation",
      status: confirmations.noAppearanceAlteration ? "pass" : "review",
      measured: confirmations.noAppearanceAlteration
        ? "Confirmed by you"
        : "Not yet confirmed",
      expected: "Your confirmation",
      explanation:
        "This tool never performs beautification, face reconstruction, skin retouching, generative background replacement, or facial modification. Cropping, rotation, resizing, and JPEG compression do not change facial appearance. You must confirm that the original photo was not otherwise manipulated.",
      correction: confirmations.noAppearanceAlteration
        ? "No action needed."
        : "Confirm the photo has no appearance-changing edits. If it does, use the unedited original.",
    }),
    userCheck({
      id: "ACC-01",
      title: "No eyeglasses or sunglasses",
      requirement:
        "The photograph must not show eyeglasses, sunglasses, or other eyewear, except for permitted medical reasons documented to the government.",
      category: "accessories",
      status: confirmations.noEyewear ? "pass" : "review",
      measured: confirmations.noEyewear
        ? "Confirmed by you"
        : "Manual verification not yet confirmed",
      expected: "No eyewear visible",
      explanation:
        "Automatic eyewear detection is not reliable across frames, glare, and face shapes. This requirement is therefore presented for manual confirmation rather than guessed by the model.",
      correction: confirmations.noEyewear
        ? "No action needed."
        : "Remove glasses before taking a new photo. Do not digitally erase eyewear.",
    }),
    userCheck({
      id: "ACC-02",
      title: "No headphones or wireless devices",
      requirement:
        "The photograph must not show headphones, headsets, wireless hands-free devices, or similar accessories.",
      category: "accessories",
      status: confirmations.noHeadphones ? "pass" : "review",
      measured: confirmations.noHeadphones
        ? "Confirmed by you"
        : "Manual verification not yet confirmed",
      expected: "No headphones or wireless devices visible",
      explanation:
        "Headphones and small wireless devices are not reliably identifiable from a single portrait with local computer vision. Confirm this manually.",
      correction: confirmations.noHeadphones
        ? "No action needed."
        : "Remove headphones or earpieces and retake the photograph.",
    }),
    userCheck({
      id: "ACC-03",
      title: "Normal everyday clothing",
      requirement:
        "The applicant should wear normal everyday clothing. Uniforms are not permitted, except permitted religious clothing worn daily.",
      category: "accessories",
      status: confirmations.everydayClothing ? "pass" : "review",
      measured: confirmations.everydayClothing
        ? "Confirmed by you"
        : "Manual verification not yet confirmed",
      expected: "Everyday clothing; no uniform",
      explanation:
        "Clothing category cannot be established reliably by this local vision stack. Religious attire is permitted; ordinary uniforms are not.",
      correction: confirmations.everydayClothing
        ? "No action needed."
        : "Confirm you are wearing everyday clothing, not a uniform. Permitted religious attire worn daily is acceptable.",
    }),
    userCheck({
      id: "ACC-04",
      title: "Head covering leaves the face unobscured",
      requirement:
        "Head coverings that obscure the face are not permitted. Religious head coverings worn daily are permitted when the full face is visible and no shadows obscure the face.",
      category: "accessories",
      status: confirmations.headwearCompliant ? "pass" : "review",
      measured: confirmations.headwearCompliant
        ? "Confirmed by you"
        : "Manual verification not yet confirmed",
      expected:
        "No head covering, or a permitted daily religious covering that leaves the face fully visible",
      explanation:
        "The app does not treat religious headwear as a violation. This check requires you to confirm the face is fully visible and not shadowed. Computer vision does not evaluate religious purpose.",
      correction: confirmations.headwearCompliant
        ? "No action needed."
        : "If there is a head covering, confirm it is worn daily for religious reasons, leaves the full face visible, and casts no shadow. Otherwise retake without it.",
    }),
  ];
}
