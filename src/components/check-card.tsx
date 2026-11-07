"use client";

import { BadgeCheck, FlaskConical } from "lucide-react";
import type { ValidationCheck } from "@/types/validation";
import { StatusBadge } from "@/components/status-badge";
import { useT, useLocale } from "@/i18n/provider";
import { formatNumber } from "@/i18n/format";
import { cn } from "@/lib/utils";

export function CheckCard({
  check,
  className,
}: {
  check: ValidationCheck;
  className?: string;
}) {
  const t = useT();
  const locale = useLocale();
  const needsAction = check.status !== "pass";

  return (
    <li
      className={cn(
        "rounded-xl border bg-card p-4 shadow-sm sm:p-5",
        check.status === "fail" && "border-destructive/25",
        check.status === "review" && "border-warning/25",
        check.status === "pass" && "border-border",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold leading-5 text-foreground">
              {t(check.title)}
            </h3>
            <StatusBadge status={check.status} />
            {check.verification === "user-confirmed" ? (
              <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                <BadgeCheck className="size-3.5 text-primary" aria-hidden="true" />
                {t("Your confirmation")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                <FlaskConical className="size-3.5" aria-hidden="true" />
                {t("Automated")}
              </span>
            )}
          </div>

          <div className="mt-2 grid gap-1 text-[0.8125rem] leading-5 text-muted-foreground sm:grid-cols-2 sm:gap-4">
            {check.measured ? (
              <p>
                <span className="font-semibold text-foreground">
                  {t("Measured:")}
                </span>{" "}
                {t(check.measured)}
              </p>
            ) : null}
            {check.expected ? (
              <p>
                <span className="font-semibold text-foreground">
                  {t("Expected:")}
                </span>{" "}
                {t(check.expected)}
              </p>
            ) : null}
          </div>

          {needsAction ? (
            <div className="mt-3 grid gap-2 text-[0.8125rem] leading-5">
              <p className="text-muted-foreground">{t(check.explanation)}</p>
              <p className="rounded-lg bg-secondary/60 px-3 py-2 text-foreground">
                <span className="font-semibold">{t("How to address it:")}</span>{" "}
                {t(check.correction)}
              </p>
            </div>
          ) : null}

          <details className="group mt-3 text-[0.8125rem]">
            <summary className="w-fit cursor-pointer list-none font-semibold text-primary underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
              {needsAction
                ? t("Rule, evidence, and method")
                : t("Why this passed")}
            </summary>
            <div className="mt-2 grid gap-2 rounded-lg border border-border/80 bg-secondary/30 p-3 text-muted-foreground">
              <p>
                <span className="font-semibold text-foreground">
                  {t("Official requirement:")}
                </span>{" "}
                {t(check.requirement)}
              </p>
              {!needsAction ? <p>{t(check.explanation)}</p> : null}
              <p>
                <span className="font-semibold text-foreground">
                  {t("Method:")}
                </span>{" "}
                {t(check.method)}
              </p>
              {check.confidence ? (
                <p>
                  <span className="font-semibold text-foreground">
                    {t("Confidence:")}
                  </span>{" "}
                  {t("{percent}% via {method}", {
                    percent: formatNumber(
                      Math.round(check.confidence.value * 100),
                      locale,
                    ),
                    method: t(check.confidence.method),
                  })}
                </p>
              ) : null}
            </div>
          </details>
        </div>
      </div>
    </li>
  );
}
