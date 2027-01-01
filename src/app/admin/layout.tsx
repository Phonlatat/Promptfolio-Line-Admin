import Link from "next/link";
import AdminNavbar from "@/components/AdminNavbar";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col text-stone-900">
      <AdminNavbar />
      <div className="flex-1">{children}</div>
      <footer className="mt-16 border-t border-[#e2dacb] bg-[#f2ece1]/75">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-stone-900 font-mono text-[9px] font-semibold text-[#f6f2ea]">
              P_
            </span>
            <span className="font-mono text-[11px] text-stone-500">
              Promptfolio Admin Console · Instant ISR Sync
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] text-stone-500">
            <Link href="/" className="transition-colors hover:text-stone-900">
              Home ↗
            </Link>
            <Link href="/projects" className="transition-colors hover:text-stone-900">
              Projects ↗
            </Link>
            <Link href="/blocks" className="transition-colors hover:text-stone-900">
              Blocks ↗
            </Link>
            <Link href="/about" className="transition-colors hover:text-stone-900">
              About ↗
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
