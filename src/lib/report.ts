"use client";

import { getRequirementsProfile } from "@/lib/requirements/profile";
import {
  CHECK_CATEGORY_LABELS,
  countByStatus,
  getAutomatedChecks,
  getUserChecks,
  summariseChecks,
} from "@/lib/validation/status";
import type { OverallSummary, PhotoAnalysis } from "@/types/validation";
import { triggerDownload } from "@/lib/download";

export interface ValidationReport {
  schemaVersion: "1.0";
  generatedAt: string;
  application: {
    name: "DV PhotoCheck";
    version: string;
    description: string;
    reportType: "local-photo-validation";
    disclaimer: string;
  };
  privacy: {
    imageIncluded: false;
    processingLocation: "browser";
    uploadsMade: false;
    accountRequired: false;
    note: string;
  };
  requirementsProfile: {
    id: string;
    name: string;
    version: string;
    verifiedOn: string;
    sources: ReadonlyArray<{ title: string; url: string; note?: string }>;
    disclaimers: readonly string[];
  };
  overall: OverallSummary;
  technicalExportBlocked: boolean;
  counts: {
    automated: { pass: number; fail: number; review: number };
    userConfirmed: { pass: number; fail: number; review: number };
  };
  evidence: {
    analyzedAt: string;
    durationMs: number;
    metadata: PhotoAnalysis["metadata"];
    engine: PhotoAnalysis["engine"];
    modelAvailability: PhotoAnalysis["modelAvailability"];
    measurements: PhotoAnalysis["measurements"];
    exportContext?: PhotoAnalysis["exportContext"];
    warnings: string[];
  };
  checks: PhotoAnalysis["checks"];
  categories: ReadonlyArray<{
    id: string;
    label: string;
    checks: PhotoAnalysis["checks"];
  }>;
}

export function createValidationReport(analysis: PhotoAnalysis): ValidationReport {
  const profile = getRequirementsProfile(analysis.requirementsProfileId);
  const summary = summariseChecks(analysis.checks);
  const automated = getAutomatedChecks(analysis.checks);
  const user = getUserChecks(analysis.checks);
  const categories = Object.entries(CHECK_CATEGORY_LABELS)
    .map(([id, label]) => ({
      id,
      label,
      checks: analysis.checks.filter((check) => check.category === id),
    }))
    .filter((category) => category.checks.length > 0);

  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    application: {
      name: "DV PhotoCheck",
      version: "1.0.0",
      description:
        "Privacy-first, browser-local U.S. Diversity Visa photo compliance checker.",
      reportType: "local-photo-validation",
      disclaimer:
        "This report is an independent assessment, not a determination by the U.S. Department of State. A passing result does not guarantee acceptance.",
    },
    privacy: {
      imageIncluded: false,
      processingLocation: "browser",
      uploadsMade: false,
      accountRequired: false,
      note: "No photo, face crop, or biometric template is included in this report. Only rule results and the measurements listed below are present.",
    },
    requirementsProfile: {
      id: profile.id,
      name: profile.name,
      version: profile.version,
      verifiedOn: profile.verifiedOn,
      sources: profile.sources,
      disclaimers: profile.disclaimers,
    },
    overall: summary,
    technicalExportBlocked: summary.technicalExportBlocked,
    counts: {
      automated: countByStatus(automated),
      userConfirmed: countByStatus(user),
    },
    evidence: {
      analyzedAt: analysis.analyzedAt,
      durationMs: analysis.durationMs,
      metadata: analysis.metadata,
      engine: analysis.engine,
      modelAvailability: analysis.modelAvailability,
      measurements: analysis.measurements,
      ...(analysis.exportContext
        ? { exportContext: analysis.exportContext }
        : {}),
      warnings: analysis.warnings,
    },
    checks: analysis.checks,
    categories,
  };
}

export function reportFileName(analysis: PhotoAnalysis): string {
  const date = new Date(analysis.analyzedAt);
  const stamp = Number.isFinite(date.getTime())
    ? date.toISOString().replaceAll(/[:.]/g, "-").slice(0, 19)
    : "report";
  return `dv-photocheck-report-${stamp}.json`;
}

export function downloadValidationReport(analysis: PhotoAnalysis): void {
  const report = createValidationReport(analysis);
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, reportFileName(analysis));
}
