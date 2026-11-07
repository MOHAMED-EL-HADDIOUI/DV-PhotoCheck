import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  Cpu,
  Database,
  FileText,
  ImagePlus,
  LockKeyhole,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  UserX,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { LocalizedLink as Link } from "@/i18n/link";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/server";
import { getActiveRequirementsProfile } from "@/lib/requirements/profile";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = getTranslator(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return {
    title: t("Privacy"),
    description: t(
      "DV PhotoCheck runs in your browser. Your photo is never uploaded or stored. Only messages you type into the support assistant are sent to NVIDIA.",
    ),
  };
}

const profile = getActiveRequirementsProfile();

const LOCAL_STEPS = [
  {
    icon: LockKeyhole,
    title: "Read from your device",
    copy: "The browser File API opens the file you choose. The app has no API route that accepts a photo and no upload endpoint to send one to.",
  },
  {
    icon: Cpu,
    title: "Decode and measure in this tab",
    copy: "Canvas 2D decodes the pixels. MediaPipe models run from WebAssembly on your CPU. No inference request leaves the browser.",
  },
  {
    icon: FileText,
    title: "Keep results in memory only",
    copy: "Analysis, confirmations, and the exported image live in React state. No photo data is written to localStorage, sessionStorage, IndexedDB, or a cookie.",
  },
  {
    icon: Trash2,
    title: "Discard when you leave",
    copy: "Refreshing or closing the tab clears the session. “Start over” clears it immediately and revokes generated preview URLs.",
  },
] as const;

const NOT_COLLECTED = [
  "No account, sign-in, or email address.",
  "No photo upload and no cloud inference on photos.",
  "No analytics, telemetry, advertising, or tracking pixels.",
  "No database, server-side session, or photo storage.",
  "No sale or sharing of personal data.",
] as const;

const CONTROLS = [
  {
    icon: RefreshCw,
    title: "Refresh or close",
    copy: "Ends the in-memory session. Nothing is restored on the next visit.",
  },
  {
    icon: Trash2,
    title: "Start over",
    copy: "Clears the current photo, analysis, confirmations, and export without leaving a copy behind.",
  },
  {
    icon: FileText,
    title: "Read the report",
    copy: "Download the JSON and inspect every measurement before deciding what to share.",
  },
] as const;

const BOUNDARIES = [
  "DV PhotoCheck is not a government website and is not affiliated with the Department of State. It does not submit a DV entry for you.",
  "Links to travel.state.gov open an external site with its own privacy practices. This app embeds no external trackers or third-party frames.",
  "Model and WASM files are served as static assets from this site so that inference can run locally. They are not sent to a third-party AI service.",
  "The optional support assistant sends the text you type to NVIDIA's API so it can answer. It never receives your photo, report, confirmations, or session data automatically. Do not paste sensitive personal information into the chat.",
] as const;

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslator(isLocale(lang) ? lang : DEFAULT_LOCALE);

  return (
    <div className="container-page py-9 sm:py-12">
      <PageHeading
        eyebrow={t("Privacy model")}
        title={t("Your photo never leaves this browser.")}
        description={t(
          "DV PhotoCheck is a local tool, not a service that receives your image. The photo is opened, measured, edited, and exported on your device. This page describes exactly what that means.",
        )}
        actions={
          <>
            <Button asChild size="sm">
              <Link href="/upload">
                <ImagePlus aria-hidden="true" />
                {t("Check a photo")}
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/docs">{t("How it works")}</Link>
            </Button>
          </>
        }
      />

      <Alert variant="success" className="mt-8">
        <ShieldCheck aria-hidden="true" />
        <div>
          <AlertTitle>
            {t("Local by architecture, not by promise")}
          </AlertTitle>
          <AlertDescription>
            {t(
              "There is no server endpoint in this app that accepts an image. Apart from messages you choose to send to the support assistant, the only network activity is loading the app itself and its model files; those requests contain no photo data.",
            )}
          </AlertDescription>
        </div>
      </Alert>

      <section aria-labelledby="what-happens" className="mt-12">
        <h2
          id="what-happens"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("What happens to your photo")}
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-2">
          {LOCAL_STEPS.map(({ icon: Icon, title, copy }, index) => (
            <li
              key={title}
              className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.075] text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">
                  <span className="me-1.5 font-serif italic text-muted-foreground">
                    0{index + 1}
                  </span>
                  {t(title)}
                </p>
                <p className="mt-1.5 text-[0.8125rem] leading-6 text-muted-foreground">
                  {t(copy)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="not-collected" className="mt-12">
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2
              id="not-collected"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <UserX className="size-4 text-primary" aria-hidden="true" />
              {t("What is not collected")}
            </h2>
            <ul className="mt-4 space-y-3 text-[0.8125rem] leading-5 text-muted-foreground">
              {NOT_COLLECTED.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {t(item)}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="p-5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Server className="size-4 text-primary" aria-hidden="true" />
                  {t("Standard web requests")}
                </p>
                <p className="mt-2 text-[0.8125rem] leading-6 text-muted-foreground">
                  {t(
                    "Loading the pages, JavaScript, WASM, and model files is ordinary web traffic. Like most hosted sites, the hosting provider may record standard access logs such as IP address, requested path, and timestamp. Those requests do not include your photo, its filename, or its measurements.",
                  )}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Database className="size-4 text-primary" aria-hidden="true" />
                  {t("The exported JSON report")}
                </p>
                <p className="mt-2 text-[0.8125rem] leading-6 text-muted-foreground">
                  {t(
                    "The report contains rule outcomes, measurements, engine names, and warnings. It does not contain the image, a face crop, a landmark set, or a biometric template. It is generated in your browser and saved only if you choose to download it.",
                  )}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section aria-labelledby="controls" className="mt-12">
        <h2
          id="controls"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("Your controls")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map(({ icon: Icon, title, copy }) => (
            <div
              key={title}
              className="rounded-xl border border-border bg-card p-5 shadow-sm"
            >
              <Icon className="size-4 text-primary" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold">{t(title)}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t(copy)}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          {t(
            "The only preference saved on your device is your theme choice (",
          )}
          <code className="font-mono text-[0.7rem]">localStorage</code>
          {t(", key ")}
          <code className="font-mono text-[0.7rem]">
            dv-photocheck-theme
          </code>
          {t(
            "). It contains no photo, measurement, or identifier and can be removed by clearing site data.",
          )}
        </p>
      </section>

      <section aria-labelledby="boundaries" className="mt-12">
        <h2
          id="boundaries"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          {t("Boundaries and disclosures")}
        </h2>
        <ul className="mt-4 space-y-3 text-[0.8125rem] leading-6 text-muted-foreground">
          {BOUNDARIES.map((item) => (
            <li
              key={item}
              className="rounded-lg border border-border/70 bg-secondary/20 px-4 py-3"
            >
              {t(item)}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted-foreground">
        {t(
          "Privacy description last reviewed {date}, alongside requirements profile {version}. If the app's behaviour changes, this page must change with it.",
          { date: profile.verifiedOn, version: profile.version },
        )}
      </p>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold">
            {t("Check the photo without handing it over.")}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {t("Local decode, local models, local export.")}
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">
            {t("Start a local check")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
