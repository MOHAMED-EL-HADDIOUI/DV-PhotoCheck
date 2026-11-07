"use client";

import Link from "next/link";
import { ExternalLink, LockKeyhole } from "lucide-react";
import { DeveloperCredit } from "@/components/developer-credit";
import { Logo } from "@/components/logo";
import { localizePath } from "@/i18n/format";
import { useLocale, useT } from "@/i18n/provider";

export function SiteFooter() {
  const locale = useLocale();
  const t = useT();

  return (
    <footer className="no-print mt-20 border-t border-border bg-[#eeeee7] dark:bg-[#0a120f]">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-md">
          <Logo />
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {t("footer.description")}
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
            {t("footer.localByDesign")}
          </p>
        </div>

        <nav aria-label={t("footer.appLinks")} className="text-sm">
          <h2 className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {t("footer.theCheck")}
          </h2>
          <ul className="mt-4 space-y-3">
            <li>
              <Link
                href={localizePath(locale, "/upload")}
                className="text-foreground hover:text-primary"
              >
                {t("nav.checkPhoto")}
              </Link>
            </li>
            <li>
              <Link
                href={localizePath(locale, "/requirements")}
                className="text-foreground hover:text-primary"
              >
                {t("nav.requirements")}
              </Link>
            </li>
            <li>
              <Link
                href={localizePath(locale, "/docs")}
                className="text-foreground hover:text-primary"
              >
                {t("nav.docs")}
              </Link>
            </li>
            <li>
              <Link
                href={localizePath(locale, "/privacy")}
                className="text-foreground hover:text-primary"
              >
                {t("nav.privacy")}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="text-sm">
          <h2 className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {t("footer.officialSource")}
          </h2>
          <p className="mt-4 leading-6 text-muted-foreground">
            {t("footer.officialCopy")}
          </p>
          <a
            href="https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry/diversity-visa-submit-entry1.html"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            travel.state.gov
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{t("footer.opensNewTab")}</span>
          </a>
        </div>
      </div>

      <div className="border-t border-border/80">
        <div className="container-page flex flex-col gap-2 py-5 text-xs leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.independent")}</p>
          <p>{t("footer.profileReviewed")}</p>
        </div>
        <div className="container-page border-t border-border/60 py-5">
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  );
}
