"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/provider";

export type WorkflowStep =
  | "upload"
  | "preview"
  | "analysis"
  | "results"
  | "export";

const STEPS: ReadonlyArray<{ id: WorkflowStep; label: string }> = [
  { id: "upload", label: "Upload" },
  { id: "preview", label: "Preview" },
  { id: "analysis", label: "Analyze" },
  { id: "results", label: "Review" },
  { id: "export", label: "Export" },
];

export function WorkflowSteps({
  current,
  className,
}: {
  current: WorkflowStep;
  className?: string;
}) {
  const t = useT();
  const currentIndex = STEPS.findIndex((step) => step.id === current);

  return (
    <nav aria-label={t("Photo check progress")} className={cn("w-full", className)}>
      <ol className="flex items-center gap-1.5">
        {STEPS.map((step, index) => {
          const complete = index < currentIndex;
          const active = index === currentIndex;
          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1.5">
              <div
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 sm:px-3",
                  active && "bg-card shadow-sm ring-1 ring-border",
                )}
                aria-current={active ? "step" : undefined}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] font-bold",
                    complete &&
                      "border-primary bg-primary text-primary-foreground",
                    active &&
                      !complete &&
                      "border-primary bg-primary/10 text-primary",
                    !active &&
                      !complete &&
                      "border-border bg-secondary/50 text-muted-foreground",
                  )}
                >
                  {complete ? (
                    <>
                      <Check
                        className="size-3.5"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                      <span className="sr-only">{t("Completed")}</span>
                    </>
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "hidden truncate text-xs font-semibold sm:block",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {t(step.label)}
                </span>
              </div>
              {index < STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-px w-2 shrink-0 sm:w-3",
                    complete ? "bg-primary/50" : "bg-border",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground sm:text-start">
        {t("Step {current} of {total} · {label}", {
          current: currentIndex + 1,
          total: STEPS.length,
          label: t(STEPS[currentIndex]?.label ?? "Check"),
        })}
      </p>
    </nav>
  );
}
