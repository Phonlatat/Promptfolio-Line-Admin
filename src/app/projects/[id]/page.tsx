import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FadeUp from "@/components/FadeUp";
import SpotlightCard from "@/components/SpotlightCard";
import { LocalizedDate, T } from "@/components/T";
import { statusConfig, type ProjectStatus } from "@/lib/projects";
import { getCachedProjectById } from "@/lib/queries";

export const revalidate = 300;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getCachedProjectById(id);
  if (!project) {
    return { title: "Project Not Found" };
  }
  return {
    title: project.title,
    description: project.description,
    openGraph: {
      title: `${project.title} · Promptfolio`,
      description: project.description,
    },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const project = await getCachedProjectById(id);
  if (!project) notFound();

  const statusKey = (
    project.status in statusConfig ? project.status : "planning"
  ) as ProjectStatus;
  const status = statusConfig[statusKey];

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-20">
      {/* Breadcrumb */}
      <FadeUp>
        <nav className="mb-10 flex items-center gap-2 font-mono text-xs text-stone-400">
          <Link href="/" className="transition-colors hover:text-stone-900">
            <T k="nav.home" />
          </Link>
          <span>/</span>
          <Link href="/projects" className="transition-colors hover:text-stone-900">
            <T k="nav.projects" />
          </Link>
          <span>/</span>
          <span className="text-stone-700">{project.title}</span>
        </nav>
      </FadeUp>

      {/* Status */}
      <FadeUp delay={0.04}>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.color}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
          <T k={`status.${statusKey}`} />
        </span>
      </FadeUp>

      {/* Title */}
      <FadeUp delay={0.1}>
        <h1 className="mt-5 mb-5 text-3xl font-bold tracking-tight text-stone-900 md:text-5xl">
          {project.title}
        </h1>
      </FadeUp>

      {/* Description */}
      <FadeUp delay={0.15}>
        <p className="mb-10 text-base leading-relaxed text-stone-600 md:text-lg">
          {project.longDescription || project.description}
        </p>
      </FadeUp>

      {/* Meta grid */}
      <FadeUp delay={0.2}>
        <SpotlightCard className="mb-10 p-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-stone-400">
                <T k="detail.start" />
              </p>
              <p className="text-sm font-medium text-stone-900">
                <LocalizedDate date={project.startDate} month="long" />
              </p>
            </div>
            {project.endDate && (
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-stone-400">
                  <T k="detail.end" />
                </p>
                <p className="text-sm font-medium text-stone-900">
                  <LocalizedDate date={project.endDate} month="long" />
                </p>
              </div>
            )}
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-stone-400">
                <T k="detail.status" />
              </p>
              <p className="text-sm font-medium text-amber-900">
                <T k={`status.${statusKey}`} />
              </p>
            </div>
          </div>
        </SpotlightCard>
      </FadeUp>

      {/* Tech Stack */}
      <FadeUp delay={0.25}>
        <div className="mb-10">
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-stone-400">
            Tech Stack
          </p>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-[#e2dacb] bg-[#fbf9f5] px-3.5 py-1.5 font-mono text-xs text-stone-700"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </FadeUp>

      {/* Links */}
      {(project.githubUrl || project.liveUrl) && (
        <FadeUp delay={0.3}>
          <div className="mb-12 flex flex-wrap gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-[#f6f2ea] transition-colors hover:bg-stone-800"
              >
                Live Demo ↗
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#d6cbb8] bg-[#fbf9f5] px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-white"
              >
                GitHub Repository ↗
              </a>
            )}
          </div>
        </FadeUp>
      )}

      {/* AI Prompts — preserved section */}
      <FadeUp delay={0.35}>
        <div className="rounded-2xl border border-dashed border-[#d6cbb8] bg-[#efe9dd]/50 p-8 text-center">
          <p className="mb-1 font-mono text-xs uppercase tracking-widest text-stone-400">
            AI Prompts
          </p>
          <p className="mt-2 text-sm text-stone-500">
            <T k="detail.aiPromptsEmpty" />
          </p>
        </div>
      </FadeUp>

      {/* Back link */}
      <div className="mt-12 border-t border-[#e2dacb] pt-8">
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <T k="detail.back" />
        </Link>
      </div>
    </div>
  );
}
