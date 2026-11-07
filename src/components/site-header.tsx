"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLocale, useT } from "@/i18n/provider";
import { localizePath, stripLocale } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/i18n/messages/en";

const NAV_ITEMS = [
  { href: "/", key: "nav.home", exact: true },
  { href: "/requirements", key: "nav.requirements" },
  { href: "/docs", key: "nav.docs" },
  { href: "/privacy", key: "nav.privacy" },
] as const satisfies ReadonlyArray<{
  href: string;
  key: MessageKey;
  exact?: boolean;
}>;

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = stripLocale(usePathname());
  const locale = useLocale();
  const t = useT();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border/80 bg-background/92 backdrop-blur-md supports-[backdrop-filter]:bg-background/82">
      <div className="container-page flex h-[4.25rem] items-center justify-between gap-4">
        <Link
          href={localizePath(locale, "/")}
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          aria-label={t("header.homeAria")}
        >
          <Logo />
        </Link>

        <nav
          aria-label={t("header.primaryNav")}
          className="hidden items-center gap-0.5 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href, "exact" in item && item.exact);
            return (
              <Link
                key={item.href}
                href={localizePath(locale, item.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-[0.8125rem] font-semibold transition-colors",
                  active
                    ? "bg-secondary text-primary"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                )}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <span className="hidden items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-muted-foreground lg:flex">
            <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
            {t("header.local")}
          </span>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href={localizePath(locale, "/upload")}>
              {t("nav.checkPhoto")}
            </Link>
          </Button>
        </div>
      </div>

      <nav
        aria-label={t("header.mobileNav")}
        className="container-page flex items-center gap-1 overflow-x-auto pb-3 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, "exact" in item && item.exact);
          return (
            <Link
              key={item.href}
              href={localizePath(locale, item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold",
                active
                  ? "bg-secondary text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(item.key)}
            </Link>
          );
        })}
        <Link
          href={localizePath(locale, "/upload")}
          className="whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground sm:hidden"
        >
          {t("nav.checkPhoto")}
        </Link>
      </nav>
    </header>
  );
}
