"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/blocks", label: "Blocks" },
  { href: "/about", label: "About Me" },
];

export default function Navbar({ username }: { username?: string | null }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (pathname.startsWith("/admin")) return null;

  const activeLink = navLinks
    .filter((l) =>
      l.href === "/" ? pathname === "/" : pathname.startsWith(l.href)
    )
    .at(-1);

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 border-b border-[#e2dacb]/80 bg-[#f6f2ea]/88 backdrop-blur-md"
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
                <motion.span
                  key={activeLink.label}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 5 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="font-mono text-[11px] text-stone-400 select-none"
                >
                  /{activeLink.label.toLowerCase().replace(" ", "-")}
                </motion.span>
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
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-[#efe9dd]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right: Contact + Auth */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/about#connect"
            className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-[12px] font-medium text-[#f6f2ea] transition-all duration-200 hover:bg-stone-800"
          >
            ติดต่องาน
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
              Login
            </Link>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 transition-colors hover:border-stone-400 md:hidden"
        >
          <motion.div
            animate={menuOpen ? "open" : "closed"}
            className="flex flex-col items-center justify-center gap-[5px]"
          >
            <motion.span
              variants={{
                closed: { rotate: 0, y: 0 },
                open: { rotate: 45, y: 6 },
              }}
              transition={{ duration: 0.2 }}
              className="block h-px w-4 origin-center bg-stone-700"
            />
            <motion.span
              variants={{
                closed: { opacity: 1 },
                open: { opacity: 0 },
              }}
              transition={{ duration: 0.14 }}
              className="block h-px w-4 bg-stone-700"
            />
            <motion.span
              variants={{
                closed: { rotate: 0, y: 0 },
                open: { rotate: -45, y: -6 },
              }}
              transition={{ duration: 0.2 }}
              className="block h-px w-4 origin-center bg-stone-700"
            />
          </motion.div>
        </button>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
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
                  <motion.div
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
                  </motion.div>
                );
              })}

              <div className="mt-3 flex flex-col gap-2 border-t border-[#e2dacb] pt-3">
                <Link
                  href="/about#connect"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center rounded-lg bg-stone-900 px-3.5 py-2.5 text-sm font-medium text-[#f6f2ea]"
                >
                  ติดต่องาน →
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
                      Login
                    </span>
                    <span className="text-stone-400">→</span>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
