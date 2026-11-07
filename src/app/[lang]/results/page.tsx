"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ChevronRight,
  CircleHelp,
  Crop,
  FileText,
  LockKeyhole,
  RefreshCcw,
  RotateCcw,
  ScanFace,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCard,
} from "@/components/check-card";
import { ConfirmationForm } from "@/components/confirmation-form";
import { OverallSummaryPanel } from "@/components/overall-summary";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { ReportButtons } from "@/components/report-buttons";
import { SessionMissing } from "@/components/session-missing";
import { WorkflowSteps } from "@/components/workflow-steps";
import { withCurrentConfirmations } from "@/lib/analysis/apply-confirmations";
import { getRequirementsProfile } from "@/lib/requirements/profile";
import {
  CHECK_CATEGORY_LABELS,
  CHECK_CATEGORY_ORDER,
  countByStatus,
  getNextSteps,
  groupChecksByCategory,
  summariseChecks,
} from "@/lib/validation/status";
import { usePhotoSession } from "@/providers/session-provider";
import type { ValidationStatus } from "@/types/validation";
import { useT, useLocale } from "@/i18n/provider";
import { LocalizedLink as Link } from "@/i18n/link";
import {
  formatBytesLocalized,
  formatDate,
  formatNumber,
  localizePath,
} from "@/i18n/format";
import { cn } from "@/lib/utils";

type CheckFilter = "all" | ValidationStatus;

function formatPercent(
  value: number | null,
  digits: number,
  notMeasured: string,
  locale: Parameters<typeof formatNumber>[1],
): string {
  return value === null
    ? notMeasured
    : `${formatNumber(value, locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })}%`;
}

