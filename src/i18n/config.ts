export const LOCALES = ["en", "fr", "ar", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_META: Record<
  Locale,
  { label: string; short: string; dir: "ltr" | "rtl"; intl: string; ogLocale: string }
> = {
  en: {
    label: "English",
    short: "EN",
    dir: "ltr",
    intl: "en-US",
    ogLocale: "en_US",
  },
  fr: {
    label: "Français",
    short: "FR",
    dir: "ltr",
    intl: "fr-FR",
    ogLocale: "fr_FR",
  },
  ar: {
    label: "العربية",
    short: "AR",
    dir: "rtl",
    intl: "ar",
    ogLocale: "ar_AR",
  },
  es: {
    label: "Español",
    short: "ES",
    dir: "ltr",
    intl: "es-ES",
    ogLocale: "es_ES",
  },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function localeDir(locale: Locale): "ltr" | "rtl" {
  return LOCALE_META[locale].dir;
}
