"use client";

import { GitBranch, Globe, Link2 } from "lucide-react";
import { useT } from "@/i18n/provider";
import { cn } from "@/lib/utils";

const LINKS = [
  {
    href: "https://www.linkedin.com/in/mohamed-el-haddioui/",
    label: "LinkedIn",
    Icon: Link2,
  },
  {
    href: "https://github.com/MOHAMED-EL-HADDIOUI",
    label: "GitHub",
    Icon: GitBranch,
  },
  {
    href: "https://mohamedelhaddioui.netlify.app/",
    label: "Portfolio",
    Icon: Globe,
  },
];

export function DeveloperCredit({ className }: { className?: string }) {
  const t = useT();

  return (
    <div
      className={cn(
        "flex flex-col gap-2 text-xs leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p>
        {t("Designed & built by")}{" "}
        <span className="font-semibold text-foreground">
          MOHAMED EL HADDIOUI
        </span>{" "}
        · {t("Software & AI Engineer")}
      </p>
      <ul className="flex flex-wrap items-center gap-3">
        {LINKS.map(({ href, label, Icon }) => (
          <li key={href}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
              <span className="sr-only">({t("opens in a new tab")})</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
