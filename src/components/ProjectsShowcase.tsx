"use client";

import { useMemo, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import ProjectCard from "@/components/ProjectCard";
import { useLang } from "@/components/LanguageProvider";
import { statusConfig, type Project, type ProjectStatus } from "@/lib/projects";

const STATUS_ORDER: ProjectStatus[] = ["in-progress", "planning", "completed"];

export default function ProjectsShowcase({ projects }: { projects: Project[] }) {
  const [query, setQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"all" | ProjectStatus>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const { t } = useLang();

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const tag of p.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (selectedStatus !== "all" && p.status !== selectedStatus) return false;
      if (selectedTag && !p.tags.includes(selectedTag)) return false;
      if (q) {
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchDesc = p.description.toLowerCase().includes(q);
        const matchTag = p.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchDesc && !matchTag) return false;
      }
      return true;
    });
  }, [projects, query, selectedStatus, selectedTag]);

  const isGroupedMode =
    selectedStatus === "all" && !selectedTag && query.trim() === "";

  const grouped: Record<ProjectStatus, Project[]> = useMemo(
    () => ({
      "in-progress": filtered.filter((p) => p.status === "in-progress"),
      planning: filtered.filter((p) => p.status === "planning"),
      completed: filtered.filter((p) => p.status === "completed"),
    }),
    [filtered]
  );

  return (
    <div>
      {/* Filter & Search Toolbar */}
      <div className="mb-12 flex flex-col gap-4 rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search input */}
          <div className="relative flex-1 sm:max-w-sm">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("projects.searchPlaceholder")}
              className="w-full rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-stone-500 focus:bg-white"
            />
          </div>

          {/* Status tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedStatus("all")}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                selectedStatus === "all"
                  ? "border-stone-900 bg-stone-900 text-[#f6f2ea]"
                  : "border-[#dfd6c5] bg-[#f6f2ea] text-stone-600 hover:border-stone-400 hover:text-stone-900"
              }`}
            >
              {t("status.all")} ({projects.length})
            </button>
            {STATUS_ORDER.map((status) => {
              const cfg = statusConfig[status];
              const count = projects.filter((p) => p.status === status).length;
              if (count === 0) return null;
              const active = selectedStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                    active
                      ? "border-stone-900 bg-stone-900 text-[#f6f2ea]"
                      : "border-[#dfd6c5] bg-[#f6f2ea] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                  {t(`status.${status}`)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Tag chips */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#ece5d7] pt-3">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-widest text-stone-400">
              stack:
            </span>
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] transition-all ${
                    active
                      ? "border-amber-800 bg-amber-800 text-[#fbf9f5]"
                      : "border-[#e5decb] bg-[#f6f2ea] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
            {(selectedTag || selectedStatus !== "all" || query) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedStatus("all");
                  setSelectedTag(null);
                }}
                className="ml-auto font-mono text-[11px] text-amber-800 hover:underline"
              >
                {t("projects.clearFilters")}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] py-20 text-center">
          <p className="text-sm text-stone-500">
            {projects.length === 0 ? t("projects.empty") : t("projects.noMatch")}
          </p>
        </div>
      ) : isGroupedMode ? (
        <div className="flex flex-col gap-16">
          {STATUS_ORDER.map((status) => {
            const group = grouped[status];
            if (!group.length) return null;
            const cfg = statusConfig[status];
            return (
              <section key={status}>
                <div className="mb-7 flex items-center gap-4">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${cfg.color}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                    {t(`status.${status}`)}
                  </span>
                  <div className="h-px flex-1 bg-[#e2dacb]" />
                  <span className="font-mono text-xs text-stone-400">
                    {group.length}
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.map((project, idx) => (
                    <m.div
                      key={project.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: idx * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <ProjectCard project={project} />
                    </m.div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((project) => (
              <m.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.24 }}
              >
                <ProjectCard project={project} />
              </m.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
