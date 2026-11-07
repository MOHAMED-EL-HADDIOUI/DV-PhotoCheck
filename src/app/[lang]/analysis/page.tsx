"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  RefreshCcw,
  ScanFace,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { SessionMissing } from "@/components/session-missing";
import { WorkflowSteps } from "@/components/workflow-steps";
import { analyzePhoto } from "@/lib/analysis/analyze-photo";
import { getAutomatedChecks, summariseChecks } from "@/lib/validation/status";
import { usePhotoSession } from "@/providers/session-provider";
import type { AnalysisProgress } from "@/types/validation";
import { useT, useLocale } from "@/i18n/provider";
import { LocalizedLink as Link } from "@/i18n/link";
import { formatNumber, localizePath } from "@/i18n/format";
import { cn } from "@/lib/utils";

const INITIAL_PROGRESS: AnalysisProgress = {
  stage: "inspect",
  description: "Preparing local inspection",
  percent: 1,
};

const STAGES = [
  {
    id: "inspect",
    label: "Inspect file",
    threshold: 0,
    description: "Content, dimensions, and safety checks",
  },
  {
    id: "decode",
    label: "Decode pixels",
    threshold: 12,
    description: "Browser Canvas decode",
  },
  {
    id: "models",
    label: "Local models",
    threshold: 26,
    description: "Face landmarks + background segmentation",
  },
  {
    id: "measure",
    label: "Measure",
    threshold: 65,
    description: "Head, eyes, expression, lighting",
  },
  {
    id: "validate",
    label: "Validate",
    threshold: 88,
    description: "Apply requirements profile 2026.1",
  },
] as const;

