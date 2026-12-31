"use client";

import { useLang } from "@/components/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n";

export function T({ k }: { k: TranslationKey }) {
  const { t } = useLang();
  return <>{t(k)}</>;
}

export function LocalizedDate({
  date,
  month = "long",
}: {
  date: string;
  month?: "short" | "long";
}) {
  const { lang } = useLang();
  const formatted = new Date(date).toLocaleDateString(
    lang === "th" ? "th-TH" : "en-US",
    { year: "numeric", month }
  );
  return <>{formatted}</>;
}
