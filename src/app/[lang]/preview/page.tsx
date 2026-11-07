"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileImage,
  ImageIcon,
  LockKeyhole,
  RefreshCcw,
  ScanFace,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { PrivacyCallout } from "@/components/privacy-callout";
import { SessionMissing } from "@/components/session-missing";
import { WorkflowSteps } from "@/components/workflow-steps";
import { LocalizedLink } from "@/i18n/link";
import { formatBytesLocalized, formatNumber } from "@/i18n/format";
import { useLocale, useT } from "@/i18n/provider";
import { usePhotoSession } from "@/providers/session-provider";

export default function PreviewPage() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const { source } = usePhotoSession();

  if (!source) {
    return (
      <div className="container-page py-9 sm:py-12">
        <SessionMissing
          title={t("No photo is loaded")}
          description={t(
            "Choose a photo to preview before running the local analysis.",
          )}
        />
      </div>
    );
  }

  return (
    <div className="container-page py-9 sm:py-12">
      <WorkflowSteps current="preview" className="mb-9 max-w-3xl" />
      <PageHeading
        eyebrow={t("Step 2 · Preview")}
        title={t("A quick look before analysis.")}
        description={t(
          "Check that you selected the right original. No computer vision has run yet.",
        )}
        actions={
          <Button asChild variant="ghost" size="sm">
            <LocalizedLink href="/upload">
              <RefreshCcw aria-hidden="true" />
              {t("Choose another")}
            </LocalizedLink>
          </Button>
        }
      />

      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Card className="overflow-hidden">
          <div className="relative flex min-h-[24rem] items-center justify-center bg-[#e9e8df] p-4 sm:p-8">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-60 [background-image:linear-gradient(45deg,#deddd3_25%,transparent_25%,transparent_75%,#deddd3_75%),linear-gradient(45deg,#deddd3_25%,transparent_25%,transparent_75%,#deddd3_75%)] [background-position:0_0,10px_10px] [background-size:20px_20px]"
            />
            <div className="relative max-h-[34rem] overflow-hidden rounded-sm bg-white shadow-[0_24px_65px_-30px_rgba(19,35,29,0.55)] ring-1 ring-black/10">
              {/* The preview uses the user's local object URL; no optimizer or remote request. */}
              <Image
                src={source.objectUrl}
                alt={t("The photo you selected, shown at a preview size")}
                width={source.width}
                height={source.height}
                unoptimized
                className="block max-h-[34rem] w-auto max-w-full object-contain"
                priority
              />
            </div>
            <Badge
              variant="outline"
              className="absolute left-5 top-5 border-white/70 bg-white/80 backdrop-blur"
            >
              <ImageIcon className="size-3" aria-hidden="true" />
              {t("Preview only")}
            </Badge>
          </div>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 border-t border-border/75 p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <FileImage className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="max-w-[16rem] truncate text-sm font-semibold sm:max-w-sm">
                  {source.file.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {source.detected.label} · {formatNumber(source.width, locale)} ×{" "}
                  {formatNumber(source.height, locale)} {t("px")} ·{" "}
                  {formatBytesLocalized(source.file.size, locale)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
              {t("In memory only")}
            </span>
          </CardContent>
        </Card>

        <div className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ScanFace className="size-5 text-primary" aria-hidden="true" />
                {t("Ready to analyse")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(
                  "The next step loads the local face-landmark and segmentation models, measures the photo, and applies requirements profile",
                )}{" "}
                <strong className="font-semibold text-foreground">2026.1</strong>.
              </p>
              <ul className="mt-4 space-y-3">
                {[
                  t("One person, looking directly at the camera"),
                  t("Full head visible in the frame"),
                  t("Plain, lightly colored background"),
                  t("No filters, heavy edits, or face retouching"),
                ].map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[0.8125rem] leading-5 text-muted-foreground"
                  >
                    <ShieldCheck
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                size="lg"
                className="mt-6 w-full"
                onClick={() => router.push(`/${locale}/analysis`)}
              >
                {t("Analyse this photo")}
                <ArrowRight aria-hidden="true" />
              </Button>
              <p className="mt-3 text-center text-[0.6875rem] leading-4 text-muted-foreground">
                {t(
                  "First model load may take several seconds. Everything runs on this device.",
                )}
              </p>
            </CardContent>
          </Card>

          <PrivacyCallout title={t("Not sent to a server")}>
            {t(
              "The preview is generated from a browser object URL. There is no image-upload request, server-side file, or remote image optimizer.",
            )}
          </PrivacyCallout>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold text-foreground">
              {t("What happens after analysis?")}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              {t(
                "You will see every automated check, complete the required human confirmations, and use the editor only if cropping or JPEG compression is needed.",
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
