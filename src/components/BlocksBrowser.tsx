"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import SpotlightCard from "@/components/SpotlightCard";
import { useLang } from "@/components/LanguageProvider";

interface BlockItem {
  id: string;
  tag: string;
  date: string;
  title: string;
  body: string;
}

export default function BlocksBrowser({ blocks }: { blocks: BlockItem[] }) {
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const { t } = useLang();

  const tags = useMemo(() => {
    const unique = Array.from(new Set(blocks.map((b) => b.tag)));
    return ["All", ...unique];
  }, [blocks]);

  const filtered = useMemo(() => {
    if (selectedTag === "All") return blocks;
    return blocks.filter((b) => b.tag === selectedTag);
  }, [blocks, selectedTag]);

  if (blocks.length === 0) {
    return (
      <div className="rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] py-24 text-center">
        <p className="text-sm text-stone-400">{t("blocks.empty")}</p>
      </div>
    );
  }

  return (
    <div>
      {tags.length > 2 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {tags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                  active
                    ? "border-stone-900 bg-stone-900 text-[#f6f2ea]"
                    : "border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                {tag === "All" ? t("blocks.all") : tag}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((block, i) => (
            <m.div
              key={block.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{
                duration: 0.36,
                delay: Math.min(i * 0.05, 0.25),
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <SpotlightCard className="h-full p-6">
                <div className="flex h-full flex-col">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-amber-900">
                      {block.tag}
                    </span>
                    <span className="font-mono text-[11px] text-stone-400">
                      {block.date}
                    </span>
                  </div>
                  <h2 className="mb-2.5 text-base font-semibold leading-snug text-stone-900">
                    {block.title}
                  </h2>
                  <p className="flex-1 whitespace-pre-line text-sm leading-relaxed text-stone-500">
                    {block.body}
                  </p>
                </div>
              </SpotlightCard>
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
