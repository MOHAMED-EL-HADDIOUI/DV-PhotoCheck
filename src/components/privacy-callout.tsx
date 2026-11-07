import { LockKeyhole } from "lucide-react";
import { cn } from "@/lib/utils";

export function PrivacyCallout({
  className,
  title = "Your photo never leaves this browser",
  children = "Image decoding and model inference run locally. No upload endpoint, cloud AI service, analytics, account, or database receives your photo.",
}: {
  className?: string;
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-primary/15 bg-primary/[0.055] p-4",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <LockKeyhole className="size-4" aria-hidden="true" />
        {title}
      </p>
      <p className="mt-1.5 pl-6 text-[0.8125rem] leading-5 text-muted-foreground">
        {children}
      </p>
    </div>
  );
}
