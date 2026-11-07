import type { Locale } from "@/i18n/config";

export type MessageParams = Readonly<Record<string, string | number>>;

export function formatMessage(
  template: string,
  params?: MessageParams,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, {
    numberingSystem: "latn",
    maximumFractionDigits: 1,
    ...options,
  }).format(value);
}

export function formatDate(
  value: string | Date,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale, {
    numberingSystem: "latn",
    dateStyle: "long",
    ...options,
  }).format(date);
}

export function formatBytesLocalized(
  bytes: number,
  locale: Locale,
): string {
  if (!Number.isFinite(bytes) || bytes < 0) return formatNumber(0, locale);
  if (bytes < 1024) return `${formatNumber(bytes, locale)} B`;
  if (bytes < 1024 * 1024) {
    return `${formatNumber(bytes / 1024, locale, { maximumFractionDigits: 1 })} KB`;
  }
  return `${formatNumber(bytes / (1024 * 1024), locale, { maximumFractionDigits: 1 })} MB`;
}

export function localizePath(locale: Locale, href: string): string {
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("#")
  ) {
    return href;
  }
  const clean = href.startsWith("/") ? href : `/${href}`;
  const segments = clean.split("/").filter(Boolean);
  if (segments.length > 0 && isSupportedSegment(segments[0])) {
    segments[0] = locale;
    return `/${segments.join("/")}`;
  }
  return `/${locale}${clean === "/" ? "" : clean}`;
}

function isSupportedSegment(segment: string): boolean {
  return segment === "en" || segment === "fr" || segment === "ar" || segment === "es";
}

export function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isSupportedSegment(segments[0])) {
    const rest = segments.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname;
}
