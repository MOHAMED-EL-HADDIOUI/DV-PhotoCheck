"use client";

import { useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  FileImage,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { WorkflowSteps } from "@/components/workflow-steps";
import { ImageValidationError, assertSafeUpload } from "@/lib/image/file-safety";
import { getActiveRequirementsProfile } from "@/lib/requirements/profile";
import { usePhotoSession } from "@/providers/session-provider";
import { useT, useLocale } from "@/i18n/provider";
import { LocalizedLink as Link } from "@/i18n/link";
import { formatBytesLocalized, formatNumber, localizePath } from "@/i18n/format";
import { cn } from "@/lib/utils";

export default function UploadPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const { loadSource } = usePhotoSession();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const profile = getActiveRequirementsProfile();
  const limits = profile.technical;

  async function handleFile(file: File) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const inspection = await assertSafeUpload(file);
      loadSource({
        file,
        detected: inspection.detected,
        width: inspection.width,
        height: inspection.height,
      });
      router.push(localizePath(locale, "/preview"));
    } catch (caught) {
      const message =
        caught instanceof ImageValidationError
          ? t(caught.message)
          : caught instanceof Error
            ? t(caught.message)
            : t("The photo could not be opened. Choose a different image.");
      setError(message);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files.item(0);
    if (file) void handleFile(file);
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="upload" className="mb-9 max-w-3xl" />
      <PageHeading
        eyebrow={t("Step 1 · Upload")}
        title={t("Start with the original photo.")}
        description={t(
          "Choose a recent color photo. It will be decoded, inspected, and analysed entirely in this browser tab.",
        )}
      />

      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <label
              htmlFor="photo-file"
              onDragEnter={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setDragActive(false);
              }}
              onDrop={handleDrop}
              className={cn(
                "group flex min-h-[22rem] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-input bg-[#fbfaf5] px-6 py-12 text-center transition-[border-color,background-color] hover:border-primary/55 hover:bg-primary/[0.025] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 dark:bg-[#111b16]",
                dragActive &&
                  "border-primary bg-primary/[0.055] ring-4 ring-primary/10",
                busy && "pointer-events-none opacity-70",
              )}
            >
              <input
                ref={inputRef}
                id="photo-file"
                name="photo"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.item(0);
                  if (file) void handleFile(file);
                }}
              />
              <span
                className={cn(
                  "flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-card text-primary shadow-sm transition-transform group-hover:-translate-y-0.5",
                  dragActive && "scale-105",
                )}
              >
                {busy ? (
                  <LoaderCircle
                    className="size-7 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <UploadCloud className="size-7" aria-hidden="true" />
                )}
              </span>
              <span className="mt-5 font-serif text-xl font-semibold tracking-[-0.02em]">
                {busy
                  ? t("Inspecting your photo…")
                  : t("Drop your photo here")}
              </span>
              <span className="mt-1.5 text-sm text-muted-foreground">
                {t("or click anywhere in this area to browse")}
              </span>
              <span className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm">
                {t("Choose a file")}
              </span>
              <span className="mt-4 max-w-sm text-xs leading-5 text-muted-foreground">
                {t(
                  "JPEG, PNG, or WebP · up to {size} · at least {dimension} × {dimension} px before cropping",
                  {
                    size: formatBytesLocalized(limits.maxUploadBytes, locale),
                    dimension: formatNumber(
                      limits.minSourceDimensionPx,
                      locale,
                    ),
                  },
                )}
              </span>
            </label>

            {error ? (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle aria-hidden="true" />
                <div>
                  <AlertTitle>{t("This file cannot be used")}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </div>
              </Alert>
            ) : null}

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-border bg-secondary/35 p-4">
              <FileImage
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p className="text-[0.8125rem] leading-5 text-muted-foreground">
                {t(
                  "File content is checked by its magic bytes, not its extension. Upload does not mean transmission: this input is read by browser JavaScript and never added to a request body.",
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5">
          <PrivacyCallout>
            {t(
              "There is no upload server in this application. Local MediaPipe WASM models run in your tab; refreshing the page clears the selected photo.",
            )}
          </PrivacyCallout>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Camera className="size-4 text-primary" aria-hidden="true" />
                {t("Before you begin")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-[0.8125rem] leading-5 text-muted-foreground">
                {[
                  "Use a recent photo that reflects your current appearance.",
                  "Use an unedited original, not a social-media or messaging-app copy.",
                  "Stand in front of a plain white or off-white wall with even light.",
                  "Look straight at the camera with a neutral expression and eyes open.",
                  "Remove eyeglasses and headphones; keep the full face visible.",
                ].map((tip) => (
                  <li key={tip} className="flex gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {t(tip)}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
              <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
              {t("No file leaves this tab")}
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              {t(
                "The submission limit is {size}. The local safety limit is higher so you can upload a high-resolution original and crop it down.",
                { size: formatBytesLocalized(limits.maxFileBytes, locale) },
              )}
            </p>
            <Link
              href="/privacy"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              {t("How local processing works")}
              <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
