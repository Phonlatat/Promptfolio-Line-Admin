"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { m, AnimatePresence } from "framer-motion";
import { statusConfig, type Project, type ProjectStatus } from "@/lib/projects";
import {
  inputCls,
  selectCls,
  textareaCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
  cardCls,
} from "@/lib/admin-styles";
import {
  AdminPageHeader,
  AdminStatCard,
  AdminToast,
  AdminModal,
  AdminConfirmDeleteModal,
  type AdminToastState,
} from "@/components/AdminUI";
import { createProject, updateProject, deleteProject } from "./actions";

type ModalState =
  | { kind: "confirm-delete"; id: string; name: string }
  | { kind: "edit"; project: Project };

type StatusFilter = "all" | ProjectStatus;

export default function ProjectsClient({
  initialProjects,
}: {
  initialProjects: Project[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [list, setList] = useState<Project[]>(initialProjects);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toast, setToast] = useState<AdminToastState | null>(null);
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(
    () => ({
      total: list.length,
      "in-progress": list.filter((p) => p.status === "in-progress").length,
      planning: list.filter((p) => p.status === "planning").length,
      completed: list.filter((p) => p.status === "completed").length,
    }),
    [list]
  );

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [list, query, statusFilter]);

  function showToast(
    message: string,
    variant: AdminToastState["variant"] = "success"
  ) {
    setToast({ message, variant });
    setTimeout(() => setToast(null), 3200);
  }

  function confirmDelete() {
    if (!modal || modal.kind !== "confirm-delete") return;
    const { id, name } = modal;
    setList((prev) => prev.filter((p) => p.id !== id));
    setModal(null);
    startTransition(async () => {
      await deleteProject(id);
      showToast(`ลบ "${name}" เรียบร้อยแล้ว`);
    });
  }

  function handleEditSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal || modal.kind !== "edit") return;
    const fd = new FormData(e.currentTarget);
    const data = {
      title: fd.get("title") as string,
      description: fd.get("description") as string,
      status: fd.get("status") as ProjectStatus,
      tags: ((fd.get("tags") as string) ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      startDate: (fd.get("startDate") as string) || modal.project.startDate,
      featured: fd.get("featured") === "true",
      githubUrl: (fd.get("github") as string) || null,
      liveUrl: (fd.get("live") as string) || null,
    };
    const id = modal.project.id;
    setModal(null);
    startTransition(async () => {
      const updated = await updateProject(id, data);
      setList((prev) => prev.map((p) => (p.id === id ? updated : p)));
      showToast(`บันทึก "${data.title}" เรียบร้อยแล้ว`, "added");
    });
  }

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = fd.get("title") as string;
    const data = {
      title,
      description: fd.get("description") as string,
      status: (fd.get("status") as string) || "planning",
      tags: ((fd.get("tags") as string) ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      startDate:
        (fd.get("startDate") as string) || new Date().toISOString().slice(0, 10),
      featured: fd.get("featured") === "true",
      githubUrl: (fd.get("github") as string) || null,
      liveUrl: (fd.get("live") as string) || null,
    };
    e.currentTarget.reset();
    setShowForm(false);
    startTransition(async () => {
      const newProject = await createProject(data);
      setList((prev) => [newProject, ...prev]);
      showToast(`เพิ่ม "${title}" เรียบร้อยแล้ว`, "added");
    });
  }

  const filterButtons: { id: StatusFilter; label: string }[] = [
    { id: "all", label: `ทั้งหมด (${counts.total})` },
    { id: "in-progress", label: `${statusConfig["in-progress"].label} (${counts["in-progress"]})` },
    { id: "planning", label: `${statusConfig.planning.label} (${counts.planning})` },
    { id: "completed", label: `${statusConfig.completed.label} (${counts.completed})` },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <AdminToast toast={toast} />

      {/* Delete confirmation */}
      <AdminConfirmDeleteModal
        open={modal?.kind === "confirm-delete"}
        itemName={modal?.kind === "confirm-delete" ? modal.name : ""}
        isPending={isPending}
        onCancel={() => setModal(null)}
        onConfirm={confirmDelete}
      />

      {/* Edit modal */}
      <AdminModal
        open={modal?.kind === "edit"}
        onClose={() => setModal(null)}
        eyebrow="edit_project"
        title="แก้ไขโปรเจค"
        maxWidth="max-w-xl"
      >
        {modal?.kind === "edit" && (
          <form
            key={modal.project.id}
            onSubmit={handleEditSave}
            className="flex flex-col gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>
                  ชื่อโปรเจค <span className="text-red-500">*</span>
                </label>
                <input
                  name="title"
                  required
                  defaultValue={modal.project.title}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>สถานะ</label>
                <select
                  name="status"
                  defaultValue={modal.project.status}
                  className={selectCls}
                >
                  <option value="planning">วางแผน</option>
                  <option value="in-progress">กำลังพัฒนา</option>
                  <option value="completed">เสร็จแล้ว</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>
                คำอธิบาย <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                required
                rows={3}
                defaultValue={modal.project.description}
                className={textareaCls}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Tech Stack</label>
                <input
                  name="tags"
                  defaultValue={modal.project.tags.join(", ")}
                  placeholder="Next.js, TypeScript (คั่นด้วย ,)"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>วันที่เริ่ม</label>
                <input
                  name="startDate"
                  type="date"
                  defaultValue={modal.project.startDate}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>GitHub URL</label>
                <input
                  name="github"
                  type="url"
                  defaultValue={modal.project.githubUrl ?? ""}
                  placeholder="https://github.com/..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Live URL</label>
                <input
                  name="live"
                  type="url"
                  defaultValue={modal.project.liveUrl ?? ""}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e2dacb] bg-[#f6f2ea] px-4 py-3 text-sm text-stone-700">
              <input
                name="featured"
                type="checkbox"
                value="true"
                defaultChecked={modal.project.featured}
                className="h-4 w-4 rounded border-[#cbbba3] accent-stone-900"
              />
              <span>แสดงเป็นโปรเจค Featured บนหน้าแรก</span>
            </label>
            <div className="flex items-center justify-end gap-2.5 border-t border-[#ece5d7] pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className={secondaryBtnCls}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isPending}
                className={primaryBtnCls}
              >
                {isPending ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Header */}
      <AdminPageHeader
        eyebrow="admin_projects"
        title="Projects"
        description="เพิ่ม แก้ไข เปลี่ยนสถานะ และกำหนดผลงาน Featured ที่แสดงบนหน้าเว็บไซต์"
        actions={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={showForm ? secondaryBtnCls : primaryBtnCls}
          >
            {showForm ? "ปิดฟอร์ม" : "+ เพิ่มโปรเจค"}
          </button>
        }
      />

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <AdminStatCard label="Total" value={counts.total} delay={0.04} />
        <AdminStatCard
          label={statusConfig["in-progress"].label}
          value={counts["in-progress"]}
          dotColor={statusConfig["in-progress"].dot}
          delay={0.08}
        />
        <AdminStatCard
          label={statusConfig.planning.label}
          value={counts.planning}
          dotColor={statusConfig.planning.dot}
          delay={0.12}
        />
        <AdminStatCard
          label={statusConfig.completed.label}
          value={counts.completed}
          dotColor={statusConfig.completed.dot}
          delay={0.16}
        />
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showForm && (
          <m.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className={`${cardCls} mb-8 p-6`}>
              <div className="mb-5 border-b border-[#ece5d7] pb-4">
                <p className="font-mono text-[10px] uppercase tracking-widest text-amber-800/80">
                  {"// new_project"}
                </p>
                <p className="mt-0.5 text-base font-semibold text-stone-900">
                  เพิ่มโปรเจคใหม่
                </p>
              </div>
              <form onSubmit={handleAdd} className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>
                      ชื่อโปรเจค <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="title"
                      required
                      placeholder="My Awesome App"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>สถานะ</label>
                    <select name="status" className={selectCls}>
                      <option value="planning">วางแผน</option>
                      <option value="in-progress">กำลังพัฒนา</option>
                      <option value="completed">เสร็จแล้ว</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>
                    คำอธิบาย <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="description"
                    required
                    rows={2}
                    placeholder="อธิบายภาพรวมและปัญหาที่โปรเจคนี้ช่วยแก้..."
                    className={textareaCls}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Tech Stack</label>
                    <input
                      name="tags"
                      placeholder="Next.js, TypeScript, Prisma (คั่นด้วย ,)"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>วันที่เริ่ม</label>
                    <input name="startDate" type="date" className={inputCls} />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>GitHub URL</label>
                    <input
                      name="github"
                      type="url"
                      placeholder="https://github.com/..."
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Live URL</label>
                    <input
                      name="live"
                      type="url"
                      placeholder="https://..."
                      className={inputCls}
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e2dacb] bg-[#f6f2ea] px-4 py-3 text-sm text-stone-700">
                  <input
                    name="featured"
                    type="checkbox"
                    value="true"
                    className="h-4 w-4 rounded border-[#cbbba3] accent-stone-900"
                  />
                  <span>แสดงเป็นโปรเจค Featured บนหน้าแรก</span>
                </label>
                <div className="flex items-center gap-2.5 border-t border-[#ece5d7] pt-4">
                  <button
                    type="submit"
                    disabled={isPending}
                    className={primaryBtnCls}
                  >
                    {isPending ? "กำลังบันทึก..." : "บันทึกโปรเจค"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className={secondaryBtnCls}
                  >
                    ยกเลิก
                  </button>
                </div>
              </form>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Filter & Search bar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = statusFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setStatusFilter(btn.id)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-all ${
                  active
                    ? "border-stone-900 bg-stone-900 text-[#f6f2ea]"
                    : "border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <svg
            width="14"
            height="14"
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
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อหรือ tag..."
            className="w-full rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] py-2 pl-9 pr-3.5 text-xs text-stone-900 placeholder-stone-400 outline-none transition-all focus:border-stone-500 focus:ring-2 focus:ring-amber-900/10"
          />
        </div>
      </div>

      {/* Project list */}
      <m.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.35 }}
        className={`${cardCls} overflow-hidden`}
      >
        <div className="flex items-center justify-between border-b border-[#ece5d7] bg-[#f6f2ea]/85 px-5 py-3">
          <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
            Projects ({filteredList.length})
          </p>
          <p className="hidden font-mono text-[10px] uppercase tracking-widest text-stone-400 sm:block">
            Start Date · Actions
          </p>
        </div>

        {filteredList.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-stone-400">
            {list.length === 0
              ? 'ยังไม่มีโปรเจค — กด "+ เพิ่มโปรเจค" เพื่อเริ่มต้น'
              : "ไม่พบโปรเจคที่ตรงกับเงื่อนไขการค้นหา"}
          </div>
        ) : (
          <ul className="divide-y divide-[#ece5d7]">
            <AnimatePresence initial={false}>
              {filteredList.map((p) => {
                const cfg =
                  statusConfig[p.status as ProjectStatus] ??
                  statusConfig.planning;
                return (
                  <m.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#f6f2ea]/70 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-stone-900">
                          {p.title}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cfg.color}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                        {p.featured && (
                          <span className="rounded-md border border-amber-800/20 bg-amber-900/10 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-stone-500">
                        {p.description}
                      </p>
                      {p.tags.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {p.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2 py-0.5 font-mono text-[10px] text-stone-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <p className="shrink-0 font-mono text-[11px] text-stone-400">
                      {p.startDate}
                    </p>

                    <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
                      <Link
                        href={`/projects/${p.id}`}
                        target="_blank"
                        className="rounded-lg border border-transparent px-2.5 py-1.5 text-stone-500 transition-colors hover:border-[#dfd6c5] hover:bg-[#fbf9f5] hover:text-stone-900"
                      >
                        ดู ↗
                      </Link>
                      <button
                        type="button"
                        onClick={() => setModal({ kind: "edit", project: p })}
                        className="rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-2.5 py-1.5 text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
                      >
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setModal({
                            kind: "confirm-delete",
                            id: p.id,
                            name: p.title,
                          })
                        }
                        className="rounded-lg border border-transparent px-2.5 py-1.5 text-red-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        ลบ
                      </button>
                    </div>
                  </m.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </m.div>
    </div>
  );
}
