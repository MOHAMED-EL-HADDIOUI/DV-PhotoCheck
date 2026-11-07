"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadValidationReport } from "@/lib/report";
import { useT } from "@/i18n/provider";
import type { PhotoAnalysis } from "@/types/validation";

export function ReportButtons({
  analysis,
  className,
  compact = false,
}: {
  analysis: PhotoAnalysis;
  className?: string;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant={compact ? "ghost" : "secondary"}
          size={compact ? "sm" : "default"}
          onClick={() => downloadValidationReport(analysis)}
        >
          <Download aria-hidden="true" />
          {t("Download JSON report")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size={compact ? "sm" : "default"}
          className="no-print"
          onClick={() => window.print()}
        >
          <Printer aria-hidden="true" />
          {t("Print")}
        </Button>
      </div>
    </div>
  );
}
