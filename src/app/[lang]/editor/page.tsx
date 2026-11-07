"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Crop,
  ImageDown,
  Info,
  LoaderCircle,
  LockKeyhole,
  Maximize,
  RotateCcw,
  RotateCw,
  ScanFace,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { LocalizedLink } from "@/i18n/link";
import { formatBytesLocalized, formatNumber } from "@/i18n/format";
import { useLocale, useT } from "@/i18n/provider";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { SessionMissing } from "@/components/session-missing";
import { WorkflowSteps } from "@/components/workflow-steps";
import { analyzePhoto } from "@/lib/analysis/analyze-photo";
import { allConfirmationsComplete } from "@/lib/confirmations";
import {
  autoCropState,
  clampCropState,
  cropRectFromState,
  normalizeRotation,
  rotateCropState,
  rotateCropTo,
  type CropState,
  type QuarterTurn,
} from "@/lib/editor/crop";
import { createCompliantJpeg } from "@/lib/editor/jpeg-export";
import {
  createOrientedEditorCanvas,
  drawCropIntoCanvas,
  drawEditorScene,
} from "@/lib/editor/render";
import { getRequirementsProfile } from "@/lib/requirements/profile";
import { usePhotoSession } from "@/providers/session-provider";
import type { ExportContext } from "@/types/validation";

interface ExportStage {
  percent: number;
  description: string;
}

