import FadeUp from "@/components/FadeUp";
import ProjectsShowcase from "@/components/ProjectsShowcase";
import { getCachedProjects } from "@/lib/queries";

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
                โปรเจคทั้งหมด
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-500">
                รวมผลงานและระบบที่กำลังพัฒนา วางแผน และส่งมอบแล้ว พร้อมเทคโนโลยีที่ใช้ในแต่ละชิ้นงาน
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
