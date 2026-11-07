"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  description?: React.ReactNode;
}

/**
 * Native checkbox styled with a visible custom indicator. The real input stays
 * focusable and screen-reader accessible; clicking the whole block toggles it.
 */
const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, ...props }, ref) => {
    return (
      <label
        className={cn(
          "group flex cursor-pointer gap-3 rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary/35 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:checked]:border-primary/40 has-[:checked]:bg-primary/[0.045]",
          className,
        )}
      >
        <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-input bg-card transition-colors group-has-[:checked]:border-primary group-has-[:checked]:bg-primary">
          <input
            ref={ref}
            type="checkbox"
            className="peer sr-only"
            {...props}
          />
          <Check
            aria-hidden="true"
            className="size-3.5 scale-50 text-primary-foreground opacity-0 transition-[transform,opacity] group-has-[:checked]:scale-100 group-has-[:checked]:opacity-100"
            strokeWidth={3}
          />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-5 text-foreground">
            {label}
          </span>
          {description ? (
            <span className="mt-1 block text-[0.8125rem] leading-5 text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    );
  },
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
