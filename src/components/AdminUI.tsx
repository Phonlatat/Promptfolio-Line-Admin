"use client";

import { useEffect, type ReactNode } from "react";
import { m, AnimatePresence } from "framer-motion";
import { secondaryBtnCls } from "@/lib/admin-styles";

/* ── Page Header (matches public // eyebrow + editorial border) ─────── */

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8 border-b border-[#e2dacb] pb-7"
    >
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
        {`// ${eyebrow}`}
      </p>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-500">
            {description}
          </p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
      </div>
    </m.div>
  );
}

/* ── Stat Tile ──────────────────────────────────────────────────────── */

export function AdminStatCard({
  label,
  value,
  sub,
  dotColor,
  delay = 0,
}: {
  label: string;
  value: number | string;
  sub?: string;
  dotColor?: string;
  delay?: number;
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
          {label}
        </p>
        {dotColor && <span className={`h-2 w-2 rounded-full ${dotColor}`} />}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
        {value}
      </p>
      {sub && <p className="mt-1 font-mono text-[11px] text-stone-400">{sub}</p>}
    </m.div>
  );
}

/* ── Toast ──────────────────────────────────────────────────────────── */

export type AdminToastState = {
  message: string;
  variant: "success" | "added" | "error";
};

export function AdminToast({ toast }: { toast: AdminToastState | null }) {
  return (
    <AnimatePresence>
      {toast && (
        <m.div
          key={toast.message}
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className="fixed right-6 top-20 z-50 flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-900 px-4 py-3 shadow-[0_16px_40px_-12px_rgba(28,25,23,0.35)]"
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              toast.variant === "error"
                ? "bg-red-500/20 text-red-400"
                : toast.variant === "added"
                  ? "bg-amber-500/20 text-amber-400"
                  : "bg-emerald-500/20 text-emerald-400"
            }`}
          >
            {toast.variant === "error" ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : toast.variant === "added" ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </span>
          <p className="text-sm font-medium text-[#f6f2ea]">{toast.message}</p>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/* ── Modal Shell (Escape to close + Warm Paper Surface) ─────────────── */

export function AdminModal({
  open,
  onClose,
  title,
  eyebrow,
  maxWidth = "max-w-lg",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 px-4 py-6 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] shadow-[0_24px_60px_-20px_rgba(28,25,23,0.28)]`}
          >
            <div className="flex items-center justify-between border-b border-[#ece5d7] px-6 py-4">
              <div>
                {eyebrow && (
                  <p className="font-mono text-[10px] uppercase tracking-widest text-amber-800/80">
                    {`// ${eyebrow}`}
                  </p>
                )}
                <h2 className="text-base font-semibold tracking-tight text-stone-900">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-stone-400 transition-colors hover:border-[#dfd6c5] hover:bg-[#efe9dd] hover:text-stone-800"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-5">{children}</div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/* ── Confirm Delete Modal ───────────────────────────────────────────── */

export function AdminConfirmDeleteModal({
  open,
  itemName,
  isPending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  itemName: string;
  isPending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 px-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCancel();
          }}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] shadow-[0_24px_60px_-20px_rgba(28,25,23,0.28)]"
          >
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-200/80 bg-red-50/80 text-red-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                ยืนยันการลบรายการ?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-500">
                &ldquo;<span className="font-medium text-stone-700">{itemName}</span>&rdquo;
                <br />
                จะถูกลบออกถาวรและไม่สามารถกู้คืนได้
              </p>
              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onCancel}
                  className={`${secondaryBtnCls} flex-1`}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={isPending}
                  className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  {isPending ? "กำลังลบ..." : "ลบเลย"}
                </button>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
