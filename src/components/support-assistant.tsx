"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Loader2, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useLocale, useT } from "@/i18n/provider";

type ChatEntry = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const SUGGESTIONS = [
  "How does DV PhotoCheck work?",
  "What are the 600 × 600 JPEG rules?",
  "Is my photo uploaded anywhere?",
  "Who built this app?",
];

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function SupportAssistant() {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    logRef.current?.scrollTo({
      top: logRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [entries, pending, open]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    const nextEntries: ChatEntry[] = [
      ...entries,
      { id: createId(), role: "user", content: trimmed },
    ];
    setEntries(nextEntries);
    setInput("");
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          messages: nextEntries.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = (await response.json()) as { reply?: unknown };
      if (!response.ok || typeof data.reply !== "string") {
        throw new Error("support-unavailable");
      }
      setEntries((current) => [
        ...current,
        { id: createId(), role: "assistant", content: data.reply as string },
      ]);
    } catch {
      setError(t("The assistant could not answer just now. Please try again."));
    } finally {
      setPending(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  return (
    <div className="no-print">
      {open ? (
        <section
          role="dialog"
          aria-label={t("DV PhotoCheck support assistant")}
          className="fixed bottom-24 end-4 z-50 flex max-h-[min(34rem,calc(100vh-8rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:end-6"
        >
          <header className="flex items-start justify-between gap-3 border-b border-border bg-secondary/50 px-4 py-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                {t("DV PhotoCheck assistant")}
              </p>
              <p className="mt-1 text-[0.6875rem] leading-4 text-muted-foreground">
                {t("Messages are sent to NVIDIA. Photos never are.")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                launcherRef.current?.focus();
              }}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={t("Close support assistant")}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm"
          >
            {entries.length === 0 ? (
              <div className="space-y-3">
                <p className="leading-6 text-muted-foreground">
                  {t(
                    "Ask anything about DV PhotoCheck, the photo rules, privacy, or how to fix a rejected photo.",
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(t(suggestion))}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-left text-[0.6875rem] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {t(suggestion)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {entries.map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.role === "user"
                    ? "ms-auto max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-3.5 py-2.5 text-primary-foreground"
                    : "me-auto max-w-[90%] rounded-2xl rounded-es-md bg-secondary px-3.5 py-2.5 text-foreground"
                }
              >
                <p className="whitespace-pre-wrap break-words leading-6">
                  {entry.content}
                </p>
              </div>
            ))}

            {pending ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                {t("Thinking…")}
              </p>
            ) : null}

            {error ? (
              <p role="alert" className="text-xs leading-5 text-destructive">
                {error}
              </p>
            ) : null}
          </div>

          <form
            onSubmit={onSubmit}
            className="border-t border-border bg-card px-3 py-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onInputKeyDown}
                rows={2}
                maxLength={4000}
                placeholder={t("Type your question…")}
                aria-label={t("Your question")}
                className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30"
              />
              <button
                type="submit"
                disabled={pending || input.trim().length === 0}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                aria-label={t("Send question")}
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-2 text-[0.625rem] leading-4 text-muted-foreground">
              {t(
                "Answers may be incomplete. The Department of State makes the final decision.",
              )}
            </p>
          </form>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={t("Open support assistant")}
        className="fixed bottom-5 end-4 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:end-6"
      >
        {open ? (
          <X className="size-4" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-4" aria-hidden="true" />
        )}
        {open ? t("Close") : t("Ask AI")}
      </button>
    </div>
  );
}
