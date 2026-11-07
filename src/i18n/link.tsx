"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "@/i18n/provider";
import { localizePath } from "@/i18n/format";

type LinkProps = ComponentProps<typeof Link>;

export function LocalizedLink({ href, ...props }: LinkProps) {
  const locale = useLocale();
  const localized = typeof href === "string" ? localizePath(locale, href) : href;
  return <Link href={localized} {...props} />;
}
