import type {
  PhotoAnalysis,
  UserConfirmations,
  ValidationCheck,
} from "@/types/validation";
import { getRequirementsProfile } from "@/lib/requirements/profile";
import { validateConfirmations } from "@/lib/validation/confirmation";

/**
 * Rebuild the user-confirmed half of a report from the current form values.
 * Automated evidence is preserved exactly as analysed. Keeping these separate
 * prevents a checkbox change from ever being described as a new CV result.
 */
export function withCurrentConfirmations(
  analysis: PhotoAnalysis,
  confirmations: UserConfirmations,
  now = new Date(),
): PhotoAnalysis {
  const profile = getRequirementsProfile(analysis.requirementsProfileId);
  const automatedChecks = analysis.checks.filter(
    (check) => check.verification === "automated",
  );
  const userChecks = validateConfirmations(confirmations, profile, now);
  const checks: ValidationCheck[] = [...automatedChecks, ...userChecks];

  return {
    ...analysis,
    checks,
  };
}
