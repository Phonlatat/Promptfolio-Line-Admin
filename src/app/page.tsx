import Link from "next/link";
import AsciiHologram3D from "@/components/AsciiHologram3D";
import KineticRole from "@/components/KineticRole";
import SpotlightCard from "@/components/SpotlightCard";
import ProjectCard from "@/components/ProjectCard";
import FadeUp from "@/components/FadeUp";
import CountUp from "@/components/CountUp";
import { StaggerGrid, StaggerItem } from "@/components/StaggerGrid";
import DynamicPhotoSlideshow from "@/components/DynamicPhotoSlideshow";
import { T } from "@/components/T";
import type { TranslationKey } from "@/lib/i18n";
import {
  getCachedAboutBundle,
  getCachedProjects,
  getCachedSlideshowPhotos,
} from "@/lib/queries";

export const revalidate = 300;

const CAPABILITIES: {
  code: string;
  titleKey: TranslationKey;
  subKey: TranslationKey;
  descKey: TranslationKey;
  tags: string[];
}[] = [
  {
    code: "01",
    titleKey: "home.cap1Title",
    subKey: "home.cap1Sub",
    descKey: "home.cap1Desc",
    tags: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
  },
  {
    code: "02",
    titleKey: "home.cap2Title",
    subKey: "home.cap2Sub",
    descKey: "home.cap2Desc",
    tags: ["Claude / LLM API", "LINE API", "Prompt Engineering", "Automation"],
  },
  {
    code: "03",
    titleKey: "home.cap3Title",
    subKey: "home.cap3Sub",
    descKey: "home.cap3Desc",
    tags: ["PostgreSQL", "Prisma", "Supabase", "REST API"],
  },
  {
    code: "04",
    titleKey: "home.cap4Title",
    subKey: "home.cap4Sub",
    descKey: "home.cap4Desc",
    tags: ["Framer Motion", "HTML5 Canvas", "Responsive UI", "Performance"],
  },
];

const WORKFLOW_STEPS: {
  step: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
}[] = [
  { step: "01", titleKey: "home.wf1Title", descKey: "home.wf1Desc" },
  { step: "02", titleKey: "home.wf2Title", descKey: "home.wf2Desc" },
  { step: "03", titleKey: "home.wf3Title", descKey: "home.wf3Desc" },
  { step: "04", titleKey: "home.wf4Title", descKey: "home.wf4Desc" },
];

const FALLBACK_STACK = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "Node.js",
  "Python",
  "PostgreSQL",
  "Prisma",
  "Supabase",
  "LINE API",
  "Claude API",
  "Docker",
];

