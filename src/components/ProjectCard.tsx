"use client";

import Link from "next/link";
import SpotlightCard from "@/components/SpotlightCard";
import { useLang } from "@/components/LanguageProvider";
import { statusConfig, type Project, type ProjectStatus } from "@/lib/projects";

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const { lang, t } = useLang();
  const statusKey = (
    project.status in statusConfig ? project.status : "planning"
  ) as ProjectStatus;
  const status = statusConfig[statusKey];
  const statusLabel = t(`status.${statusKey}`);

  return (
    <Link href={`/projects/${project.id}`} className="group block h-full">
      <SpotlightCard className="h-full transition-transform duration-300 group-hover:-translate-y-1">
        <div className="flex h-full flex-col p-6">
          {/* Status & date */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${status.color}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {statusLabel}
            </span>
            <span className="font-mono text-[11px] text-stone-400">
              {new Date(project.startDate).toLocaleDateString(
                lang === "th" ? "th-TH" : "en-US",
                { year: "numeric", month: "short" }
              )}
            </span>
          </div>

          {/* Title */}
          <h3 className="mb-2 text-lg font-semibold leading-snug tracking-tight text-stone-900 transition-colors duration-200 group-hover:text-amber-800">
            {project.title}
          </h3>

          {/* Description */}
          <p className="mb-5 flex-1 text-sm leading-relaxed text-stone-500">
            {project.description}
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-0.5 font-mono text-[11px] text-stone-600 transition-colors group-hover:border-[#d3c5ad]"
              >
                {tag}
              </span>
            ))}
            {project.tags.length > 5 && (
              <span className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2 py-0.5 font-mono text-[11px] text-stone-400">
                +{project.tags.length - 5}
              </span>
            )}
          </div>

          {/* Footer link bar */}
          <div className="mt-5 flex items-center justify-between border-t border-[#ece5d7] pt-4">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-stone-400">
              {project.liveUrl && <span className="text-emerald-700">● Live</span>}
              {project.githubUrl && <span>GitHub</span>}
              {!project.liveUrl && !project.githubUrl && <span>Case Study</span>}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 transition-all duration-200 group-hover:translate-x-1 group-hover:text-stone-900">
              {t("project.viewDetail")} <span>→</span>
            </span>
          </div>
        </div>
      </SpotlightCard>
    </Link>
  );
}
