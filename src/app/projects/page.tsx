import type { Metadata } from "next";
import FadeUp from "@/components/FadeUp";
import ProjectsShowcase from "@/components/ProjectsShowcase";
import { T } from "@/components/T";
import { getCachedProjects } from "@/lib/queries";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Explore full-stack web applications, AI automation systems, and engineering projects.",
};

export default async function ProjectsPage() {
  const projects = await getCachedProjects();

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
      {/* Header */}
      <FadeUp>
        <div className="mb-12 border-b border-[#e2dacb] pb-10">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
            {"// archive"}
          </p>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 md:text-5xl">
                <T k="projects.title" />
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-500">
                <T k="projects.sub" />
              </p>
            </div>
            <span className="font-mono text-xs text-stone-400">
              {projects.length} projects
            </span>
          </div>
        </div>
      </FadeUp>

      <ProjectsShowcase projects={projects} />
    </div>
  );
}
