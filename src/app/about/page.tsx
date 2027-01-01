import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FadeUp from "@/components/FadeUp";
import SpotlightCard from "@/components/SpotlightCard";
import { StaggerGrid, StaggerItem } from "@/components/StaggerGrid";
import PhotoGallery from "@/components/PhotoGallery";
import { T } from "@/components/T";
import { getCachedAboutBundle } from "@/lib/queries";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About Me",
  description:
    "Background, engineering experience, technical stack, photo journal, and contact channels.",
};

export default async function AboutPage() {
  const { profile, skills, experience, photos } = await getCachedAboutBundle();

  return (
    <div className="overflow-x-hidden">
      {/* ── 01 · HERO ─────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 pb-10 pt-16">
        <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-[1fr_340px] md:gap-16">
          {/* Left: text */}
          <div className="flex flex-col justify-between md:pb-8 md:pt-4">
            <div>
              <FadeUp>
                <p className="mb-6 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                  {"// about_me"}
                </p>
              </FadeUp>
              <FadeUp delay={0.07}>
                <h1 className="mb-4 text-5xl font-bold leading-[1.0] tracking-tight text-stone-900 md:text-7xl">
                  {profile.name}
                </h1>
              </FadeUp>
              <FadeUp delay={0.13}>
                <p className="mb-7 font-mono text-lg text-stone-500 tracking-wide">
                  {profile.title}
                </p>
              </FadeUp>
              <FadeUp delay={0.18}>
                <p className="max-w-xl text-base leading-[1.9] text-stone-600">
                  {profile.description}
                </p>
              </FadeUp>
            </div>

            <FadeUp delay={0.25}>
              <div className="mt-10 grid grid-cols-1 gap-3 border-t border-[#e2dacb] pt-8 sm:grid-cols-3">
                <div className="rounded-xl border border-[#e2dacb] bg-[#fbf9f5] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    University
                  </p>
                  <p className="mt-1 text-sm font-medium text-stone-800">
                    {profile.university}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e2dacb] bg-[#fbf9f5] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    Degree
                  </p>
                  <p className="mt-1 text-sm font-medium text-stone-800">
                    {profile.degree}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e2dacb] bg-[#fbf9f5] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    Based in
                  </p>
                  <p className="mt-1 text-sm font-medium text-stone-800">
                    {profile.location}
                  </p>
                </div>
              </div>
            </FadeUp>
          </div>

          {/* Right: main photo */}
          <FadeUp delay={0.1} className="w-full">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#dfd6c5] bg-[#efe9dd] shadow-[0_20px_50px_-20px_rgba(28,25,23,0.18)]">
              <Image
                src={profile.mainPhoto}
                alt={profile.name}
                fill
                priority
                className="object-cover object-center"
                sizes="(max-width: 768px) 100vw, 340px"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stone-900/40 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <span className="inline-block rounded-lg bg-[#fbf9f5]/90 px-3 py-1.5 font-mono text-xs text-stone-700 backdrop-blur-sm">
                  {profile.photoCaption}
                </span>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── 02 · EXPERIENCE TIMELINE ──────────────────────── */}
      {experience.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-20">
          <FadeUp>
            <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
              {"// experience"}
            </p>
            <h2 className="mb-12 text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
              <T k="about.expHeading" />
            </h2>
          </FadeUp>

          <div className="relative flex flex-col gap-5 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-[#d6cbb8] md:before:left-[118px]">
            {experience.map((exp, i) => (
              <FadeUp key={exp.id} delay={i * 0.08}>
                <div className="relative grid grid-cols-1 gap-3 pl-10 md:grid-cols-[100px_1fr] md:gap-10 md:pl-0">
                  <div className="absolute left-[11px] top-6 h-2.5 w-2.5 rounded-full border-2 border-amber-800 bg-[#f6f2ea] md:left-[114px]" />

                  <p className="pt-5 font-mono text-sm font-medium text-amber-900">
                    {exp.year}
                  </p>

                  <SpotlightCard className="p-6">
                    <p className="mb-1 text-base font-semibold text-stone-900">
                      {exp.role}
                    </p>
                    <p className="mb-3 font-mono text-xs text-stone-500">
                      {exp.company}
                    </p>
                    <p className="text-sm leading-relaxed text-stone-600">
                      {exp.desc}
                    </p>
                  </SpotlightCard>
                </div>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── 03 · SKILLS ───────────────────────────────────── */}
      {skills.length > 0 && (
        <section className="border-y border-[#e2dacb] bg-[#efe9dd]/75 px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <FadeUp>
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                {"// tech_stack"}
              </p>
              <h2 className="mb-10 text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
                <T k="about.skillsHeading" />
              </h2>
            </FadeUp>

            <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((group) => (
                <StaggerItem key={group.id}>
                  <SpotlightCard className="h-full p-7">
                    <p className="mb-5 font-mono text-xs font-semibold uppercase tracking-widest text-amber-900">
                      {group.category}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <span
                          key={item}
                          className="rounded-lg border border-[#e5decb] bg-[#f6f2ea] px-3 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-[#cbbba3]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      {/* ── 04 · GALLERY ──────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <FadeUp>
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                {"// gallery"}
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
                <T k="about.galleryHeading" />
              </h2>
            </div>
            <span className="hidden font-mono text-xs text-stone-400 sm:inline">
              <T k="about.galleryHint" />
            </span>
          </div>
        </FadeUp>
        <PhotoGallery photos={photos} />
      </section>

      {/* ── 05 · CONNECT ──────────────────────────────────── */}
      <section
        className="border-t border-[#e2dacb] bg-stone-900 px-6 py-24 text-center"
        id="connect"
      >
        <FadeUp className="mx-auto max-w-3xl">
          <p className="mb-4 font-mono text-xs uppercase tracking-widest text-stone-500">
            {"// let's_connect"}
          </p>
          <h2 className="mb-5 text-3xl font-bold tracking-tight text-[#f6f2ea] md:text-4xl">
            <T k="about.connectHeading" />
          </h2>
          <p className="mb-10 text-stone-400">
            <T k="about.connectDesc" />
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href="mailto:phonlatues@gmail.com"
              className="group inline-flex items-center gap-2 rounded-xl bg-[#f6f2ea] px-5 py-2.5 text-sm font-medium text-stone-900 transition-colors hover:bg-white"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              Email
            </a>
            <a
              href="https://line.me/ti/p/~h2ozn"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:border-stone-500 hover:text-white"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              LINE: h2ozn
            </a>
            <a
              href="https://github.com/Phonlatat"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:border-stone-500 hover:text-white"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .322.216.694.825.576C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/phonlatat-kathintip-648b823b2/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:border-stone-500 hover:text-white"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
              LinkedIn
            </a>
            <Link
              href="/resume"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-900/20 px-5 py-2.5 text-sm font-medium text-amber-200 transition-colors hover:border-amber-400 hover:text-white"
            >
              Resume / PDF ↗
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:border-stone-500 hover:text-white"
            >
              <T k="about.viewProjects" />
            </Link>
          </div>
        </FadeUp>
      </section>
    </div>
  );
}
