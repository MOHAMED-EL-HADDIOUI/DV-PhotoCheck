import type { UserConfirmations } from "@/types/validation";

export const EMPTY_CONFIRMATIONS: UserConfirmations = {
  photoDate: "",
  appearanceCurrent: false,
  notPreviouslySubmitted: false,
  noAppearanceAlteration: false,
  noEyewear: false,
  noHeadphones: false,
  everydayClothing: false,
  headwearCompliant: false,
};

export const CONFIRMATION_LABELS: ReadonlyArray<{
  key: keyof Omit<UserConfirmations, "photoDate">;
  label: string;
  description: string;
}> = [
  {
    key: "appearanceCurrent",
    label: "This photo reflects my current appearance",
    description:
      "A model cannot compare a photo with how you look today. This is your statement only.",
  },
  {
    key: "notPreviouslySubmitted",
    label:
      "This photo has not been submitted in a previous DV program year",
    description:
      "DV PhotoCheck has no database of past entries and cannot check reuse.",
  },
  {
    key: "noAppearanceAlteration",
    label:
      "My appearance was not digitally altered in the original photo",
    description:
      "Cropping, rotation, resizing, and JPEG compression do not change facial appearance. Retouching, beautification, and generative replacement do.",
  },
  {
    key: "noEyewear",
    label: "I am not wearing eyeglasses or sunglasses",
    description:
      "Eyewear can cause glare and shadows. Remove it and retake the photo rather than erasing it digitally.",
  },
  {
    key: "noHeadphones",
    label:
      "I am not wearing headphones, a headset, or a wireless hands-free device",
    description:
      "Small devices are not reliably detected, so this needs your manual confirmation.",
  },
  {
    key: "everydayClothing",
    label: "I am wearing normal everyday clothing, not a uniform",
    description:
      "Everyday religious attire worn daily is acceptable. Ordinary uniforms are not.",
  },
  {
    key: "headwearCompliant",
    label:
      "Any head covering is worn daily for religious reasons, leaves my full face visible, and casts no shadow",
    description:
      "The app does not treat religious headwear as a violation. If there is no head covering, confirm this statement as well.",
  },
];

export function allConfirmationsComplete(
  confirmations: UserConfirmations,
): boolean {
  return (
    confirmations.photoDate.trim().length > 0 &&
    CONFIRMATION_LABELS.every(({ key }) => confirmations[key])
  );
}
