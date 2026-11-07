"use client";

import { CircleCheck, CircleHelp, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ValidationStatus } from "@/types/validation";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/provider";

const STATUS_KEYS: Record<ValidationStatus, string> = {
  pass: "Pass",
  fail: "Needs correction",
  review: "Needs review",
};

export function StatusIcon({
  status,
  className,
}: {
  status: ValidationStatus;
  className?: string;
}) {
  if (status === "pass") {
    return (
      <CircleCheck
        className={cn("size-4 text-success", className)}
        aria-hidden="true"
      />
    );
  }
  if (status === "fail") {
    return (
      <TriangleAlert
        className={cn("size-4 text-destructive", className)}
        aria-hidden="true"
      />
    );
  }
  return (
    <CircleHelp
      className={cn("size-4 text-warning", className)}
      aria-hidden="true"
    />
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: ValidationStatus;
  className?: string;
}) {
  const t = useT();
  const variant =
    status === "pass" ? "pass" : status === "fail" ? "fail" : "review";
  return (
    <Badge variant={variant} className={className}>
      <StatusIcon status={status} className="size-3" />
      {t(STATUS_KEYS[status])}
    </Badge>
  );
}
