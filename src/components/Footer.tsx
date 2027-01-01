"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/LanguageProvider";

export default function Footer() {
  const pathname = usePathname();
  const { t } = useLang();

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-[#e2dacb] bg-[#f2ece1] print:hidden">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex flex-col items-center gap-1 md:items-start">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-stone-900 font-mono text-[10px] font-semibold text-[#f6f2ea]">
                P_
              </span>
              <span className="text-sm font-semibold tracking-tight text-stone-900">
                Promptfolio
              </span>
            </div>
            <p className="font-mono text-[11px] text-stone-500">
              {t("footer.tagline")}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-stone-500">
            <Link href="/" className="transition-colors hover:text-stone-900">
              {t("nav.home")}
            </Link>
            <Link href="/projects" className="transition-colors hover:text-stone-900">
              {t("nav.projects")}
            </Link>
            <Link href="/blocks" className="transition-colors hover:text-stone-900">
              {t("nav.blocks")}
            </Link>
            <Link href="/about" className="transition-colors hover:text-stone-900">
              {t("nav.about")}
            </Link>
            <Link href="/resume" className="transition-colors hover:text-stone-900">
              Resume
            </Link>
            <a
              href="https://github.com/Phonlatat"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-stone-900"
            >
              GitHub ↗
            </a>
            <a
              href="https://line.me/ti/p/~h2ozn"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-stone-900"
            >
              LINE ↗
            </a>
          </div>

          <p className="font-mono text-[11px] text-stone-400">
            © {new Date().getFullYear()} H2o
          </p>
        </div>
      </div>
    </footer>
  );
}
