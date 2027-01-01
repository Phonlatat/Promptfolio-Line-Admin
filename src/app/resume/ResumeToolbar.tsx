"use client";

import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";

export default function ResumeToolbar() {
  const { lang } = useLang();

  return (
    <div className="mx-auto mb-6 flex max-w-[840px] flex-wrap items-center justify-between gap-3 print:hidden">
      <div className="flex items-center gap-3">
        <Link
          href="/about"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2 font-mono text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
        >
          ← {lang === "en" ? "Back to About" : "กลับหน้า About"}
        </Link>
        <span className="hidden font-mono text-[11px] text-stone-400 sm:inline">
          {"// live_synced_from_db"}
        </span>
      </div>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-[#f6f2ea] shadow-sm transition-colors hover:bg-stone-800"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
        {lang === "en" ? "Download PDF / Print" : "บันทึกเป็น PDF / พิมพ์"}
      </button>
    </div>
  );
}
