"use client";

import type { MessageParams } from "@/i18n/format";
import { useT } from "@/i18n/provider";

export function T({
  k,
  values,
}: {
  k: string;
  values?: MessageParams;
}) {
  const t = useT();
  return <>{t(k, values)}</>;
}
