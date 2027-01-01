"use client";

import Link from "next/link";
import { m } from "framer-motion";
import SpotlightCard from "@/components/SpotlightCard";
import { AdminPageHeader, AdminStatCard } from "@/components/AdminUI";
import { primaryBtnCls, secondaryBtnCls } from "@/lib/admin-styles";
import { statusConfig, type ProjectStatus } from "@/lib/projects";

interface RecentProject {
  id: string;
  title: string;
  status: string;
  startDate: string;
  featured: boolean;
  tags: string[];
}

interface RecentBlock {
  id: string;
  tag: string;
  title: string;
  date: string;
}

interface Props {
  projectStats: {
    total: number;
    inProgress: number;
    planning: number;
    completed: number;
    featured: number;
  };
  contentStats: {
    blocks: number;
    photos: number;
    slideshow: number;
    skillGroups: number;
    experience: number;
  };
  recentProjects: RecentProject[];
  recentBlocks: RecentBlock[];
}

export default function AdminOverviewClient({
  projectStats,
  contentStats,
  recentProjects,
  recentBlocks,
}: Props) {
  const sections = [
    {
      code: "01",
      href: "/admin/projects",
      label: "Projects",
      desc: "เพิ่ม ลบ แก้ไขผลงาน อัปเดตสถานะ Tech Stack และกำหนดโปรเจค Featured หน้าแรก",
      meta: `${projectStats.total} projects · ${projectStats.featured} featured`,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      ),
    },
    {
      code: "02",
      href: "/admin/about",
      label: "About Me",
      desc: "แก้ไขประวัติส่วนตัว จัดหมวดหมู่ Skills ประสบการณ์ทำงาน และอัปโหลดรูปภาพเข้า Gallery",
      meta: `${contentStats.skillGroups} skill groups · ${contentStats.photos} photos`,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      ),
    },
    {
      code: "03",
      href: "/admin/blocks",
      label: "Blocks",
      desc: "เขียนบันทึกความรู้ เทคนิค และความคิดสั้นๆ พร้อม Live Preview แบบเดียวกับหน้า /blocks",
      meta: `${contentStats.blocks} engineering notes`,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <AdminPageHeader
        eyebrow="admin_console"
        title="Overview"
        description="ศูนย์จัดการเนื้อหา Promptfolio — ทุกการแก้ไขจะอัปเดตแคชและเผยแพร่บนหน้าเว็บจริงทันที"
        actions={
          <>
            <Link href="/admin/blocks" className={secondaryBtnCls}>
              + เขียน Block
            </Link>
            <Link href="/admin/projects" className={primaryBtnCls}>
              + จัดการโปรเจค
            </Link>
          </>
        }
      />

      {/* Primary stats */}
      <div className="mb-10 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <AdminStatCard
          label="Total Projects"
          value={projectStats.total}
          sub={`${projectStats.completed} เสร็จแล้ว · ${projectStats.planning} วางแผน`}
          delay={0.04}
        />
        <AdminStatCard
          label="In Progress"
          value={projectStats.inProgress}
          sub={`${projectStats.featured} แสดงใน Featured`}
          dotColor="bg-amber-700"
          delay={0.08}
        />
        <AdminStatCard
          label="Blocks & Notes"
          value={contentStats.blocks}
          sub={`${contentStats.experience} experience entries`}
          dotColor="bg-stone-500"
          delay={0.12}
        />
        <AdminStatCard
          label="Gallery Photos"
          value={contentStats.photos}
          sub={`${contentStats.slideshow} รูปใน Slideshow`}
          dotColor="bg-emerald-600"
          delay={0.16}
        />
      </div>

      {/* Section Gateways (numbered cards matching Home capabilities) */}
      <div className="mb-10">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-stone-400">
          {"// workspaces"}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {sections.map((section, i) => (
            <m.div
              key={section.href}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 + i * 0.06, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link href={section.href} className="group block h-full">
                <SpotlightCard className="h-full p-6 transition-transform duration-300 group-hover:-translate-y-1">
                  <div className="flex h-full flex-col">
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2dacb] bg-[#f6f2ea] text-stone-700 transition-colors duration-200 group-hover:border-stone-900 group-hover:bg-stone-900 group-hover:text-[#f6f2ea]">
                        {section.icon}
                      </div>
                      <span className="font-mono text-xs text-stone-400">
                        {section.code}
                      </span>
                    </div>
                    <h2 className="mb-2 text-base font-semibold tracking-tight text-stone-900 transition-colors group-hover:text-amber-800">
                      {section.label}
                    </h2>
                    <p className="mb-6 flex-1 text-[13px] leading-relaxed text-stone-500">
                      {section.desc}
                    </p>
                    <div className="flex items-center justify-between border-t border-[#ece5d7] pt-4">
                      <span className="font-mono text-[11px] text-stone-400">
                        {section.meta}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 transition-all duration-200 group-hover:translate-x-1 group-hover:text-stone-900">
                        จัดการ <span>→</span>
                      </span>
                    </div>
                  </div>
                </SpotlightCard>
              </Link>
            </m.div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Projects */}
        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.36 }}
          className="overflow-hidden rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
        >
          <div className="flex items-center justify-between border-b border-[#ece5d7] bg-[#f6f2ea]/80 px-5 py-3.5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
              Recent Projects
            </p>
            <Link
              href="/admin/projects"
              className="font-mono text-[11px] text-amber-800 transition-colors hover:text-stone-900"
            >
              ดูทั้งหมด →
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-stone-400">
              ยังไม่มีโปรเจคในระบบ
            </div>
          ) : (
            <ul className="divide-y divide-[#ece5d7]">
              {recentProjects.map((project) => {
                const cfg =
                  statusConfig[project.status as ProjectStatus] ??
                  statusConfig.planning;
                return (
                  <li
                    key={project.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#f6f2ea]/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-stone-900">
                          {project.title}
                        </p>
                        {project.featured && (
                          <span className="rounded-md border border-amber-800/20 bg-amber-900/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-stone-400">
                        {project.startDate}
                        {project.tags.length > 0 &&
                          ` · ${project.tags.slice(0, 3).join(", ")}`}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cfg.color}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </m.div>

        {/* Recent Blocks */}
        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.36, duration: 0.36 }}
          className="overflow-hidden rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
        >
          <div className="flex items-center justify-between border-b border-[#ece5d7] bg-[#f6f2ea]/80 px-5 py-3.5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
              Recent Blocks
            </p>
            <Link
              href="/admin/blocks"
              className="font-mono text-[11px] text-amber-800 transition-colors hover:text-stone-900"
            >
              ดูทั้งหมด →
            </Link>
          </div>
          {recentBlocks.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-stone-400">
              ยังไม่มี Block ในระบบ
            </div>
          ) : (
            <ul className="divide-y divide-[#ece5d7]">
              {recentBlocks.map((block) => (
                <li
                  key={block.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#f6f2ea]/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {block.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-stone-400">
                      {block.date || "No date"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber-900">
                    {block.tag}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </m.div>
      </div>
    </div>
  );
}
