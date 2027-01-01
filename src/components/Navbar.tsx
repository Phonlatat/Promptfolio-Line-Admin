"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { useLang } from "@/components/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n";

const navLinks: { href: string; key: TranslationKey; slug: string }[] = [
  { href: "/", key: "nav.home", slug: "" },
  { href: "/projects", key: "nav.projects", slug: "projects" },
  { href: "/blocks", key: "nav.blocks", slug: "blocks" },
  { href: "/about", key: "nav.about", slug: "about" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const { lang, setLang, t } = useLang();

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { username: null }))
      .then((data: { username?: string | null }) => {
        if (active) setUsername(data.username ?? null);
      })
      .catch(() => {
        if (active) setUsername(null);
      });
    return () => {
      active = false;
    };
  }, [pathname, isAdminRoute]);

  if (isAdminRoute) return null;

  const activeLink = navLinks
    .filter((l) =>
      l.href === "/" ? pathname === "/" : pathname.startsWith(l.href)
    )
    .at(-1);

  return (
    <m.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 border-b border-[#e2dacb]/80 bg-[#f6f2ea]/88 backdrop-blur-md print:hidden"
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Minimal Software Engineer Logo + Breadcrumb */}
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 font-mono text-xs font-semibold text-[#f6f2ea] transition-transform duration-200 group-hover:scale-105">
            P_
          </span>

          <span className="flex items-baseline gap-1.5">
            <span className="text-[14px] font-semibold tracking-tight text-stone-900">
              Promptfolio
            </span>

            <AnimatePresence mode="wait">
              {activeLink && activeLink.href !== "/" && (
                <m.span
                  key={activeLink.slug}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 5 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="font-mono text-[11px] text-stone-400 select-none"
                >
                  /{activeLink.slug}
                </m.span>
              )}
            </AnimatePresence>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 rounded-full border border-[#e2dacb] bg-[#fbf9f5] p-1 md:flex">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-full px-4 py-1.5 text-[13px] transition-colors duration-200 ${
                  isActive
                    ? "font-medium text-stone-900"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {isActive && (
                  <m.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-[#efe9dd]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {t(link.key)}
              </Link>
            );
          })}
        </div>

        {/* Right: Language Switcher + Contact + Auth */}
        <div className="hidden items-center gap-2 md:flex">
          {/* TH / EN Auto-detected Toggle */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] p-0.5 font-mono text-[11px]"
          >
            <button
              type="button"
              onClick={() => setLang("th")}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === "th"
                  ? "bg-stone-900 font-medium text-[#f6f2ea]"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              TH
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === "en"
                  ? "bg-stone-900 font-medium text-[#f6f2ea]"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              EN
            </button>
          </div>

          <Link
            href="/about#connect"
            className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-[12px] font-medium text-[#f6f2ea] transition-all duration-200 hover:bg-stone-800"
          >
            {t("nav.contact")}
          </Link>

          {username ? (
            <Link
              href="/admin"
              className="flex items-center gap-2 rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3 py-1.5 text-[12px] font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-700 font-mono text-[10px] font-semibold text-[#fbf9f5]">
                {username[0].toUpperCase()}
              </span>
              {username}
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3 py-1.5 text-[12px] font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-700" />
              {t("nav.login")}
            </Link>
          )}
        </div>

        {/* Mobile right controls */}
        <div className="flex items-center gap-2 md:hidden">
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] p-0.5 font-mono text-[10px]"
          >
            <button
              type="button"
              onClick={() => setLang("th")}
              className={`rounded-md px-2 py-1 ${
                lang === "th"
                  ? "bg-stone-900 font-medium text-[#f6f2ea]"
                  : "text-stone-500"
              }`}
            >
              TH
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2 py-1 ${
                lang === "en"
                  ? "bg-stone-900 font-medium text-[#f6f2ea]"
                  : "text-stone-500"
              }`}
            >
              EN
            </button>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 transition-colors hover:border-stone-400"
          >
            <m.div
              animate={menuOpen ? "open" : "closed"}
              className="flex flex-col items-center justify-center gap-[5px]"
            >
              <m.span
                variants={{
                  closed: { rotate: 0, y: 0 },
                  open: { rotate: 45, y: 6 },
                }}
                transition={{ duration: 0.2 }}
                className="block h-px w-4 origin-center bg-stone-700"
              />
              <m.span
                variants={{
                  closed: { opacity: 1 },
                  open: { opacity: 0 },
                }}
                transition={{ duration: 0.14 }}
                className="block h-px w-4 bg-stone-700"
              />
              <m.span
                variants={{
                  closed: { rotate: 0, y: 0 },
                  open: { rotate: -45, y: -6 },
                }}
                transition={{ duration: 0.2 }}
                className="block h-px w-4 origin-center bg-stone-700"
              />
            </m.div>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <m.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#e2dacb] bg-[#f6f2ea] md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              {navLinks.map((link, i) => {
                const isActive =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);

                return (
                  <m.div
                    key={link.href}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.18 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                        isActive
                          ? "bg-[#efe9dd] font-medium text-stone-900"
                          : "text-stone-500 hover:bg-[#efe9dd]/60 hover:text-stone-900"
                      }`}
                    >
                      {t(link.key)}
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-700" />
                      )}
                    </Link>
                  </m.div>
                );
              })}

              <div className="mt-3 flex flex-col gap-2 border-t border-[#e2dacb] pt-3">
                <Link
                  href="/about#connect"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center rounded-lg bg-stone-900 px-3.5 py-2.5 text-sm font-medium text-[#f6f2ea]"
                >
                  {t("nav.contact")} →
                </Link>
                {username ? (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2.5 text-sm font-medium text-stone-700"
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-700 font-mono text-[10px] font-semibold text-[#fbf9f5]">
                        {username[0].toUpperCase()}
                      </span>
                      {username}
                    </span>
                    <span className="text-stone-400">→</span>
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2.5 text-sm font-medium text-stone-700"
                  >
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-700" />
                      {t("nav.login")}
                    </span>
                    <span className="text-stone-400">→</span>
                  </Link>
                )}
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </m.header>
  );
}