export default async function HomePage() {
  const [projects, slideshowPhotos, aboutData] = await Promise.all([
    getCachedProjects(),
    getCachedSlideshowPhotos(),
    getCachedAboutBundle(),
  ]);

  const featured = projects.filter((p) => p.featured);
  const showcaseProjects = featured.length > 0 ? featured : projects.slice(0, 3);

  const stats = {
    total: projects.length,
    inProgress: projects.filter((p) => p.status === "in-progress").length,
    planning: projects.filter((p) => p.status === "planning").length,
    completed: projects.filter((p) => p.status === "completed").length,
  };

  const skillItems = aboutData.skills.flatMap((g) => g.items);
  const marqueeItems = skillItems.length > 0 ? skillItems : FALLBACK_STACK;

  return (
    <div className="flex flex-col">
      {/* ─── 01 · HERO WITH INTERACTIVE 3D ASCII SCULPTURE ─── */}
      <section className="px-6 pb-20 pt-12 md:pb-28 md:pt-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            {/* Left: Minimal Software Engineer Intro */}
            <div>
              <FadeUp>
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  <span className="font-mono text-[11px] tracking-wide text-stone-600">
                    <T k="home.badge" />
                  </span>
                </div>
              </FadeUp>

              <FadeUp delay={0.07}>
                <h1 className="mb-5 text-4xl font-bold leading-[1.1] tracking-tight text-stone-900 sm:text-5xl lg:text-[56px]">
                  <T k="home.headline1" />
                  <br />
                  <span className="warm-accent-text">
                    <T k="home.headline2" />
                  </span>
                </h1>
              </FadeUp>

              <FadeUp delay={0.14}>
                <p className="mb-5 font-mono text-sm text-stone-500 sm:text-[15px]">
                  <span className="text-stone-400">$ whoami → </span>
                  <span className="text-stone-800">{aboutData.profile.name}</span>
                  {" · "}
                  <KineticRole
                    roles={[
                      "Full-Stack Web Systems",
                      "AI & LINE OA Automation",
                      "High-Performance Next.js",
                      "Interactive UI & Canvas",
                    ]}
                  />
                </p>
              </FadeUp>

              <FadeUp delay={0.2}>
                <p className="mb-9 max-w-lg text-base leading-relaxed text-stone-600">
                  <T k="home.intro" />
                </p>
              </FadeUp>

              <FadeUp delay={0.26}>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/projects"
                    className="group inline-flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-3 text-sm font-medium text-[#f6f2ea] shadow-sm transition-all duration-200 hover:bg-stone-800 hover:shadow-md"
                  >
                    <T k="home.ctaProjects" />
                    <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                      →
                    </span>
                  </Link>
                  <Link
                    href="/about#connect"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d6cbb8] bg-[#fbf9f5] px-6 py-3 text-sm font-medium text-stone-800 transition-colors duration-200 hover:border-stone-500 hover:bg-white"
                  >
                    <T k="home.ctaContact" />
                  </Link>
                  <Link
                    href="/about"
                    className="px-2.5 py-3 text-sm font-medium text-stone-500 transition-colors hover:text-stone-900"
                  >
                    <T k="home.ctaAbout" />
                  </Link>
                </div>
              </FadeUp>

              {/* Quiet engineering metadata row */}
              <FadeUp delay={0.32}>
                <div className="mt-10 grid grid-cols-3 gap-5 border-t border-[#e2dacb] pt-6 sm:max-w-md">
                  <div>
                    <p className="font-mono text-xs font-medium text-stone-900">
                      Type-Safe
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      <T k="home.cred1Sub" />
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-medium text-stone-900">
                      Full-Stack
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      <T k="home.cred2Sub" />
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-medium text-stone-900">
                      AI-Ready
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      <T k="home.cred3Sub" />
                    </p>
                  </div>
                </div>
              </FadeUp>
            </div>

            {/* Right: Minimal Warm-Paper 3D Interactive ASCII Sculpture */}
            <div className="w-full">
              <AsciiHologram3D />
            </div>
          </div>
        </div>
      </section>

      {/* ─── 02 · TECH STACK MARQUEE ─── */}
      <section className="relative overflow-hidden border-y border-[#e2dacb] bg-[#efe9dd]/80 py-4">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#efe9dd] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#efe9dd] to-transparent" />

        <div className="animate-marquee flex items-center gap-3">
          {[...marqueeItems, ...marqueeItems].map((tech, idx) => (
            <span
              key={`${tech}-${idx}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c5] bg-[#fbf9f5] px-3.5 py-1 font-mono text-xs text-stone-600"
            >
              <span className="h-1 w-1 rounded-full bg-amber-700/70" />
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* ─── 03 · STATS ─── */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(
              [
                { labelKey: "home.statTotal", code: "01 / total", value: stats.total },
                { labelKey: "home.statActive", code: "02 / active", value: stats.inProgress },
                { labelKey: "home.statPlanned", code: "03 / planned", value: stats.planning },
                { labelKey: "home.statShipped", code: "04 / shipped", value: stats.completed },
              ] as { labelKey: TranslationKey; code: string; value: number }[]
            ).map((s, i) => (
              <FadeUp key={s.code} delay={i * 0.06}>
                <SpotlightCard className="p-6">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    {s.code}
                  </span>
                  <div className="mt-3 flex flex-col gap-1">
                    <CountUp
                      to={s.value}
                      className="text-4xl font-bold tabular-nums tracking-tight text-stone-900"
                    />
                    <span className="text-xs text-stone-500">
                      <T k={s.labelKey} />
                    </span>
                  </div>
                </SpotlightCard>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 04 · CAPABILITIES / WHAT WE BUILD ─── */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <FadeUp>
            <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                  {"// capabilities"}
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
                  <T k="home.capHeading" />
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-stone-500">
                <T k="home.capSub" />
              </p>
            </div>
          </FadeUp>

          <StaggerGrid className="grid gap-5 md:grid-cols-2">
            {CAPABILITIES.map((cap) => (
              <StaggerItem key={cap.code}>
                <SpotlightCard className="h-full p-7">
                  <div className="flex h-full flex-col">
                    <div className="mb-5 flex items-center justify-between">
                      <span className="rounded-md border border-[#e2dacb] bg-[#f6f2ea] px-2.5 py-1 font-mono text-xs font-medium text-amber-900">
                        {cap.code}
                      </span>
                      <span className="font-mono text-[11px] text-stone-400">
                        <T k={cap.subKey} />
                      </span>
                    </div>

                    <h3 className="mb-2 text-lg font-semibold tracking-tight text-stone-900">
                      <T k={cap.titleKey} />
                    </h3>
                    <p className="mb-6 flex-1 text-sm leading-relaxed text-stone-500">
                      <T k={cap.descKey} />
                    </p>

                    <div className="flex flex-wrap gap-1.5 border-t border-[#ece5d7] pt-4">
                      {cap.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-0.5 font-mono text-[11px] text-stone-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* ─── 05 · FEATURED PROJECTS ─── */}
      {showcaseProjects.length > 0 && (
        <section className="px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <FadeUp>
              <div className="mb-12 flex items-end justify-between gap-4">
                <div>
                  <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                    {"// selected_work"}
                  </p>
                  <h2 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
                    <T k="home.featuredHeading" />
                  </h2>
                </div>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-4 py-2 text-xs font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
                >
                  <T k="home.viewAll" /> ({projects.length}) →
                </Link>
              </div>
            </FadeUp>

            <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {showcaseProjects.map((project) => (
                <StaggerItem key={project.id}>
                  <ProjectCard project={project} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      {/* ─── 06 · ENGINEERING WORKFLOW ─── */}
      <section className="border-y border-[#e2dacb] bg-[#efe9dd]/75 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <FadeUp>
            <div className="mb-12">
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                {"// workflow"}
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
                <T k="home.workflowHeading" />
              </h2>
            </div>
          </FadeUp>

          <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="flex h-full flex-col rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-6 transition-colors hover:border-[#cbbba3]">
                  <span className="mb-4 font-mono text-lg font-semibold text-amber-800">
                    {item.step}
                  </span>
                  <h3 className="mb-2 text-base font-semibold text-stone-900">
                    <T k={item.titleKey} />
                  </h3>
                  <p className="text-sm leading-relaxed text-stone-500">
                    <T k={item.descKey} />
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* ─── 07 · PHOTO SLIDESHOW (LAZY-LOADED BELOW THE FOLD) ─── */}
      <section className="overflow-hidden py-24">
        <div className="mx-auto max-w-6xl px-6">
          <FadeUp>
            <div className="mb-12 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-widest text-amber-800/80">
                  {"// life_outside_ide"}
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
                  <T k="home.journeyHeading" />
                </h2>
              </div>
              <Link
                href="/about"
                className="text-sm font-medium text-stone-500 transition-colors hover:text-stone-900"
              >
                <T k="home.ctaAbout" />
              </Link>
            </div>
          </FadeUp>
        </div>

        <FadeUp delay={0.1}>
          <DynamicPhotoSlideshow slides={slideshowPhotos} />
        </FadeUp>
      </section>

      {/* ─── 08 · MINIMAL EDITORIAL CTA BANNER ─── */}
      <section className="px-6 pb-24 pt-6">
        <div className="mx-auto max-w-6xl">
          <FadeUp>
            <div className="rounded-3xl bg-stone-900 p-10 text-center text-[#f6f2ea] md:p-16">
              <p className="mb-3 font-mono text-xs uppercase tracking-widest text-stone-400">
                {"// let's_work_together"}
              </p>
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                <T k="home.ctaBannerTitle" />
              </h2>
              <p className="mx-auto mb-9 max-w-lg text-sm leading-relaxed text-stone-400 md:text-base">
                <T k="home.ctaBannerDesc" />
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href="https://line.me/ti/p/~h2ozn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#f6f2ea] px-6 py-3 text-sm font-semibold text-stone-900 transition-colors hover:bg-white"
                >
                  LINE: h2ozn →
                </a>
                <a
                  href="mailto:phonlatues@gmail.com"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-700 px-6 py-3 text-sm font-medium text-stone-200 transition-colors hover:border-stone-500 hover:bg-stone-800"
                >
                  <T k="home.ctaEmail" />
                </a>
                <Link
                  href="/about#connect"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-800 px-5 py-3 text-sm font-medium text-stone-400 transition-colors hover:border-stone-600 hover:text-stone-200"
                >
                  <T k="home.ctaAllChannels" />
                </Link>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>
    </div>
  );
}