export default function AnalysisPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const {
    source,
    analysis,
    confirmations,
    setAnalysis,
  } = usePhotoSession();
  const [progress, setProgress] = useState<AnalysisProgress>(INITIAL_PROGRESS);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const startedKeyRef = useRef<string | null>(null);
  const currentSourceRef = useRef(source);

  useEffect(() => {
    currentSourceRef.current = source;
  }, [source]);

  useEffect(() => {
    if (!source) return;
    if (analysis?.sourceId === source.id) return;

    const runKey = `${source.id}:${attempt}`;
    if (startedKeyRef.current === runKey) return;
    startedKeyRef.current = runKey;

    setRunning(true);
    setError(null);
    setProgress(INITIAL_PROGRESS);

    void analyzePhoto({
      file: source.file,
      sourceId: source.id,
      confirmations,
      onProgress: (next) => {
        if (currentSourceRef.current?.id === source.id) {
          setProgress(next);
        }
      },
    })
      .then((result) => {
        if (currentSourceRef.current?.id !== source.id) return;
        setAnalysis(result);
        setRunning(false);
      })
      .catch((caught: unknown) => {
        if (currentSourceRef.current?.id !== source.id) return;
        const message =
          caught instanceof Error
            ? t(caught.message)
            : t("The analysis could not be completed.");
        setError(message);
        setRunning(false);
      });
  }, [analysis, attempt, confirmations, setAnalysis, source, t]);

  if (!source) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title="Nothing to analyse yet"
          description="Choose a photo first, then this page will run the local analysis."
        />
      </div>
    );
  }

  const currentAnalysis =
    analysis?.sourceId === source.id ? analysis : null;
  const currentStageIndex = STAGES.reduce(
    (highest, stage, index) =>
      progress.percent >= stage.threshold ? index : highest,
    0,
  );

  if (currentAnalysis) {
    const automated = getAutomatedChecks(currentAnalysis.checks);
    const overview = summariseChecks(currentAnalysis.checks);
    return (
      <div className="container-page py-9 sm:py-12">
        <WorkflowSteps current="analysis" className="mb-9 max-w-3xl" />
        <PageHeading
          eyebrow={t("Step 3 · Analysis")}
          title={t("Your local analysis is complete.")}
          description={t(
            "The evidence is ready. Confirm the human-only requirements next to produce your overall label.",
          )}
        />
        <Card className="mx-auto mt-8 max-w-2xl overflow-hidden">
          <div className="bg-primary/[0.055] px-6 py-8 text-center sm:px-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Check className="size-7" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.025em]">
              {t("Analysis finished in {seconds}s", {
                seconds: formatNumber(currentAnalysis.durationMs / 1000, locale, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                }),
              })}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {t(
                "{pass} automated checks passed, {correction} need correction, and {review} need review. Your confirmations will determine the final label.",
                {
                  pass: automated.filter((check) => check.status === "pass")
                    .length,
                  correction: automated.filter(
                    (check) => check.status === "fail",
                  ).length,
                  review: automated.filter((check) => check.status === "review")
                    .length,
                },
              )}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => router.push(localizePath(locale, "/results"))}
              >
                {t("Review results")}
                <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/upload">{t("Choose a different photo")}</Link>
              </Button>
            </div>
          </div>
          <div className="grid gap-3 border-t border-border p-5 sm:grid-cols-3 sm:p-6">
            <div className="rounded-xl bg-secondary/60 px-4 py-3">
              <p className="text-xl font-bold text-success">
                {automated.filter((check) => check.status === "pass").length}
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                {t("Passed")}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/60 px-4 py-3">
              <p className="text-xl font-bold text-destructive">
                {automated.filter((check) => check.status === "fail").length}
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                {t("Need correction")}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/60 px-4 py-3">
              <p className="text-xl font-bold text-warning">
                {automated.filter((check) => check.status === "review").length}
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                {t("Need review")}
              </p>
            </div>
          </div>
        </Card>
        <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-muted-foreground">
          {overview.technicalExportBlocked
            ? t(
                "The source file is not yet a compliant submission. You can still review the report and use the editor to prepare an export.",
              )
            : t(
                "The source file meets the technical file checks. Continue to review the face, composition, and confirmations.",
              )}
        </p>
      </div>
    );
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="analysis" className="mb-9 max-w-3xl" />
      <PageHeading
        eyebrow={t("Step 3 · Analysis")}
        title={t("Looking closely, locally.")}
        description={t(
          "Real computer vision is running in this browser. The first run can take several seconds while the local models load.",
        )}
      />

      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <Badge variant={running ? "default" : "review"}>
                {running ? (
                  <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                ) : (
                  <CircleAlert className="size-3" aria-hidden="true" />
                )}
                {running ? t("Analysing locally") : t("Analysis paused")}
              </Badge>
              <span className="text-sm font-bold tabular-nums text-muted-foreground">
                {t("{percent}%", {
                  percent: formatNumber(Math.round(progress.percent), locale),
                })}
              </span>
            </div>

            <div className="mt-7 flex gap-5">
              <div className="relative hidden size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/15 bg-primary/[0.055] text-primary sm:flex">
                <ScanFace className="size-10" strokeWidth={1.5} aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-accent/25 to-transparent scan-sweep"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className="font-serif text-xl font-semibold tracking-[-0.02em]"
                  aria-live="polite"
                >
                  {t(progress.description)}
                </p>
                <Progress
                  value={progress.percent}
                  aria-label={t("Local analysis progress")}
                  className="mt-4"
                />
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  {t(
                    "The uploaded image is decoded in memory. MediaPipe inference is CPU-only and uses the model files served from this site.",
                  )}
                </p>
              </div>
            </div>

            <ol className="mt-8 space-y-1.5">
              {STAGES.map((stage, index) => {
                const complete =
                  index < currentStageIndex || progress.percent >= 100;
                const active = index === currentStageIndex && running;
                return (
                  <li
                    key={stage.id}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5",
                      active && "bg-secondary/65",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.625rem] font-bold",
                        complete &&
                          "border-primary bg-primary text-primary-foreground",
                        active &&
                          !complete &&
                          "border-primary bg-card text-primary",
                        !active &&
                          !complete &&
                          "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {complete ? (
                        <Check
                          className="size-3.5"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      ) : active ? (
                        <LoaderCircle
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-[0.8125rem] font-semibold",
                          active || complete
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {t(stage.label)}
                      </p>
                      <p className="text-[0.6875rem] text-muted-foreground">
                        {t(stage.description)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {error ? (
              <Alert variant="destructive" className="mt-6">
                <CircleAlert aria-hidden="true" />
                <div>
                  <AlertTitle>{t("Analysis could not finish")}</AlertTitle>
                  <AlertDescription>
                    {t("{error} You can retry locally or choose another photo.", {
                      error,
                    })}
                  </AlertDescription>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        startedKeyRef.current = null;
                        setError(null);
                        setAttempt((current) => current + 1);
                      }}
                    >
                      <RefreshCcw aria-hidden="true" />
                      {t("Retry analysis")}
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href="/upload">{t("Choose another photo")}</Link>
                    </Button>
                  </div>
                </div>
              </Alert>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-5">
          <PrivacyCallout>
            {t(
              "Model files are served by this website, inference runs on your CPU, and the image is never included in a network request from this page.",
            )}
          </PrivacyCallout>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              {t("What is being measured")}
            </p>
            <ul className="mt-3 space-y-2 text-[0.8125rem] leading-5 text-muted-foreground">
              <li>{t("File content, dimensions, size, and color information")}</li>
              <li>{t("Face count, head and eye geometry, head orientation")}</li>
              <li>{t("Eye openness, smile, and jaw movement")}</li>
              <li>
                {t(
                  "Segmented background color, texture, shadows, and lighting",
                )}
              </li>
              <li>{t("Focus, exposure, and compression artifacts")}</li>
            </ul>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary/35 p-4">
            <LockKeyhole
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="text-xs leading-5 text-muted-foreground">
              {t(
                "This app does not perform face recognition or create a biometric template. Landmark coordinates exist only in memory for this check.",
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
