import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleHelp,
  Crop,
  Download,
  FileCheck2,
  Fingerprint,
  Gauge,
  ImagePlus,
  LockKeyhole,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PhotoSpecimen } from "@/components/home/photo-specimen";
import { StatusBadge } from "@/components/status-badge";
import { WorkflowSteps } from "@/components/workflow-steps";
import { LocalizedLink as Link } from "@/i18n/link";
import { T } from "@/i18n/t";

const STEPS = [
  {
    icon: Upload,
    number: "01",
    title: "Choose a photo",
    description:
      "Upload a JPEG, PNG, or WebP from this device. The file is inspected locally and never sent to a server.",
  },
  {
    icon: ScanFace,
    number: "02",
    title: "Run local analysis",
    description:
      "MediaPipe face and segmentation models run in your browser, alongside deterministic file and pixel checks.",
  },
  {
    icon: FileCheck2,
    number: "03",
    title: "Review every rule",
    description:
      "See measured values, evidence, and corrections. Confirm the facts a camera cannot prove.",
  },
  {
    icon: Crop,
    number: "04",
    title: "Crop, export, re-check",
    description:
      "Crop and resize to an exact 600 × 600 JPEG under 240,000 bytes. The exported file is fully re-analysed.",
  },
] as const;

const CHECK_GROUPS = [
  {
    icon: FileCheck2,
    title: "Submission mechanics",
    items: [
      "Content-based JPEG identification",
      "Exactly 600 × 600 pixels, square",
      "At or under 240,000 bytes",
      "Decodable, unmodified file integrity",
      "Color image and sRGB handling",
    ],
  },
  {
    icon: ScanFace,
    title: "Face & composition",
    items: [
      "Exactly one detectable face",
      "Full head visible in frame",
      "Head height 50–69% of image",
      "Eye level 56–69% from bottom",
      "Centered, level, facing camera",
    ],
  },
  {
    icon: Gauge,
    title: "Quality & expression",
    items: [
      "Eyes open and neutral expression",
      "Plain white/off-white background",
      "No patterns, objects, or shadows",
      "Even background lighting",
      "Focus, exposure, compression",
    ],
  },
  {
    icon: Fingerprint,
    title: "Your required statements",
    items: [
      "Photo taken within six months",
      "Current appearance and no reuse",
      "No appearance-changing edits",
      "No eyewear or headphones",
      "Everyday clothing and headwear",
    ],
  },
] as const;

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border/75">
        <div
          aria-hidden="true"
          className="paper-grid pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="absolute -end-24 top-[-10rem] size-[32rem] rounded-full bg-[#dfe9d9]/55 blur-3xl dark:bg-[#143b2d]/40"
        />
        <div className="container-page relative grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.03fr_0.97fr] lg:gap-16 lg:pb-24">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="accent">
                <T k="2026.1 requirements" />
              </Badge>
              <span className="text-xs font-medium text-muted-foreground">
                <T k="Reviewed 3 November 2026" />
              </span>
            </div>
            <h1 className="mt-5 max-w-[15ch] font-serif text-[2.85rem] font-semibold leading-[0.98] tracking-[-0.045em] text-foreground sm:text-[3.9rem] lg:text-[4.25rem]">
              <T k="The DV photo check that stays on your device." />
            </h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-7 text-muted-foreground">
              <T k="Run real facial-landmark and background models locally in your browser. Get a rule-by-rule report, a careful non-destructive crop, and an exact 600 × 600 JPEG — without uploading your face." />
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/upload">
                  <ImagePlus aria-hidden="true" />
                  <T k="Check my photo" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/requirements">
                  <T k="Read the requirements" />
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
              {["No account", "No uploads", "No cloud AI", "Free to use"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <T k={item} />
                  </li>
                ),
              )}
            </ul>
          </div>
          <PhotoSpecimen />
        </div>
      </section>

      <section className="border-b border-border/75 bg-[#faf9f4] dark:bg-[#101a16]">
        <div className="container-page grid gap-px overflow-hidden rounded-none py-0 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: LockKeyhole,
              title: "Image stays local",
              copy: "Never uploaded or stored",
            },
            {
              icon: ScanFace,
              title: "Real local CV",
              copy: "MediaPipe WASM on CPU",
            },
            {
              icon: ShieldCheck,
              title: "Evidence, not guesses",
              copy: "Measured values or review",
            },
            {
              icon: Sparkles,
              title: "No beauty filters",
              copy: "Only crop, rotate, resize",
            },
          ].map(({ icon: Icon, title, copy }) => (
            <div
              key={title}
              className="flex items-center gap-3.5 border-border/75 py-5 sm:border-e sm:last:border-e-0 lg:px-5 lg:first:ps-0"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/[0.075] text-primary">
                <Icon className="size-[1.1rem]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[0.8125rem] font-semibold text-foreground">
                  <T k={title} />
                </p>
                <p className="text-xs text-muted-foreground">
                  <T k={copy} />
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-b border-border/75 bg-[#faf9f4] dark:bg-[#101a16]">
        <div className="container-page py-20 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-primary">
              <T k="Watch DV PhotoCheck in action" />
            </p>
            <h2 className="mt-3 font-serif text-[2.2rem] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[2.75rem]">
              <T k="See the privacy-first workflow" />
            </h2>
            <p className="mt-4 text-[0.9375rem] leading-6 text-muted-foreground">
              <T k="A short product walkthrough showing local analysis, exact export, and the full independent-tool disclaimer." />
            </p>
          </div>
          <figure className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[1.75rem] border border-border bg-black shadow-panel">
            <video
              className="block aspect-video w-full"
              controls
              playsInline
              preload="metadata"
              poster="/demo-poster.jpg"
              src="/demo.mp4"
            />
          </figure>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-primary">
            <T k="Four steps. One local session." />
          </p>
          <h2 className="mt-3 font-serif text-[2.2rem] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[2.75rem]">
            <T k="A calm path from uncertain to ready." />
          </h2>
          <p className="mt-4 text-[0.9375rem] leading-6 text-muted-foreground">
            <T k="The workflow never hides the limits of computer vision. Each result tells you what was measured, what needs your confirmation, and what still cannot be guaranteed." />
          </p>
        </div>

        <ol className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(({ icon: Icon, number, title, description }) => (
            <li key={number} className="relative">
              <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-panel sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/[0.075] text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-2xl italic text-border">
                    {number}
                  </span>
                </div>
                <h3 className="mt-5 text-[0.9375rem] font-semibold text-foreground">
                  <T k={title} />
                </h3>
                <p className="mt-2 text-[0.8125rem] leading-6 text-muted-foreground">
                  <T k={description} />
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mx-auto mt-10 max-w-2xl">
          <WorkflowSteps current="upload" />
        </div>
      </section>

      <section className="border-y border-border/75 bg-[#eeeee7] dark:bg-[#111b17]">
        <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-primary">
              <T k="Rule by rule" />
            </p>
            <h2 className="mt-3 font-serif text-[2.2rem] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[2.75rem]">
              <T k="A report you can actually inspect." />
            </h2>
            <p className="mt-4 text-[0.9375rem] leading-6 text-muted-foreground">
              <T k="No single opaque score. Every requirement receives PASS, NEEDS CORRECTION, or NEEDS REVIEW with its measurement, method, and a practical correction." />
            </p>

            <div className="mt-7 rounded-2xl border border-border bg-card p-5 shadow-panel">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-muted-foreground">
                    <T k="Example report rows" />
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    <T k="Measured, never invented" />
                  </p>
                </div>
                <Badge variant="outline">
                  <T k="Illustrative" />
                </Badge>
              </div>
              <div className="divide-y divide-border/75">
                {[
                  {
                    title: "Exact output dimensions",
                    measured: "600 × 600 px",
                    status: "pass" as const,
                  },
                  {
                    title: "Head height",
                    measured: "61.4% of image",
                    status: "pass" as const,
                  },
                  {
                    title: "Eye position",
                    measured: "57.1% from bottom",
                    status: "review" as const,
                  },
                  {
                    title: "Photo date",
                    measured: "Your confirmation required",
                    status: "review" as const,
                  },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <p className="text-[0.8125rem] font-medium">
                        <T k={row.title} />
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <T k={row.measured} />
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                ))}
              </div>
            </div>
            <Link
              href="/docs"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <T k="See the methodology" />
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {CHECK_GROUPS.map(({ icon: Icon, title, items }) => (
              <Card key={title} className="border-border/80 bg-card/80">
                <CardContent className="p-5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Icon className="size-[1.1rem]" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[0.9375rem] font-semibold">
                    <T k={title} />
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2 text-[0.8125rem] leading-5 text-muted-foreground"
                      >
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <T k={item} />
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="overflow-hidden rounded-[1.75rem] bg-[#123a2e] text-[#f3f6f0] shadow-[0_40px_90px_-55px_rgba(10,40,30,0.85)]">
          <div className="grid gap-12 p-7 sm:p-10 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:p-14">
            <div>
              <p className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-[#b9d7c9]">
                <T k="Clear boundaries" />
              </p>
              <h2 className="mt-3 font-serif text-[2.1rem] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-[2.7rem]">
                <T k="Local intelligence. Human judgment. No invented certainty." />
              </h2>
              <p className="mt-5 max-w-md text-sm leading-6 text-[#c6d8ce]">
                <T k="A model can measure geometry and pixels. It cannot know your photo’s date, whether you have submitted it before, or your reason for wearing a head covering. Those stay yours to confirm." />
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-[#f4f7f3]">
                  <Check className="size-4 text-[#b9e3cb]" aria-hidden="true" />
                  <T k="What it does" />
                </p>
                <ul className="mt-3 space-y-2.5 text-[0.8125rem] leading-5 text-[#c6d8ce]">
                  <li>
                    <T k="Runs models locally on CPU" />
                  </li>
                  <li>
                    <T k="Measures official proportions" />
                  </li>
                  <li>
                    <T k="Re-checks every JPEG export" />
                  </li>
                  <li>
                    <T k="States uncertainty explicitly" />
                  </li>
                </ul>
              </div>
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-[#f4f7f3]">
                  <X className="size-4 text-[#efb9ac]" aria-hidden="true" />
                  <T k="What it never does" />
                </p>
                <ul className="mt-3 space-y-2.5 text-[0.8125rem] leading-5 text-[#c6d8ce]">
                  <li>
                    <T k="Upload or retain your photo" />
                  </li>
                  <li>
                    <T k="Recognise or identify faces" />
                  </li>
                  <li>
                    <T k="Beautify, retouch, or invent pixels" />
                  </li>
                  <li>
                    <T k="Guarantee government acceptance" />
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 px-7 py-5 sm:px-10 lg:px-14">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#a9c1b5]">
              <CircleHelp className="size-3.5 shrink-0" aria-hidden="true" />
              <T k="Religious head coverings are not treated as a violation. You confirm only that the full face is visible and unshadowed." />
            </p>
          </div>
        </div>
      </section>

      <section className="container-page pb-20 sm:pb-24">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-10 text-center shadow-panel sm:px-12 sm:py-14">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-[#91b5a2] to-accent"
          />
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/[0.08] text-primary">
            <BadgeCheck className="size-6" aria-hidden="true" />
          </div>
          <h2 className="mx-auto mt-5 max-w-xl font-serif text-[2.1rem] font-semibold leading-[1.07] tracking-[-0.035em] sm:text-[2.7rem]">
            <T k="Ready to look closely at your photo?" />
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            <T k="Start with a recent, unedited color photo. The first local model load may take a few seconds; after that, everything runs on this device." />
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/upload">
                <Download className="rotate-180" aria-hidden="true" />
                <T k="Start a local check" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/privacy">
                <LockKeyhole aria-hidden="true" />
                <T k="Read the privacy model" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
