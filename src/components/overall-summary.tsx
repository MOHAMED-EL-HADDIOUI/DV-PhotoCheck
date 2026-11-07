"use client";

import type { ReactNode } from "react";
import {
  CircleCheckBig,
  CircleHelp,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import type { OverallSummary } from "@/types/validation";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/provider";

const SUMMARY_STYLES = {
  passed: {
    panel: "border-success/25 bg-success-soft",
    icon: "bg-success text-white dark:text-[#07130e]",
    label: "text-success",
    Icon: CircleCheckBig,
  },
  corrections: {
    panel: "border-destructive/20 bg-danger-soft",
    icon: "bg-destructive text-white dark:text-[#1c0908]",
    label: "text-destructive",
    Icon: TriangleAlert,
  },
  "manual-review": {
    panel: "border-warning/25 bg-warning-soft",
    icon: "bg-warning text-white dark:text-[#1a1203]",
    label: "text-warning",
    Icon: CircleHelp,
  },
} as const;

export function OverallSummaryPanel({
  summary,
  compact = false,
  className,
}: {
  summary: OverallSummary;
  compact?: boolean;
  className?: string;
}) {
  const t = useT();
  const style = SUMMARY_STYLES[summary.status];
  const Icon = style.Icon;

  return (
    <section
      aria-label={t("Overall photo check result")}
      className={cn(
        "overflow-hidden rounded-2xl border shadow-panel",
        style.panel,
        className,
      )}
    >
      <div className={cn("flex items-start gap-4", compact ? "p-5" : "p-6 sm:p-7")}>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl shadow-sm",
            style.icon,
            compact ? "size-11" : "size-12",
          )}
        >
          <Icon
            className={compact ? "size-5" : "size-6"}
            aria-hidden="true"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-[0.6875rem] font-extrabold uppercase tracking-[0.16em]",
              style.label,
            )}
          >
            {t(summary.label)}
          </p>
          <h2
            className={cn(
              "mt-1.5 font-serif font-semibold leading-[1.15] tracking-[-0.025em] text-foreground",
              compact ? "text-xl" : "text-2xl sm:text-[1.75rem]",
            )}
          >
            {t(summary.headline)}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t(summary.description)}
          </p>
        </div>
        {!compact ? (
          <ShieldCheck
            className="hidden size-10 shrink-0 text-foreground/10 lg:block"
            aria-hidden="true"
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-stretch gap-px border-t border-black/[0.06] bg-black/[0.06] dark:border-white/10 dark:bg-white/10">
        <SummaryCount
          label="Automated passes"
          value={summary.automatedPasses}
        />
        <SummaryCount
          label="Need correction"
          value={summary.automatedIssues + summary.userFailures}
        />
        <SummaryCount
          label="Need review"
          value={summary.automatedReviews + summary.userPending}
        />
        <SummaryCount
          label="Tech export"
          value={t(summary.technicalExportBlocked ? "Blocked" : "Ready")}
          tone={summary.technicalExportBlocked ? "danger" : "success"}
        />
      </div>
    </section>
  );
}

function SummaryCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: ReactNode;
  tone?: "danger" | "success";
}) {
  const t = useT();
  return (
    <div className="min-w-[7.5rem] flex-1 bg-white/55 px-4 py-3.5 dark:bg-white/[0.04]">
      <p
        className={cn(
          "text-lg font-bold tabular-nums",
          tone === "danger"
            ? "text-destructive"
            : tone === "success"
              ? "text-success"
              : "text-foreground",
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
        {t(label)}
      </p>
    </div>
  );
}
