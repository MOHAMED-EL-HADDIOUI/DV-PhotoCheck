import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SupportAssistant } from "@/components/support-assistant";
import { SessionProvider } from "@/providers/session-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import {
  isLocale,
  LOCALES,
  LOCALE_META,
  localeDir,
  type Locale,
} from "@/i18n/config";
import { getDictionary, getTranslator } from "@/i18n/server";
import { I18nProvider } from "@/i18n/provider";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = (await params) as { lang: string };
  if (!isLocale(lang)) return {};
  const t = getTranslator(lang);
  return {
    title: {
      default: t("meta.title"),
      template: `%s — DV PhotoCheck`,
    },
    description: t("meta.description"),
    applicationName: "DV PhotoCheck",
    keywords: [
      "Diversity Visa",
      "DV lottery photo",
      "visa photo checker",
      "600x600 photo",
      "photo compliance",
    ],
    authors: [{ name: "DV PhotoCheck" }],
    creator: "DV PhotoCheck",
    robots: { index: true, follow: true },
    alternates: {
      languages: Object.fromEntries(
        LOCALES.map((locale) => [LOCALE_META[locale].intl, `/${locale}`]),
      ),
    },
    openGraph: {
      title: t("meta.title"),
      description: t("meta.ogDescription"),
      type: "website",
      locale: LOCALE_META[lang].ogLocale,
      siteName: "DV PhotoCheck",
    },
    category: "technology",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0d5c45" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1511" },
  ],
  colorScheme: "light dark",
};

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = (await params) as { lang: string };
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dictionary = getDictionary(locale);
  const t = getTranslator(locale);

  return (
    <html
      lang={locale}
      dir={localeDir(locale)}
      className="h-full"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          {t("header.skip")}
        </a>
        <I18nProvider locale={locale} messages={dictionary}>
          <ThemeProvider>
            <SessionProvider>
              <SiteHeader />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <SiteFooter />
              <SupportAssistant />
            </SessionProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
