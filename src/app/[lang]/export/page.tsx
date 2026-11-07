"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Crop,
  Download,
  FileText,
  ImageDown,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OverallSummaryPanel } from "@/components/overall-summary";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { ReportButtons } from "@/components/report-buttons";
import { SessionMissing } from "@/components/session-missing";
import { StatusBadge } from "@/components/status-badge";
import { WorkflowSteps } from "@/components/workflow-steps";
import { triggerDownload } from "@/lib/download";
import { getRequirementsProfile } from "@/lib/requirements/profile";
import { summariseChecks } from "@/lib/validation/status";
import { usePhotoSession } from "@/providers/session-provider";
import { LocalizedLink } from "@/i18n/link";
import { formatBytesLocalized, formatDate, formatNumber } from "@/i18n/format";
import { useLocale, useT } from "@/i18n/provider";

export default function ExportPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const { exportedPhoto, resetSession } = usePhotoSession();

  const summary = exportedPhoto?.analysis
    ? summariseChecks(exportedPhoto.analysis.checks)
    : null;

  if (!exportedPhoto) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("No export is ready")}
          description={t(
            "Create a final JPEG in the editor first. The re-analysed export is what you download and submit.",
          )}
          actionHref="/editor"
          actionLabel={t("Open the editor")}
        />
      </div>
    );
  }

  const profile = getRequirementsProfile(
    exportedPhoto.analysis?.requirementsProfileId ?? "us-dv-entry-2026.1",
  );
  const technicalChecks =
    exportedPhoto.analysis?.checks.filter(
      (check) => check.category === "technical",
    ) ?? [];

  function downloadExport() {
    if (!exportedPhoto) return;
    triggerDownload(exportedPhoto.blob, exportedPhoto.fileName);
  }

  function startOver() {
    if (
      !window.confirm(
        t("Remove this photo, report, and export from memory and start over?"),
      )
    ) {
      return;
    }
    resetSession();
    router.push(`/${locale}/upload`);
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="export" className="mb-9 max-w-3xl" />

      <PageHeading
        eyebrow={t("Step 5 · Export")}
        title={t("Your compliant photo is ready.")}
        description={t(
          "This JPEG was produced by the local editor and re-analysed after encoding. Download the file and keep the report for your records.",
        )}
        actions={
          <Button asChild variant="ghost" size="sm">
            <LocalizedLink href="/results">
              <RotateCcw aria-hidden="true" />
              {t("Back to report")}
            </LocalizedLink>
          </Button>
        }
      />

      {summary ? (
        <div className="mt-8">
          <OverallSummaryPanel summary={summary} />
        </div>
      ) : null}

      {summary?.technicalExportBlocked ? (
        <Alert variant="warning" className="mt-4">
          <TriangleAlert aria-hidden="true" />
          <div>
            <AlertTitle>
              {t("This export still fails a technical rule")}
            </AlertTitle>
            <AlertDescription>
              {t(
                "Review the technical checks below and adjust the crop, rotation, or compression in the editor before submitting this file.",
              )}
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(19rem,0.85fr)]">
        <Card className="overflow-hidden">
          <div className="relative flex min-h-[24rem] items-center justify-center overflow-hidden bg-[#14211b] p-4 sm:min-h-[30rem] sm:p-8">
            <div className="relative aspect-square w-full max-w-[30rem] overflow-hidden rounded-sm bg-white shadow-[0_24px_65px_-30px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
              <Image
                src={exportedPhoto.objectUrl}
                alt={t("The final 600 by 600 JPEG export")}
                width={exportedPhoto.width}
                height={exportedPhoto.height}
                unoptimized
                className="size-full object-cover"
              />
            </div>
            <Badge
              variant="outline"
              className="absolute left-5 top-5 border-white/70 bg-white/85 backdrop-blur"
            >
              <Check className="size-3" aria-hidden="true" />
              {formatNumber(exportedPhoto.width, locale)} ×{" "}
              {formatNumber(exportedPhoto.height, locale)} JPEG
            </Badge>
          </div>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 border-t border-border/75 p-5">
            <div className="min-w-0">
              <p className="max-w-[18rem] truncate text-sm font-semibold sm:max-w-sm">
                {exportedPhoto.fileName}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("Generated {date}", {
                  date: formatDate(
                    new Date(exportedPhoto.generatedAt),
                    locale,
                    { dateStyle: "medium", timeStyle: "short" },
                  ),
                })}{" "}
                · {formatBytesLocalized(exportedPhoto.byteSize, locale)}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
              {t("In memory only")}
            </span>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageDown className="size-4 text-primary" aria-hidden="true" />
                {t("Final file")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{t("Dimensions")}</dt>
                  <dd className="text-right font-semibold text-foreground">
                    {formatNumber(exportedPhoto.width, locale)} ×{" "}
                    {formatNumber(exportedPhoto.height, locale)} {t("px")}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{t("File size")}</dt>
                  <dd className="text-right font-semibold text-foreground">
                    {formatBytesLocalized(exportedPhoto.byteSize, locale)} /{" "}
                    {formatBytesLocalized(
                      profile.technical.maxFileBytes,
                      locale,
                    )}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{t("JPEG quality")}</dt>
                  <dd className="text-right font-semibold text-foreground">
                    {formatNumber(
                      Math.round(exportedPhoto.quality * 100),
                      locale,
                    )}
                    %
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{t("Profile")}</dt>
                  <dd className="text-right font-semibold text-foreground">
                    {profile.name} · v{profile.version}
                  </dd>
                </div>
              </dl>

              <Button
                type="button"
                size="lg"
                className="mt-5 w-full"
                onClick={downloadExport}
              >
                <Download aria-hidden="true" />
                {t("Download final JPEG")}
              </Button>

              {exportedPhoto.analysis ? (
                <ReportButtons
                  analysis={exportedPhoto.analysis}
                  className="mt-3"
                  compact
                />
              ) : null}

              <p className="mt-3 text-center text-[0.6875rem] leading-4 text-muted-foreground">
                {t("The file is saved by your browser. Nothing is uploaded.")}
              </p>
            </CardContent>
          </Card>

          {technicalChecks.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  {t("Technical re-check")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {technicalChecks.map((check) => (
                    <li
                      key={check.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-secondary/20 px-3 py-2.5"
                    >
                      <span className="text-xs leading-5 text-foreground">
                        {check.title}
                      </span>
                      <StatusBadge status={check.status} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          <PrivacyCallout title={t("Original preserved")}>
            {t(
              "The editor re-rendered this JPEG from the original decode. The source file was never overwritten, and no retouching, colour grading, or background replacement was applied.",
            )}
          </PrivacyCallout>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
              <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
              {t("Session controls")}
            </p>
            <div className="mt-3 grid gap-2">
              <Button asChild variant="ghost" size="sm" className="justify-start">
                <LocalizedLink href="/editor">
                  <Crop aria-hidden="true" />
                  {t("Edit this photo again")}
                </LocalizedLink>
              </Button>
              <Button asChild variant="ghost" size="sm" className="justify-start">
                <LocalizedLink href="/results">
                  <FileText aria-hidden="true" />
                  {t("Back to full report")}
                </LocalizedLink>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start"
                onClick={startOver}
              >
                <Trash2 aria-hidden="true" />
                {t("Clear session and start over")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: ImageDown,
            title: t("Exact dimensions"),
            copy: t(
              "The encoder locks the output to {width} × {height} pixels before compression.",
              {
                width: formatNumber(profile.technical.outputWidthPx, locale),
                height: formatNumber(profile.technical.outputHeightPx, locale),
              },
            ),
          },
          {
            icon: ShieldCheck,
            title: t("Re-analysed"),
            copy: t(
              "Every automated check ran again on the encoded JPEG, not just the source photo.",
            ),
          },
          {
            icon: LockKeyhole,
            title: t("Local download"),
            copy: t(
              "The JPEG and JSON report are generated and saved entirely in this tab.",
            ),
          },
        ].map(({ icon: Icon, title, copy }) => (
          <div
            key={title}
            className="rounded-xl border border-border bg-card p-4 shadow-sm"
          >
            <Icon className="size-4 text-primary" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold">{title}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{copy}</p>
          </div>
        ))}
      </section>

      <div className="no-print mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <p className="max-w-xl text-xs leading-5 text-muted-foreground">
          {t(
            "The Department of State makes the final decision. Re-check the current program-year instructions before submitting your entry.",
          )}
        </p>
        <Button asChild size="sm" variant="secondary">
          <a
            href="https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Official digital photo rules")}
            <ArrowRight aria-hidden="true" />
          </a>
        </Button>
      </div>
    </div>
  );
}
