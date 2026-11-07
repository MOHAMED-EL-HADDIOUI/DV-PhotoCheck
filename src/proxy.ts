import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALES,
  LOCALE_COOKIE,
  type Locale,
} from "@/i18n/config";

function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (cookie && isLocale(cookie)) return cookie;

  const header = request.headers.get("accept-language");
  if (!header) return DEFAULT_LOCALE;

  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const q = quality ? Number(quality.slice(2)) : 1;
      return {
        tag: tag.toLowerCase(),
        q: Number.isFinite(q) ? q : 0,
        index,
      };
    })
    .sort((a, b) => b.q - a.q || a.index - b.index);

  for (const entry of ranked) {
    const base = entry.tag.split("-")[0];
    if (isLocale(base)) return base;
    const match = LOCALES.find(
      (locale) => entry.tag === locale || entry.tag.startsWith(`${locale}-`),
    );
    if (match) return match;
  }

  return DEFAULT_LOCALE;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/").filter(Boolean)[0];

  if (first && isLocale(first)) {
    return NextResponse.next();
  }

  const locale = preferredLocale(request);
  const target = new URL(
    `/${locale}${pathname === "/" ? "" : pathname}${search}`,
    request.url,
  );
  const response = NextResponse.redirect(target);
  response.headers.set("Vary", "Accept-Language");
  return response;
}

export const config = {
  matcher: ["/((?!_next|api|mediapipe|.*\\..*).*)"],
};
