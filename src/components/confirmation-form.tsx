"use client";

import { CalendarDays, CheckCircle2, Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CONFIRMATION_LABELS } from "@/lib/confirmations";
import { getUserConfirmationProgress } from "@/lib/validation/status";
import type { UserConfirmations } from "@/types/validation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useT } from "@/i18n/provider";

export function ConfirmationForm({
  confirmations,
  onChange,
}: {
  confirmations: UserConfirmations;
  onChange: (patch: Partial<UserConfirmations>) => void;
}) {
  const t = useT();
  const progress = getUserConfirmationProgress(confirmations);
  const remaining = CONFIRMATION_LABELS.filter(
    ({ key }) => !confirmations[key],
  ).length;
  const allDone = remaining === 0 && confirmations.photoDate.trim().length > 0;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section id="confirmations" aria-labelledby="confirmations-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-primary">
            {t("Required statements")}
          </p>
          <h2
            id="confirmations-heading"
            className="mt-1 font-serif text-[1.65rem] font-semibold tracking-[-0.025em]"
          >
            {t("Confirm what a model cannot know")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t(
              "These facts cannot be verified from pixels. Your answers are recorded separately from automated evidence and never described as computer vision results.",
            )}
          </p>
        </div>
        <div className="w-full shrink-0 sm:w-36">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-muted-foreground">{t("Completed")}</span>
            <span aria-live="polite">{t("{percent}%", { percent: progress })}</span>
          </div>
          <Progress
            value={progress}
            aria-label={t("Confirmations {percent}% complete", {
              percent: progress,
            })}
            className="mt-2 h-1.5"
          />
        </div>
      </div>

      <Alert variant="info" className="mt-5">
        <Info aria-hidden="true" />
        <AlertDescription>
          {t(
            "Photo date and seven statements are required. Accepting a photo with unanswered items produces",
          )}{" "}
          <strong>{t("MANUAL REVIEW REQUIRED")}</strong>
          {t(", never a pass.")}
        </AlertDescription>
      </Alert>

      <div className="mt-5 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <Label htmlFor="photo-date" className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" aria-hidden="true" />
          {t("Date the photograph was taken")}
        </Label>
        <p className="mt-1 text-[0.8125rem] leading-5 text-muted-foreground">
          {t(
            "Required for the six-month freshness check. This is your statement; the app does not read EXIF capture dates.",
          )}
        </p>
        <Input
          id="photo-date"
          name="photo-date"
          type="date"
          value={confirmations.photoDate}
          max={today}
          onChange={(event) => onChange({ photoDate: event.target.value })}
          className="mt-3 max-w-xs"
          required
        />
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">{t("Required photo statements")}</legend>
        <div className="grid gap-3">
          {CONFIRMATION_LABELS.map(({ key, label, description }) => (
            <Checkbox
              key={key}
              name={key}
              checked={confirmations[key]}
              onChange={(event) => onChange({ [key]: event.target.checked })}
              label={t(label)}
              description={t(description)}
            />
          ))}
        </div>
      </fieldset>

      {allDone ? (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-success-soft px-3.5 py-2.5 text-sm font-medium text-success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t("All required statements are complete.")}
        </p>
      ) : (
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          {remaining > 0
            ? t("{count} statements still to confirm.", { count: remaining })
            : t("Add the date the photograph was taken.")}
        </p>
      )}
    </section>
  );
}