export default function ResultsPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const {
    source,
    analysis,
    confirmations,
    updateConfirmations,
    resetSession,
  } = usePhotoSession();
  const [filter, setFilter] = useState<CheckFilter>("all");

  const reportAnalysis = useMemo(
    () =>
      analysis && analysis.sourceId === source?.id
        ? withCurrentConfirmations(analysis, confirmations)
        : null,
    [analysis, confirmations, source?.id],
  );

  const summary = useMemo(
    () =>
      reportAnalysis
        ? summariseChecks(reportAnalysis.checks)
        : null,
    [reportAnalysis],
  );

  if (!source) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("No photo is loaded")}
          description={t(
            "Start a local check to see a report. Sessions are intentionally not persisted across page reloads.",
          )}
        />
      </div>
    );
  }

  if (!reportAnalysis || !summary) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("This photo has not been analysed")}
          description={t(
            "Run the local analysis first. Your selected photo is still held in this tab, ready to go.",
          )}
          actionHref="/analysis"
          actionLabel={t("Run local analysis")}
        />
      </div>
    );
  }

  const profile = getRequirementsProfile(reportAnalysis.requirementsProfileId);
  const counts = countByStatus(reportAnalysis.checks);
  const grouped = groupChecksByCategory(reportAnalysis.checks);
  const nextSteps = getNextSteps(reportAnalysis.checks);
  const measurements = reportAnalysis.measurements;
  const filterOptions: Array<{ id: CheckFilter; label: string; count: number }> = [
    { id: "all", label: "All checks", count: reportAnalysis.checks.length },
    { id: "fail", label: "Need correction", count: counts.fail },
    { id: "review", label: "Need review", count: counts.review },
    { id: "pass", label: "Passed", count: counts.pass },
  ];

  function clearAndRestart() {
    if (
      !window.confirm(
        t("Remove this photo, report, and export from memory and start over?"),
      )
    ) {
      return;
    }
    resetSession();
    router.push(localizePath(locale, "/upload"));
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="results" className="mb-9 max-w-3xl" />

      <PageHeading
        eyebrow={t("Step 4 · Review")}
        title={t("Your photo, rule by rule.")}
        description={t(
          "Read the automated evidence, complete the statements only you can confirm, and prepare a final export only when the file is ready.",
        )}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link href="/analysis">
                <RefreshCcw aria-hidden="true" />
                {t("Re-open analysis")}
              </Link>
            </Button>
          </div>
        }
      />

      <div className="mt-8">
        <OverallSummaryPanel summary={summary} />
      </div>

      {summary.technicalExportBlocked ? (
        <Alert variant="warning" className="mt-4">
          <TriangleAlert aria-hidden="true" />
          <div>
            <AlertTitle>
              {t("The source file is not yet submission-ready")}
            </AlertTitle>
            <AlertDescription>
              {t(
                "It does not pass one or more technical requirements — usually exact dimensions, JPEG format, or the 240,000-byte limit. That does not mean the photo is unusable: the editor can crop and compress it, and every technical check will run again on the exported JPEG.",
              )}
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="no-print mt-5 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/editor">
            <Crop aria-hidden="true" />
            {summary.technicalExportBlocked
              ? t("Prepare a compliant export")
              : t("Continue to final export")}
            <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
        <ReportButtons analysis={reportAnalysis} />
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={clearAndRestart}
        >
          <Trash2 aria-hidden="true" />
          {t("Clear session")}
        </Button>
      </div>

      <div className="mt-10 grid items-start gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
        <div className="min-w-0">
          <ConfirmationForm
            confirmations={confirmations}
            onChange={updateConfirmations}
          />

          <section className="mt-12" aria-labelledby="detailed-checks-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary">
                  {t("Full report")}
                </p>
                <h2
                  id="detailed-checks-heading"
                  className="mt-1 font-serif text-[1.65rem] font-semibold tracking-[-0.025em]"
                >
                  {t("Detailed checks")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(
                    "Automated and user-confirmed evidence are labelled separately.",
                  )}
                </p>
              </div>
              <div
                className="no-print flex flex-wrap gap-1.5"
                role="group"
                aria-label={t("Filter checks by status")}
              >
                {filterOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={filter === option.id}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      filter === option.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-primary/35 hover:text-foreground",
                    )}
                  >
                    {t(option.label)}{" "}
                    <span className="tabular-nums opacity-75">
                      {formatNumber(option.count, locale)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-8">
              {CHECK_CATEGORY_ORDER.map((category) => {
                const allChecks = grouped.get(category) ?? [];
                const visibleChecks =
                  filter === "all"
                    ? allChecks
                    : allChecks.filter((check) => check.status === filter);
                if (allChecks.length === 0 || visibleChecks.length === 0) {
                  return null;
                }
                const categoryCounts = countByStatus(visibleChecks);
                return (
                  <section
                    key={category}
                    aria-labelledby={`category-${category}`}
                  >
                    <div className="mb-3 flex items-baseline justify-between gap-3">
                      <h3
                        id={`category-${category}`}
                        className="text-sm font-bold text-foreground"
                      >
                        {t(CHECK_CATEGORY_LABELS[category])}
                      </h3>
                      <p className="text-[0.6875rem] font-medium text-muted-foreground">
                        {t(
                          "{shown} shown · {correction} correction · {review} review",
                          {
                            shown: formatNumber(visibleChecks.length, locale),
                            correction: formatNumber(
                              categoryCounts.fail,
                              locale,
                            ),
                            review: formatNumber(categoryCounts.review, locale),
                          },
                        )}
                      </p>
                    </div>
                    <ul className="space-y-2.5">
                      {visibleChecks.map((check) => (
                        <CheckCard key={check.id} check={check} />
                      ))}
                    </ul>
                  </section>
                );
              })}
              {filter !== "all" &&
              reportAnalysis.checks.every((check) => check.status !== filter) ? (
                <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  {t("No checks currently have that status.")}
                </p>
              ) : null}
            </div>
          </section>

          <section className="mt-12" aria-labelledby="next-steps-heading">
            <h2
              id="next-steps-heading"
              className="font-serif text-[1.65rem] font-semibold tracking-[-0.025em]"
            >
              {t("What to do next")}
            </h2>
            <div className="mt-4 grid gap-3">
              {nextSteps.map((step, index) => (
                <div
                  key={step}
                  className="flex gap-3 rounded-xl border border-border bg-card p-4 text-sm leading-6 text-muted-foreground shadow-sm"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  {t(step)}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                {t("Report details")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 text-xs">
                <div>
                  <dt className="font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {t("File")}
                  </dt>
                  <dd className="mt-1 break-words font-medium text-foreground">
                    {reportAnalysis.metadata.fileName}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {t("Source")}
                  </dt>
                  <dd className="mt-1 text-foreground">
                    {reportAnalysis.metadata.detectedFormat ?? t("Unknown")} ·{" "}
                    {formatNumber(reportAnalysis.metadata.width, locale)} ×{" "}
                    {formatNumber(reportAnalysis.metadata.height, locale)}{" "}
                    {t("px")} ·{" "}
                    {formatBytesLocalized(
                      reportAnalysis.metadata.fileSize,
                      locale,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {t("Requirements profile")}
                  </dt>
                  <dd className="mt-1 text-foreground">
                    {profile.name} · v{profile.version}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {t("Analyzed")}
                  </dt>
                  <dd className="mt-1 text-foreground">
                    {formatDate(
                      new Date(reportAnalysis.analyzedAt),
                      locale,
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                      },
                    )}{" "}
                    ·{" "}
                    {t("{seconds}s", {
                      seconds: formatNumber(
                        reportAnalysis.durationMs / 1000,
                        locale,
                        {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        },
                      ),
                    })}
                  </dd>
                </div>
              </dl>
              <div className="border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  {t("Local evidence sources")}
                </p>
                <ul className="mt-2.5 space-y-2 text-[0.75rem] leading-5 text-muted-foreground">
                  <li className="flex gap-2">
                    <ScanFace
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {t("Face landmarks:")}{" "}
                    {reportAnalysis.modelAvailability.faceLandmarker}
                  </li>
                  <li className="flex gap-2">
                    <ShieldAlert
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {t("Background segmentation:")}{" "}
                    {reportAnalysis.modelAvailability.segmenter}
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Camera className="size-4 text-primary" aria-hidden="true" />
                {t("Measured framing")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border/75">
                {[
                  {
                    label: t("Faces detected"),
                    value: t("{count} faces", {
                      count: formatNumber(measurements.faceCount, locale),
                    }),
                  },
                  {
                    label: t("Head height"),
                    value: formatPercent(
                      measurements.headHeightPercent,
                      1,
                      t("Not measured"),
                      locale,
                    ),
                    expected: "50–69%",
                  },
                  {
                    label: t("Eye line from bottom"),
                    value: formatPercent(
                      measurements.eyeHeightPercent,
                      1,
                      t("Not measured"),
                      locale,
                    ),
                    expected: "56–69%",
                  },
                  {
                    label: t("Horizontal offset"),
                    value: formatPercent(
                      measurements.horizontalOffsetPercent,
                      1,
                      t("Not measured"),
                      locale,
                    ),
                  },
                  {
                    label: t("Eye-line tilt"),
                    value:
                      measurements.eyeLineAngleDeg === null
                        ? t("Not measured")
                        : t("{value}°", {
                            value: formatNumber(
                              measurements.eyeLineAngleDeg,
                              locale,
                              {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                              },
                            ),
                          }),
                  },
                  {
                    label: t("Yaw / pitch"),
                    value:
                      measurements.yawDeg === null ||
                      measurements.pitchDeg === null
                        ? t("Not measured")
                        : t("{yaw}° / {pitch}°", {
                            yaw: formatNumber(measurements.yawDeg, locale, {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            }),
                            pitch: formatNumber(measurements.pitchDeg, locale, {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            }),
                          }),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-3 py-2.5 text-xs"
                  >
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="text-right font-semibold text-foreground">
                      {row.value}
                      {row.expected ? (
                        <span className="mt-0.5 block text-[0.625rem] font-normal text-muted-foreground">
                          {t("target {range}", { range: row.expected })}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[0.6875rem] leading-4 text-muted-foreground">
                {t(
                  "Proportions are normalized to the image frame. Head height uses segmented hair/head region, not just the face mesh.",
                )}
              </p>
            </CardContent>
          </Card>

          {reportAnalysis.warnings.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CircleHelp className="size-4 text-primary" aria-hidden="true" />
                  {t("Important notes")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {reportAnalysis.warnings.map((warning) => (
                    <li
                      key={warning}
                      className="text-[0.75rem] leading-5 text-muted-foreground"
                    >
                      {t(warning)}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          <PrivacyCallout>
            {t(
              "This report is generated in this tab. Download the JSON report for your records; it contains measurements and rule outcomes, not your photo.",
            )}
          </PrivacyCallout>

          <div className="no-print rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
              <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
              {t("Session controls")}
            </p>
            <div className="mt-3 grid gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start"
                onClick={clearAndRestart}
              >
                <Trash2 aria-hidden="true" />
                {t("Clear photo and report")}
              </Button>
              <Button asChild variant="ghost" size="sm" className="justify-start">
                <Link href="/upload">
                  <RotateCcw aria-hidden="true" />
                  {t("Choose a new photo")}
                </Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>

      <div className="no-print mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <p className="max-w-xl text-xs leading-5 text-muted-foreground">
          {t(
            "The Department of State makes the final decision. Re-check the current program-year instructions before submitting your entry.",
          )}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link
              href="https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("Official digital photo rules")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/editor">
              <Crop aria-hidden="true" />
              {t("Open editor")}
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="sr-only" aria-live="polite">
        {t(
          "Current overall result: {label}. {passes} automated passes, {corrections} corrections, {reviews} reviews.",
          {
            label: t(summary.label),
            passes: formatNumber(summary.automatedPasses, locale),
            corrections: formatNumber(
              summary.automatedIssues + summary.userFailures,
              locale,
            ),
            reviews: formatNumber(
              summary.automatedReviews + summary.userPending,
              locale,
            ),
          },
        )}
      </div>
    </div>
  );
}
