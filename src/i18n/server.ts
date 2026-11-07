import { en, type MessageKey } from "@/i18n/messages/en";
import { fr } from "@/i18n/messages/fr";
import { ar } from "@/i18n/messages/ar";
import { es } from "@/i18n/messages/es";
import type { Locale } from "@/i18n/config";
import { formatMessage, type MessageParams } from "@/i18n/format";

export type Dictionary = Record<string, string>;

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr, ar, es };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export type Translate = (key: MessageKey, params?: MessageParams) => string;

export function getTranslator(locale: Locale): Translate {
  const dictionary = getDictionary(locale);
  return (key, params) =>
    formatMessage(dictionary[key] ?? en[key] ?? key, params);
}
