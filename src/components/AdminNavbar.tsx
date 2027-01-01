"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { m, AnimatePresence } from "framer-motion";

const adminLinks = [
  { href: "/admin", label: "Overview", slug: "", exact: true },
  { href: "/admin/projects", label: "Projects", slug: "projects" },
  { href: "/admin/about", label: "About Me", slug: "about" },
  { href: "/admin/blocks", label: "Blocks", slug: "blocks" },
];

export default function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const activeLink = adminLinks
    .filter((l) => (l.exact ? pathname === l.href : pathname.startsWith(l.href)))
    .at(-1);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <m.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 border-b border-[#e2dacb]/80 bg-[#f6f2ea]/88 backdrop-blur-md"
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Brand + Admin pill + breadcrumb (mirrors public Navbar) */}
        <Link href="/admin" className="group flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 font-mono text-xs font-semibold text-[#f6f2ea] transition-transform duration-200 group-hover:scale-105">
            P_
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[14px] font-semibold tracking-tight text-stone-900">
              Promptfolio
            </span>
            <span className="rounded-md border border-amber-800/20 bg-amber-900/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-900">
              Admin
            </span>
            <AnimatePresence mode="wait">
              {activeLink && activeLink.slug && (
                <m.span
                  key={activeLink.slug}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 5 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="hidden font-mono text-[11px] text-stone-400 select-none sm:inline"
                >
                  /{activeLink.slug}
                </m.span>
              )}
            </AnimatePresence>
          </span>
        </Link>

        {/* Center floating pill nav (identical feel to public Navbar) */}
        <div className="hidden items-center gap-1 rounded-full border border-[#e2dacb] bg-[#fbf9f5] p-1 md:flex">
          {adminLinks.map((link) => {
            const isActive = link.exact
              ? pathname === link.href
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
                    layoutId="admin-nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-[#efe9dd]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right: view site + logout */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3 py-1.5 text-[12px] font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            ดูเว็บไซต์
            <span className="font-mono text-[11px] text-stone-400">↗</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-[12px] font-medium text-stone-500 transition-colors hover:border-[#dfd6c5] hover:bg-[#efe9dd]/70 hover:text-stone-900 disabled:opacity-50"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            {loggingOut ? "กำลังออก..." : "ออกจากระบบ"}
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 transition-colors hover:border-stone-400 md:hidden"
        >
          <m.div
            animate={menuOpen ? "open" : "closed"}
            className="flex flex-col items-center justify-center gap-[5px]"
          >
            <m.span
              variants={{ closed: { rotate: 0, y: 0 }, open: { rotate: 45, y: 6 } }}
              transition={{ duration: 0.2 }}
              className="block h-px w-4 origin-center bg-stone-700"
            />
            <m.span
              variants={{ closed: { opacity: 1 }, open: { opacity: 0 } }}
              transition={{ duration: 0.14 }}
              className="block h-px w-4 bg-stone-700"
            />
            <m.span
              variants={{ closed: { rotate: 0, y: 0 }, open: { rotate: -45, y: -6 } }}
              transition={{ duration: 0.2 }}
              className="block h-px w-4 origin-center bg-stone-700"
            />
          </m.div>
        </button>
      </nav>

      {/* Mobile drawer */}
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
              {adminLinks.map((link, i) => {
                const isActive = link.exact
                  ? pathname === link.href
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
                      {link.label}
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-700" />
                      )}
                    </Link>
                  </m.div>
                );
              })}

              <div className="mt-3 flex flex-col gap-2 border-t border-[#e2dacb] pt-3">
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2.5 text-sm font-medium text-stone-700"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    ดูเว็บไซต์หน้าหลัก
                  </span>
                  <span className="font-mono text-stone-400">↗</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-stone-500 transition-colors hover:bg-[#efe9dd]/70 hover:text-stone-900"
                >
                  <span>{loggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}</span>
                  <span className="text-stone-400">→</span>
                </button>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </m.header>
  );
}
