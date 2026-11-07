import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Cpu,
  FileSearch,
  ImagePlus,
  Layers,
  LockKeyhole,
  ScanFace,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { Pipeline3D } from "@/components/pipeline-3d";
import { DeveloperCredit } from "@/components/developer-credit";
import { LocalizedLink as Link } from "@/i18n/link";
import { T } from "@/i18n/t";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = getTranslator(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return {
    title: t("How it works"),
    description: t(
      "The DV PhotoCheck methodology: local MediaPipe models, deterministic pixel measurements, how PASS / NEEDS CORRECTION / NEEDS REVIEW are decided, and what the app cannot know.",
    ),
  };
}

const PIPELINE = [
  {
    icon: LockKeyhole,
    step: "01",
    title: "Local intake and safety limits",
    copy: "The file is read with the browser File API. Before decoding, the app enforces a 25 MB upload cap, a 50-megapixel decompression guard, and a 600 px minimum source dimension. No network request carries the photo.",
  },
  {
    icon: FileSearch,
    step: "02",
    title: "Content-based file inspection",
    copy: "JPEG, PNG, and WebP are identified from file bytes, not the extension. The decoded raster supplies real width, height, color-space information, and chroma statistics.",
  },
  {
    icon: ScanFace,
    step: "03",
    title: "On-device vision models",
    copy: "MediaPipe Face Landmarker returns facial landmarks, blendshapes, and a transformation matrix. MediaPipe Selfie Multiclass returns a background category mask. Both run from WASM on the CPU in this tab.",
  },
  {
    icon: SlidersHorizontal,
    step: "04",
    title: "Deterministic pixel measurements",
    copy: "Head height, eye line, centering, tilt, background luma and uniformity, shadows, sharpness, exposure, clipping, and JPEG blockiness are measured with plain pixel math — not inferred by a model.",
  },
  {
    icon: ShieldCheck,
    step: "05",
    title: "Rules evaluated against a versioned profile",
    copy: "Every measurement is compared with the active requirements profile. Each rule records the official requirement, the measured value, the method, a confidence where applicable, and a practical correction.",
  },
  {
    icon: Layers,
    step: "06",
    title: "Export, then re-check",
    copy: "The editor crops, rotates, and resizes at 600 × 600 px, then searches for the highest JPEG quality that stays under 240,000 bytes. The encoded JPEG is analysed again from scratch before it is labelled final.",
  },
] as const;

const MODELS = [
  {
    icon: ScanFace,
    title: "Face Landmarker",
    version: "MediaPipe Face Landmarker 1.2.0",
    does: "Locates the face and landmarks used for head height, eye line, centering, tilt, and blendshape-based expression checks.",
    limits:
      "Struggles with heavy occlusion, extreme angles, or very low light. A failed or ambiguous detection becomes NEEDS REVIEW, never an automatic pass.",
  },
  {
    icon: Cpu,
    title: "Selfie Multiclass",
    version: "MediaPipe Selfie Multiclass 256 × 256 1.2.0",
    does: "Produces a category mask that helps estimate visible background share and background lighting evenness.",
    limits:
      "A segmentation mask is an estimate, not a guarantee. Border and uniform-background rules are cross-checked against pixel measurements.",
  },
  {
    icon: SlidersHorizontal,
    title: "Pixel analysis",
    version: "Browser Canvas 2D",
    does: "Measures the things arithmetic can prove: exact dimensions, encoded byte size, luma, saturation, gradients, edge density, exposure, and compression artifacts.",
    limits:
      "Cannot judge intent, identity, photo date, or whether an edit changed your appearance. Those are confirmation items.",
  },
] as const;

const STATUS_NOTES = [
  {
    status: "pass" as const,
    title: "Pass",
    copy: "The measured value is inside the profile range, or every applicable automated check agrees.",
  },
  {
    status: "fail" as const,
    title: "Needs correction",
    copy: "A measured value is outside the allowed range. The report states the measurement and a concrete way to fix it.",
  },
  {
    status: "review" as const,
    title: "Needs review",
    copy: "The value is borderline, a model was unavailable, or the requirement cannot be proven from pixels. You decide with the evidence shown.",
  },
] as const;

