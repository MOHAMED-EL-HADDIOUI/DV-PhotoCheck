"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import type { Locale } from "@/i18n/config";
import { formatMessage, type MessageParams } from "@/i18n/format";
import { en, type MessageKey } from "@/i18n/messages/en";
import type { Dictionary, Translate } from "@/i18n/server";

interface I18nContextValue {
  locale: Locale;
  messages: Dictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Dictionary;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return value;
}

export function useT(): Translate {
  const { messages } = useI18n();
  return useMemo(
    () => (key: MessageKey, params?: MessageParams) =>
      formatMessage(messages[key] ?? en[key] ?? key, params),
    [messages],
  );
}

export function useLocale(): Locale {
  return useI18n().locale;
}
