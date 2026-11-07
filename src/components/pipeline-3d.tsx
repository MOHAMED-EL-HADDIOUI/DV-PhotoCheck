"use client";

import { Camera, Check, Crop, ScanLine, Sparkles } from "lucide-react";
import { useT } from "@/i18n/provider";

const STAGES = [
  {
    icon: Camera,
    number: "01",
    title: "Capture",
    copy: "One portrait photo, read locally before any decode.",
  },
  {
    icon: ScanLine,
    number: "02",
    title: "Measure",
    copy: "Landmarks and pixel math produce the same measurements every run.",
  },
  {
    icon: Crop,
    number: "03",
    title: "Correct",
    copy: "Crop, rotate, resize, then re-check the encoded file.",
  },
] as const;

function CaptureVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex aspect-[4/5] w-full max-w-[10.5rem] items-end justify-center overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_50%_36%,#ffffff_0%,#f5f3eb_62%,#e9e7dc_100%)]"
    >
      <div className="absolute inset-x-4 top-3 flex items-center justify-between text-[0.5rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        <span>JPEG</span>
        <span>600²</span>
      </div>
      <div className="absolute top-[23%] size-[52%] rounded-full bg-[linear-gradient(145deg,#d8b296,#bd8c6c)]" />
      <div className="absolute top-[18%] size-[54%] rounded-full bg-[#3a2c26] [clip-path:polygon(0_0,100%_0,100%_42%,70%_35%,52%_8%,28%_16%,0_42%)]" />
      <div className="relative h-[33%] w-[76%] rounded-t-[45%] bg-[linear-gradient(180deg,#234b3e,#17372d)]" />
      <span className="absolute start-4 top-[46%] h-px w-[calc(100%-2rem)] bg-primary/20" />
      <span className="absolute start-4 top-[56%] h-px w-[calc(100%-2rem)] bg-warning/40" />
    </div>
  );
}

function MeasureVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-[4/5] w-full max-w-[10.5rem] overflow-hidden rounded-xl border border-border bg-secondary/40"
    >
      <div className="absolute inset-4 rounded-lg border border-dashed border-primary/35" />
      <div className="absolute inset-x-4 top-[20%] flex items-center gap-1.5">
        <span className="h-px flex-1 bg-primary/30" />
        <span className="text-[0.45rem] font-bold text-primary">50–69%</span>
      </div>
      <div className="absolute inset-x-4 top-[42%] flex items-center gap-1.5">
        <span className="h-px flex-1 bg-warning/50" />
        <span className="text-[0.45rem] font-bold text-warning-foreground">
          56–69%
        </span>
      </div>
      <div className="absolute inset-x-4 bottom-[18%] flex items-center gap-1.5">
        <span className="h-px flex-1 bg-primary/30" />
        <span className="text-[0.45rem] font-bold text-primary">chin</span>
      </div>
      <span className="absolute start-1/2 top-[20%] h-[58%] w-px -translate-x-1/2 bg-primary/25" />
      <span className="absolute start-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-card" />
      <span className="absolute bottom-3 start-3 rounded-md border border-border bg-card px-1.5 py-0.5 text-[0.45rem] font-bold text-muted-foreground">
        0.41°
      </span>
    </div>
  );
}

function CorrectVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-[4/5] w-full max-w-[10.5rem] overflow-hidden rounded-xl border border-primary/30 bg-primary/[0.04]"
    >
      <div className="absolute inset-4 rounded-lg border-2 border-primary/45 bg-card shadow-sm">
        <div className="absolute inset-x-0 top-[20%] h-px bg-primary/15" />
        <div className="absolute inset-x-0 bottom-[18%] h-px bg-primary/15" />
        <div className="absolute start-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <Check className="size-6" strokeWidth={3} />
        </div>
      </div>
      <span className="absolute bottom-3 start-3 rounded-md border border-primary/30 bg-card px-1.5 py-0.5 text-[0.45rem] font-bold text-primary">
        600 × 600
      </span>
      <span className="absolute bottom-3 end-3 rounded-md border border-primary/30 bg-card px-1.5 py-0.5 text-[0.45rem] font-bold text-primary">
        &lt; 240,000 B
      </span>
    </div>
  );
}

const VISUALS = [CaptureVisual, MeasureVisual, CorrectVisual];

export function Pipeline3D() {
  const t = useT();

  return (
    <section aria-labelledby="pipeline-3d" className="mt-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="pipeline-3d"
            className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary"
          >
            {t("From photo to checked file")}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            {t(
              "A three-stage pipeline that never sends the photo anywhere. Each stage leaves evidence for the next.",
            )}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[0.625rem] font-bold uppercase tracking-[0.1em] text-muted-foreground">
          <Sparkles className="size-3 text-primary" aria-hidden="true" />
          {t("On this device")}
        </span>
      </div>

      <div className="pipeline-stage mt-8">
        <div className="pipeline-deck">
          {STAGES.map(({ icon: Icon, number, title, copy }, index) => {
            const Visual = VISUALS[index];
            return (
              <article key={number} className="pipeline-card">
                <div className="flex items-center justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-xl italic text-border">
                    {number}
                  </span>
                </div>
                <div className="mt-4">
                  <Visual />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-foreground">
                  {t(title)}
                </h3>
                <p className="mt-1.5 text-[0.75rem] leading-5 text-muted-foreground">
                  {t(copy)}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {t("Hover or focus the pipeline to flatten the perspective.")}
      </p>
    </section>
  );
}