export default function DocsPage() {
  return (
    <div className="container-page py-9 sm:py-12">
      <PageHeading
        eyebrow={<T k="Methodology" />}
        title={<T k="How the local check works." />}
        description={
          <T k="No single opaque score. DV PhotoCheck combines two kinds of evidence — on-device vision models and deterministic pixel measurements — then reports exactly what it measured and what remains uncertain." />
        }
        actions={
          <>
            <Button asChild size="sm">
              <Link href="/upload">
                <ImagePlus aria-hidden="true" />
                <T k="Try a photo" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/requirements">
                <T k="Read the rules" />
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      <Alert variant="info" className="mt-8">
        <CircleHelp aria-hidden="true" />
        <div>
          <AlertTitle>
            <T k="Two kinds of evidence, never one guess" />
          </AlertTitle>
          <AlertDescription>
            <T k="Models measure face geometry and background regions. Pixel math measures file and image properties. Where either source is uncertain, the result is escalated to manual review rather than assumed to pass." />
          </AlertDescription>
        </div>
      </Alert>

      <section aria-labelledby="pipeline" className="mt-12">
        <h2
          id="pipeline"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          <T k="The pipeline" />
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PIPELINE.map(({ icon: Icon, step, title, copy }) => (
            <li
              key={step}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/[0.075] text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-serif text-2xl italic text-border">
                  {step}
                </span>
              </div>
              <h3 className="mt-4 text-[0.9375rem] font-semibold text-foreground">
                <T k={title} />
              </h3>
              <p className="mt-2 text-[0.8125rem] leading-6 text-muted-foreground">
                <T k={copy} />
              </p>
            </li>
          ))}
        </ol>
      </section>

      <Pipeline3D />

      <section aria-labelledby="verdicts" className="mt-12">
        <h2
          id="verdicts"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          <T k="How a verdict is reached" />
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {STATUS_NOTES.map((note) => (
            <Card key={note.status}>
              <CardContent className="p-5">
                <StatusBadge status={note.status} />
                <p className="mt-3 text-sm font-semibold">
                  <T k={note.title} />
                </p>
                <p className="mt-1.5 text-[0.8125rem] leading-6 text-muted-foreground">
                  <T k={note.copy} />
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          <T k="The overall result is the strictest applicable rule. A single failed technical rule or an unresolved confirmation keeps the photo out of the ready state, even when every other check passes." />
        </p>
      </section>

      <section aria-labelledby="models" className="mt-12">
        <h2
          id="models"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          <T k="Models and measurement" />
        </h2>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {MODELS.map(({ icon: Icon, title, version, does, limits }) => (
            <Card key={title} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon className="size-[1.1rem]" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold">
                  <T k={title} />
                </h3>
                <Badge variant="outline" className="mt-2 w-fit normal-case">
                  {version}
                </Badge>
                <div className="mt-4 space-y-3 text-[0.8125rem] leading-5">
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      <T k="What it does:" />
                    </span>{" "}
                    <T k={does} />
                  </p>
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      <T k="Limits:" />
                    </span>{" "}
                    <T k={limits} />
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="reliability" className="mt-12">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2
              id="reliability"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <T k="Reliability rules" />
            </h2>
            <ul className="mt-4 space-y-3 text-[0.8125rem] leading-5 text-muted-foreground">
              {[
                "If a model fails to load or run, affected checks become NEEDS REVIEW.",
                "A missing measurement is never replaced with an invented value.",
                "Borderline measurements are shown as borderline, with the number.",
                "Every rule exposes its method and, when available, model confidence.",
                "The exported JPEG is re-analysed; source-photo results are not reused.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <T k={item} />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-destructive/20 bg-danger-soft p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
              <TriangleAlert className="size-4" aria-hidden="true" />
              <T k="What it cannot do" />
            </h2>
            <ul className="mt-4 space-y-3 text-[0.8125rem] leading-5 text-destructive/90">
              {[
                "Identify you or recognise your face.",
                "Know when the photo was taken.",
                "Know whether the photo was submitted before.",
                "Prove that you did not edit your appearance.",
                "Guarantee that the Department of State will accept the photo.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <T k={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="reports" className="mt-12">
        <h2
          id="reports"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          <T k="Exports and reports" />
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-semibold">
              <T k="The JPEG" />
            </p>
            <p className="mt-1.5 text-[0.8125rem] leading-6 text-muted-foreground">
              <T k="A non-destructive square crop, optional quarter-turn rotation, and resize to exactly 600 × 600 px. No retouching, colour grading, face modification, or background replacement is applied. Quality is searched to stay under 240,000 bytes." />
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-semibold">
              <T k="The JSON report" />
            </p>
            <p className="mt-1.5 text-[0.8125rem] leading-6 text-muted-foreground">
              <T k="Schema version 1.0 records the active profile, every rule result, measurements, engine names, model availability, and warnings. It contains no image, face crop, or biometric template — only rule outcomes and the numbers behind them." />
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="builder"
        className="mt-12 rounded-2xl border border-border bg-card p-6 shadow-sm"
      >
        <h2
          id="builder"
          className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
        >
          <T k="About the builder" />
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          <T k="DV PhotoCheck was designed and built to make DV photo checks understandable, private, and free. It is an independent tool, not a government service." />
        </p>
        <DeveloperCredit className="mt-4" />
      </section>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold">
            <T k="See the methodology on your own photo." />
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            <T k="The first model load may take a few seconds. Everything after that runs on this device." />
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">
            <T k="Start a local check" />
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
