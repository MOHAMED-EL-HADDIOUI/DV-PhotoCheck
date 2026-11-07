import { ScanFace } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative flex size-9 items-center justify-center rounded-[0.65rem] bg-primary text-primary-foreground shadow-sm">
        <ScanFace className="size-[1.3rem]" strokeWidth={1.8} aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-card bg-accent" />
      </span>
      <span
        className={cn(
          "items-baseline gap-1.5 text-[1.02rem] font-bold tracking-[-0.025em]",
          compact ? "hidden sm:flex" : "flex",
        )}
      >
        <span>DV</span>
        <span className="font-serif font-semibold italic tracking-[-0.01em] text-primary">
          PhotoCheck
        </span>
      </span>
    </span>
  );
}
