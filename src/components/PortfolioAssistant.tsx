"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { useLang } from "@/components/LanguageProvider";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  inquirySent?: boolean;
}

const QUICK_PROMPTS = {
  th: [
    "มีผลงานเด่นอะไรบ้าง?",
    "ถนัด Tech Stack อะไรบ้าง?",
    "อยากฝากบรีฟงาน / ติดต่อจ้างงาน",
  ],
  en: [
    "Show featured projects",
    "What is your tech stack?",
    "I'd like to discuss a project",
  ],
};

export default function PortfolioAssistant() {
  const pathname = usePathname();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const seqRef = useRef(0);

  const isHidden =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/PKSign");

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [open]);

  if (isHidden) return null;

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    setError(null);
    seqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${seqRef.current}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          messages: nextHistory.slice(-6).map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        inquirySent?: boolean;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setError(
          data.error ||
            (lang === "en"
              ? "Something went wrong. Please try again."
              : "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง")
        );
        return;
      }

      seqRef.current += 1;
      const assistantId = `a-${seqRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: data.reply!,
          inquirySent: Boolean(data.inquirySent),
        },
      ]);
    } catch {
      setError(
        lang === "en"
          ? "Network error. Please try again."
          : "เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="print:hidden">
      {/* Chat Drawer */}
      <AnimatePresence>
        {open && (
          <m.section
            aria-label="Promptfolio AI Assistant"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="fixed bottom-20 right-4 z-50 flex h-[500px] max-h-[75vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#dcd2c0] bg-[#fbf9f5] shadow-[0_24px_60px_-20px_rgba(28,25,23,0.28)] sm:right-6 sm:w-[390px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#e2dacb] bg-[#f2ece1] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-[#f6f2ea]">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-tight text-stone-900">
                    {lang === "en" ? "Let's Talk" : "สอบถาม · ฝากงาน"}
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-stone-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    {lang === "en"
                      ? "Instant Answers · Direct to LINE"
                      : "ตอบคำถามทันที · ส่งบรีฟเข้า LINE"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                    title={lang === "en" ? "Clear chat" : "ล้างแชต"}
                    className="rounded-lg px-2 py-1 font-mono text-[10px] text-stone-500 transition-colors hover:bg-[#e5decb] hover:text-stone-900"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-[#e5decb] hover:text-stone-900"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
            >
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#e5decb] bg-[#f6f2ea] p-4 text-xs leading-relaxed text-stone-700">
                    {lang === "en"
                      ? "Hi! I'm Phonlatat's AI assistant. Ask me about projects, tech stack, experience — or leave a project brief and I'll send it straight to his LINE."
                      : "สวัสดีครับ! ผมคือผู้ช่วย AI ของ Phonlatat ถามเรื่องผลงาน ประสบการณ์ หรือฝากบรีฟงานไว้ได้เลย ระบบจะแจ้งเตือนเข้า LINE ของเจ้าของเว็บทันทีครับ"}
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                      {lang === "en" ? "// quick_prompts" : "// ลองถามดู"}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {QUICK_PROMPTS[lang].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2 text-left text-xs text-stone-700 transition-colors hover:border-amber-800/40 hover:bg-[#f6f2ea] hover:text-stone-900"
                        >
                          {q} →
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[86%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        msg.role === "user"
                          ? "rounded-br-md bg-stone-900 text-[#f6f2ea]"
                          : "rounded-bl-md border border-[#e5decb] bg-[#f6f2ea] text-stone-800"
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.inquirySent && (
                      <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-800/20 bg-emerald-900/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                        {lang === "en"
                          ? "Sent directly to LINE"
                          : "ส่งบรีฟเข้า LINE เรียบร้อย"}
                      </span>
                    )}
                  </div>
                ))
              )}

              {loading && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#e5decb] bg-[#f6f2ea] px-3.5 py-2.5 font-mono text-[11px] text-stone-500">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-700" />
                    {lang === "en" ? "Thinking..." : "กำลังคิดคำตอบ..."}
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#e2dacb] bg-[#f6f2ea] p-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={800}
                placeholder={
                  lang === "en"
                    ? "Ask about projects or send a brief..."
                    : "ถามเกี่ยวกับผลงาน หรือฝากบรีฟงาน..."
                }
                className="flex-1 rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-2 text-xs text-stone-900 placeholder-stone-400 outline-none transition-all focus:border-stone-500 focus:ring-2 focus:ring-amber-900/10"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-[#f6f2ea] transition-colors hover:bg-stone-800 disabled:opacity-40"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </form>
          </m.section>
        )}
      </AnimatePresence>

      {/* Floating Toggle Pill */}
      <m.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        aria-label={open ? "Close chat" : "Open chat"}
        className="fixed bottom-5 right-4 z-50 flex items-center gap-2.5 rounded-full border border-stone-800 bg-stone-900 px-4 py-2.5 text-xs font-medium text-[#f6f2ea] shadow-[0_12px_32px_-8px_rgba(28,25,23,0.35)] transition-colors hover:bg-stone-800 sm:right-6"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span className="text-[12px] font-medium tracking-tight">
          {open
            ? lang === "en"
              ? "Close"
              : "ปิดหน้าต่าง"
            : lang === "en"
              ? "Let's Talk"
              : "สอบถาม · ฝากงาน"}
        </span>
      </m.button>
    </div>
  );
}
