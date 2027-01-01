import type { Metadata } from "next";
import Link from "next/link";
import ResumeToolbar from "./ResumeToolbar";
import { getCachedAboutBundle, getCachedProjects } from "@/lib/queries";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Resume",
  description:
    "Live auto-synced software engineering resume — profile, experience, technical skills, and featured projects.",
};

export default async function ResumePage() {
  const [{ profile, skills, experience }, projects] = await Promise.all([
    getCachedAboutBundle(),
    getCachedProjects(),
  ]);

  const featured = projects.filter((p) => p.featured);
  const selectedProjects =
    featured.length > 0 ? featured.slice(0, 5) : projects.slice(0, 5);

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "promptfolio.vercel.app";

  return (
    <div className="px-4 py-10 sm:px-6 md:py-14 print:p-0">
      <ResumeToolbar />

      {/* A4 Editorial Sheet */}
      <article className="mx-auto max-w-[840px] rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-8 shadow-[0_20px_50px_-24px_rgba(28,25,23,0.14)] sm:p-12 print:max-w-none print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none">
        {/* Header */}
        <header className="border-b border-[#e2dacb] pb-6 print:border-stone-300">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-amber-800/80 print:text-stone-500">
                Curriculum Vitae · Software Engineer
              </p>
              <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                {profile.name}
              </h1>
              <p className="mt-1 font-mono text-sm text-stone-600">
                {profile.title} · {profile.location}
              </p>
            </div>

            <div className="flex flex-col gap-1 font-mono text-[11px] text-stone-600 sm:items-end">
              <a
                href="https://github.com/Phonlatat"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-stone-900"
              >
                github.com/Phonlatat
              </a>
              <a
                href="https://line.me/ti/p/~h2ozn"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-stone-900"
              >
                LINE: h2ozn
              </a>
              <span className="text-stone-500">
                {siteUrl.replace(/^https?:\/\//, "")}
              </span>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-stone-600">
            {profile.description}
          </p>
        </header>

        {/* Technical Skills */}
        {skills.length > 0 && (
          <section className="border-b border-[#ece5d7] py-6 print:border-stone-200">
            <h2 className="mb-3.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-900 print:text-stone-800">
              Technical Skills
            </h2>
            <div className="space-y-2">
              {skills.map((group) => (
                <div
                  key={group.id}
                  className="grid gap-1 text-sm sm:grid-cols-[140px_1fr] sm:gap-4"
                >
                  <span className="font-mono text-xs font-semibold text-stone-800">
                    {group.category}
                  </span>
                  <span className="text-stone-600">
                    {group.items.join(" · ")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="border-b border-[#ece5d7] py-6 print:border-stone-200">
            <h2 className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-900 print:text-stone-800">
              Experience
            </h2>
            <div className="space-y-4">
              {experience.map((exp) => (
                <div
                  key={exp.id}
                  className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-4"
                >
                  <span className="font-mono text-xs font-medium text-stone-500">
                    {exp.year}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">
                      {exp.role}
                    </h3>
                    {exp.company && (
                      <p className="font-mono text-xs text-stone-500">
                        {exp.company}
                      </p>
                    )}
                    {exp.desc && (
                      <p className="mt-1 text-xs leading-relaxed text-stone-600">
                        {exp.desc}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Selected Projects */}
        {selectedProjects.length > 0 && (
          <section className="border-b border-[#ece5d7] py-6 print:border-stone-200">
            <h2 className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-900 print:text-stone-800">
              Selected Projects
            </h2>
            <div className="space-y-4">
              {selectedProjects.map((project) => (
                <div key={project.id} className="break-inside-avoid">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-sm font-semibold text-stone-900 transition-colors hover:text-amber-800"
                      >
                        {project.title}
                      </Link>
                      <span className="font-mono text-[10px] uppercase text-stone-400">
                        ({project.status})
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-stone-400">
                      {project.startDate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {project.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-stone-500">
                    {project.tags.length > 0 && (
                      <span>{project.tags.join(" · ")}</span>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-800 underline decoration-amber-800/30 underline-offset-2 print:text-stone-700"
                      >
                        {project.liveUrl.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-stone-500 underline decoration-stone-400/40 underline-offset-2"
                      >
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        <section className="pt-6">
          <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-900 print:text-stone-800">
            Education
          </h2>
          <div className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-4">
            <span className="font-mono text-xs text-stone-500">Degree</span>
            <div>
              <p className="text-sm font-semibold text-stone-900">
                {profile.degree}
              </p>
              <p className="text-xs text-stone-600">
                {profile.university} · {profile.location}
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