export default function EditorPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const {
    source,
    analysis,
    confirmations,
    setExportedPhoto,
  } = usePhotoSession();
  const profile = getRequirementsProfile(
    analysis?.requirementsProfileId ?? "us-dv-entry-2026.1",
  );

  const [rotation, setRotation] = useState<QuarterTurn>(0);
  const [crop, setCrop] = useState<CropState>({
    sideFraction: 1,
    centerX: 0.5,
    centerY: 0.5,
  });
  const [orientedCanvas, setOrientedCanvas] =
    useState<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportStage, setExportStage] = useState<ExportStage | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const initializedRef = useRef<string | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    centerX: number;
    centerY: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!source || !analysis) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    void createOrientedEditorCanvas(source.file, rotation)
      .then((canvas) => {
        if (cancelled) return;
        setOrientedCanvas(canvas);
        if (initializedRef.current !== source.id) {
          const automatic = autoCropState(
            analysis.measurements,
            analysis.measurements.imageWidth,
            analysis.measurements.imageHeight,
            profile,
          );
          setCrop(rotateCropTo(automatic, rotation));
          initializedRef.current = source.id;
        }
        setLoading(false);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setLoadError(
          caught instanceof Error
            ? caught.message
            : t("The image could not be prepared for editing."),
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [analysis, profile, rotation, source]);

  useEffect(() => {
    if (!orientedCanvas) return;
    const frame = window.requestAnimationFrame(() => {
      const rect = cropRectFromState(
        crop,
        orientedCanvas.width,
        orientedCanvas.height,
      );
      const display = displayCanvasRef.current;
      if (display) {
        const eyeLine =
          rotation === 0
            ? analysis?.measurements.eyeLineY ?? null
            : rotation === 180 && analysis?.measurements.eyeLineY !== null
              ? 1 - (analysis?.measurements.eyeLineY ?? 0)
              : null;
        drawEditorScene(display, orientedCanvas, rect, eyeLine);
      }

      const preview = previewCanvasRef.current;
      if (preview) {
        const rendered = drawCropIntoCanvas(orientedCanvas, rect, 300, 300);
        const context = preview.getContext("2d");
        if (context) {
          context.clearRect(0, 0, preview.width, preview.height);
          context.drawImage(rendered, 0, 0);
        }
        rendered.width = 0;
        rendered.height = 0;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [analysis?.measurements.eyeLineY, crop, orientedCanvas, rotation]);

  if (!source) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("No photo to edit")}
          description={t("Choose and analyse a photo before opening the editor.")}
        />
      </div>
    );
  }

  if (!analysis || analysis.sourceId !== source.id) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("Analyse the photo first")}
          description={t(
            "The editor uses measured face and head positions to suggest a crop. Run the local analysis first.",
          )}
          actionHref="/analysis"
          actionLabel={t("Run local analysis")}
        />
      </div>
    );
  }

  const activeAnalysis = analysis;
  const cropRect = orientedCanvas
    ? cropRectFromState(crop, orientedCanvas.width, orientedCanvas.height)
    : null;
  const effectiveSourcePx =
    crop.sideFraction * Math.min(source.width, source.height);
  const effectiveRatio = effectiveSourcePx / profile.technical.outputWidthPx;
  const confirmationsComplete = allConfirmationsComplete(confirmations);

  function updateCrop(patch: Partial<CropState>) {
    setCrop((current) => clampCropState({ ...current, ...patch }));
  }

  function rotate(direction: "clockwise" | "counterclockwise") {
    if (loading || exporting) return;
    setCrop((current) => rotateCropState(current, direction));
    setRotation((current) => {
      const delta = direction === "clockwise" ? 90 : -90;
      return normalizeRotation(current + delta);
    });
  }

  function autoCenter() {
    if (!orientedCanvas) return;
    const automatic = autoCropState(
      activeAnalysis.measurements,
      activeAnalysis.measurements.imageWidth,
      activeAnalysis.measurements.imageHeight,
      profile,
    );
    setCrop(rotateCropTo(automatic, rotation));
  }

  function fitEntireImage() {
    setCrop({ sideFraction: 1, centerX: 0.5, centerY: 0.5 });
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLCanvasElement>,
  ) {
    if (!orientedCanvas || loading || exporting) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      centerX: crop.centerX,
      centerY: crop.centerY,
      width: bounds.width,
      height: bounds.height,
    };
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLCanvasElement>,
  ) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = (event.clientX - drag.startX) / Math.max(1, drag.width);
    const deltaY = (event.clientY - drag.startY) / Math.max(1, drag.height);
    setCrop((current) =>
      clampCropState({
        ...current,
        centerX: drag.centerX + deltaX,
        centerY: drag.centerY + deltaY,
      }),
    );
  }

  function endPointer(event: React.PointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  async function prepareExport() {
    if (!orientedCanvas || !cropRect || exporting) return;
    setExporting(true);
    setExportError(null);
    setExportStage({
      percent: 4,
      description: t("Rendering the square crop at exactly 600 × 600 pixels"),
    });

    try {
      const jpeg = await createCompliantJpeg({
        sourceCanvas: orientedCanvas,
        crop: cropRect,
        profile,
      });
      setExportStage({
        percent: 30,
        description: t(
          "Searching for the highest JPEG quality under 240,000 bytes",
        ),
      });

      const exportContext: ExportContext = {
        originalWidth: activeAnalysis.metadata.width,
        originalHeight: activeAnalysis.metadata.height,
        effectiveSourcePx,
        editorOperations: [
          "square crop",
          ...(rotation === 0 ? [] : [`${rotation}° rotation`]),
          `resize to ${profile.technical.outputWidthPx} × ${profile.technical.outputHeightPx}`,
          `JPEG re-encode at quality ${jpeg.quality.toFixed(3)}`,
          "no retouching, color grading, face modification, or background replacement",
        ],
      };
      const exportedFile = new File([jpeg.blob], jpeg.fileName, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      const exportId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? `export-${crypto.randomUUID()}`
          : `export-${Date.now()}`;

      setExportStage({
        percent: 36,
        description:
          t(
            "Re-running every local check on the exported JPEG before labelling it final",
          ),
      });

      const finalAnalysis = await analyzePhoto({
        file: exportedFile,
        sourceId: exportId,
        confirmations,
        exportContext,
        onProgress: (progress) => {
          setExportStage({
            percent: Math.round(36 + progress.percent * 0.62),
            description: progress.description,
          });
        },
      });

      setExportedPhoto({
        blob: jpeg.blob,
        fileName: jpeg.fileName,
        width: jpeg.width,
        height: jpeg.height,
        quality: jpeg.quality,
        byteSize: jpeg.byteSize,
        generatedAt: jpeg.generatedAt,
        analysis: finalAnalysis,
      });
      setExportStage({
        percent: 100,
        description: t("Export ready and fully re-validated"),
      });
      router.push(`/${locale}/export`);
    } catch (caught) {
      setExportError(
        caught instanceof Error
          ? caught.message
          : t("The JPEG export could not be completed."),
      );
      setExporting(false);
      setExportStage(null);
    }
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="export" className="mb-9 max-w-3xl" />
      <PageHeading
        eyebrow={t("Editor · Non-destructive export")}
        title={t("Frame carefully. Change nothing else.")}
        description={t(
          "The editor can only rotate, crop, resize, and compress. It works from the original image every time and never retouches the face or replaces the background.",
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

      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1.18fr)_minmax(19rem,0.82fr)]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                <Crop className="size-3" aria-hidden="true" />
                {t("Crop workspace")}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {t("Drag the photo to reposition")}
              </span>
            </div>
            <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {rotation}° · {formatNumber(Math.round(crop.sideFraction * 100), locale)}%{" "}
              {t("zoom")}
            </span>
          </div>

          <div className="relative flex min-h-[22rem] items-center justify-center overflow-hidden bg-[#14211b] p-3 sm:min-h-[30rem] sm:p-6">
            <canvas
              ref={displayCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endPointer}
              onPointerCancel={endPointer}
              className="block h-auto max-h-[68vh] w-auto max-w-full cursor-grab touch-none rounded-md shadow-2xl active:cursor-grabbing"
              role="img"
              aria-label={t(
                "Crop preview. Drag to reposition the crop, or use the crop position sliders.",
              )}
              aria-describedby="crop-instructions"
            />
            {loading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#14211b]/80 text-white backdrop-blur-sm">
                <LoaderCircle
                  className="size-7 animate-spin"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  {t("Preparing the working copy…")}
                </p>
              </div>
            ) : null}
            {loadError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#14211b]/90 p-6 text-center text-white">
                <AlertTriangle className="size-7 text-[#f1b6a8]" aria-hidden="true" />
                <p className="max-w-sm text-sm leading-6">{loadError}</p>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border p-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => rotate("counterclockwise")}
              disabled={loading || exporting}
            >
              <RotateCcw aria-hidden="true" />
              {t("Rotate left")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => rotate("clockwise")}
              disabled={loading || exporting}
            >
              <RotateCw aria-hidden="true" />
              {t("Rotate right")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={autoCenter}
              disabled={loading || exporting}
            >
              <ScanFace aria-hidden="true" />
              {t("Auto-center face")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={fitEntireImage}
              disabled={loading || exporting}
            >
              <Maximize aria-hidden="true" />
              {t("Fit full image")}
            </Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <SlidersHorizontal
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                {t("Crop controls")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p id="crop-instructions" className="text-xs leading-5 text-muted-foreground">
                {t(
                  "Move the square over the full head. The final report will measure the exported file again; the guides do not guarantee a pass.",
                )}
              </p>

              <div className="mt-5 space-y-5">
                <RangeControl
                  id="crop-zoom"
                  label={t("Zoom")}
                  value={Math.round(crop.sideFraction * 100)}
                  min={20}
                  max={100}
                  suffix="%"
                  description={t("A larger percentage selects a smaller area.")}
                  disabled={loading || exporting}
                  onChange={(value) => updateCrop({ sideFraction: value / 100 })}
                />
                <RangeControl
                  id="crop-x"
                  label={t("Horizontal position")}
                  value={Math.round(crop.centerX * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  disabled={loading || exporting}
                  onChange={(value) => updateCrop({ centerX: value / 100 })}
                />
                <RangeControl
                  id="crop-y"
                  label={t("Vertical position")}
                  value={Math.round(crop.centerY * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  disabled={loading || exporting}
                  onChange={(value) => updateCrop({ centerY: value / 100 })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageDown className="size-4 text-primary" aria-hidden="true" />
                {t("Final output")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <div className="size-28 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary">
                  <canvas
                    ref={previewCanvasRef}
                    width={300}
                    height={300}
                    className="size-full object-cover"
                    role="img"
                    aria-label={t("Preview of the cropped 600 by 600 output")}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {profile.technical.outputWidthPx} ×{" "}
                    {profile.technical.outputHeightPx} px JPEG
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {t("Highest quality under {bytes}. Metadata and color filters are not added.", {
                      bytes: formatBytesLocalized(
                        profile.technical.maxFileBytes,
                        locale,
                      ),
                    })}
                  </p>
                  <p
                    className={`mt-2 text-xs font-semibold ${effectiveRatio >= 1 ? "text-success" : "text-warning"}`}
                  >
                    {t("~{count} source px in crop", {
                      count: formatNumber(Math.round(effectiveSourcePx), locale),
                    })}
                  </p>
                </div>
              </div>

              {effectiveRatio < 0.75 ? (
                <Alert variant="warning" className="mt-4 py-2.5">
                  <AlertTriangle aria-hidden="true" />
                  <AlertDescription>
                    {t(
                      "This crop is significantly enlarged. Zoom out or use a higher-resolution original.",
                    )}
                  </AlertDescription>
                </Alert>
              ) : effectiveRatio < 1 ? (
                <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-xs leading-5 text-warning">
                  {t(
                    "Slight enlargement: the crop has fewer than 600 source pixels. The final quality check will report this.",
                  )}
                </p>
              ) : null}

              {!confirmationsComplete ? (
                <Alert variant="warning" className="mt-4 py-2.5">
                  <Info aria-hidden="true" />
                  <AlertDescription>
                    {t(
                      "Required statements are incomplete. The final label will be",
                    )}{" "}
                    <strong>{t("MANUAL REVIEW REQUIRED")}</strong>.{" "}
                    <LocalizedLink
                      href="/results#confirmations"
                      className="font-semibold underline underline-offset-2"
                    >
                      {t("Complete them in the report")}
                    </LocalizedLink>
                    .
                  </AlertDescription>
                </Alert>
              ) : null}

              {exportError ? (
                <Alert variant="destructive" className="mt-4 py-2.5">
                  <AlertTriangle aria-hidden="true" />
                  <AlertDescription>{exportError}</AlertDescription>
                </Alert>
              ) : null}

              {exportStage ? (
                <div className="mt-4 rounded-lg border border-primary/15 bg-primary/[0.04] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <LoaderCircle
                      className="size-3.5 animate-spin text-primary"
                      aria-hidden="true"
                    />
                    <span aria-live="polite">{exportStage.description}</span>
                    <span className="ml-auto tabular-nums text-muted-foreground">
                      {formatNumber(
                        Math.min(100, Math.max(0, Math.round(exportStage.percent))),
                        locale,
                      )}
                      %
                    </span>
                  </div>
                  <Progress
                    value={Math.min(100, Math.max(0, exportStage.percent))}
                    className="mt-2 h-1.5"
                    aria-label={t("Export and revalidation progress")}
                  />
                </div>
              ) : null}

              <Button
                type="button"
                size="lg"
                className="mt-5 w-full"
                onClick={prepareExport}
                disabled={loading || exporting || !orientedCanvas || !!loadError}
              >
                {exporting ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight aria-hidden="true" />
                )}
                {exporting
                  ? t("Exporting and re-checking…")
                  : t("Create final JPEG")}
              </Button>
              <p className="mt-3 text-center text-[0.6875rem] leading-4 text-muted-foreground">
                {t(
                  "The exported file is fully re-analysed before you can download it as the final result.",
                )}
              </p>
            </CardContent>
          </Card>

          <PrivacyCallout title={t("Original preserved")}>
            {t(
              "Every adjustment re-renders from the original decode. The source file is never overwritten, and the editor cannot beautify, retouch, reshape, or generate new facial content.",
            )}
          </PrivacyCallout>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
              {t("Allowed operations")}
            </p>
            <ul className="mt-3 grid gap-2 text-xs leading-5 text-muted-foreground">
              {[
                t("Square crop and reposition"),
                t("90° rotation"),
                t("High-quality resize to 600 × 600"),
                t("JPEG compression under 240,000 bytes"),
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: ScanFace,
            title: t("Measured target"),
            copy: t(
              "The automatic crop aims for a 62% head height and a 63% eye line from the bottom. Both are checked again on export.",
            ),
          },
          {
            icon: LockKeyhole,
            title: t("Local only"),
            copy: t(
              "Re-encoding and the second full analysis happen in this browser. No exported file is uploaded.",
            ),
          },
          {
            icon: ImageDown,
            title: t("Exact file guard"),
            copy: t(
              "The encoder searches for the highest JPEG quality that stays at or below 240,000 bytes at exactly 600 × 600.",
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
    </div>
  );
}

function RangeControl({
  id,
  label,
  value,
  min,
  max,
  suffix,
  description,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  description?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span className="text-xs font-bold tabular-nums text-muted-foreground">
          {value}
          {suffix}
        </span>
      </div>
      <Input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 h-2 cursor-pointer border-0 bg-transparent p-0 accent-primary shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
      />
      {description ? (
        <p className="mt-1 text-[0.6875rem] leading-4 text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
