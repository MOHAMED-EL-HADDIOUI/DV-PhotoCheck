import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { buildSystemPrompt } from "@/lib/support/prompt";

export type SupportRole = "user" | "assistant";

export type SupportMessage = {
  role: SupportRole;
  content: string;
};

export type ChatMessage = {
  role: "system" | SupportRole;
  content: string;
};

export const SUPPORT_LIMITS = {
  maxMessages: 16,
  maxContentLength: 4000,
  maxTotalLength: 24000,
} as const;

export function parseLocale(value: unknown): Locale {
  return typeof value === "string" && isLocale(value) ? value : DEFAULT_LOCALE;
}

export function parseSupportMessages(value: unknown): SupportMessage[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (value.length > SUPPORT_LIMITS.maxMessages) return null;

  const messages: SupportMessage[] = [];
  let total = 0;

  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > SUPPORT_LIMITS.maxContentLength) return null;
    total += trimmed.length;
    if (total > SUPPORT_LIMITS.maxTotalLength) return null;
    messages.push({ role, content: trimmed });
  }

  const last = messages[messages.length - 1];
  if (last.role !== "user") return null;
  return messages;
}

export function buildSupportMessages(
  history: SupportMessage[],
  locale: Locale,
): ChatMessage[] {
  return [
    { role: "system", content: buildSystemPrompt(locale) },
    ...history.map(({ role, content }) => ({ role, content })),
  ];
}
