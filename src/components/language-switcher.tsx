"use client";

import { Globe2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_META,
  type Locale,
} from "@/i18n/config";
import { stripLocale } from "@/i18n/format";
import { useLocale, useT } from "@/i18n/provider";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();

  function change(next: Locale) {
    if (next === current) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const rest = stripLocale(pathname);
    const search = window.location.search;
    const hash = window.location.hash;
    router.push(`/${next}${rest === "/" ? "" : rest}${search}${hash}`);
  }

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t("language.select")}</span>
      <Globe2
        className="pointer-events-none absolute start-2 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <select
        value={current}
        onChange={(event) => change(event.target.value as Locale)}
        aria-label={t("language.select")}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-card py-1 pe-2 ps-7 text-xs font-semibold text-foreground shadow-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {LOCALES.map((locale) => (
          <option key={locale} value={locale}>
            {compact ? LOCALE_META[locale].short : LOCALE_META[locale].label}
          </option>
        ))}
      </select>
    </label>
  );
}
