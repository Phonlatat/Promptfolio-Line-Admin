"use client";

import { useMemo, useState, useTransition } from "react";
import { m, AnimatePresence } from "framer-motion";
import type { Block } from "@prisma/client";
import SpotlightCard from "@/components/SpotlightCard";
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
  AdminToast,
  AdminModal,
  AdminConfirmDeleteModal,
  type AdminToastState,
} from "@/components/AdminUI";
import { createBlock, updateBlock, deleteBlock } from "./actions";

type ModalState =
  | { kind: "confirm-delete"; id: string; title: string }
  | { kind: "edit"; block: Block };

const TAGS = ["Note", "Tutorial", "Tip", "Idea", "Reflection", "Update"];

export default function BlocksClient({
  initialBlocks,
}: {
  initialBlocks: Block[];
}) {
  const [list, setList] = useState<Block[]>(initialBlocks);
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [showForm, setShowForm] = useState(false);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toast, setToast] = useState<AdminToastState | null>(null);
  const [isPending, startTransition] = useTransition();

  const availableTags = useMemo(() => {
    const unique = Array.from(new Set(list.map((b) => b.tag)));
    return ["All", ...unique];
  }, [list]);

  const filtered = useMemo(() => {
    if (selectedTag === "All") return list;
    return list.filter((b) => b.tag === selectedTag);
  }, [list, selectedTag]);

  function showToast(
    message: string,
    variant: AdminToastState["variant"] = "success"
  ) {
    setToast({ message, variant });
    setTimeout(() => setToast(null), 3200);
  }

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = fd.get("title") as string;
    const data = {
      tag: (fd.get("tag") as string) || "Note",
      date: (fd.get("date") as string) || "",
      title,
      body: fd.get("body") as string,
    };
    e.currentTarget.reset();
    setShowForm(false);
    startTransition(async () => {
      const block = await createBlock(data);
      setList((prev) => [block, ...prev]);
      showToast(`เพิ่ม "${title}" แล้ว`, "added");
    });
  }

  function handleEditSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal || modal.kind !== "edit") return;
    const fd = new FormData(e.currentTarget);
    const data = {
      tag: (fd.get("tag") as string) || "Note",
      date: (fd.get("date") as string) || "",
      title: fd.get("title") as string,
      body: fd.get("body") as string,
    };
    const id = modal.block.id;
    setModal(null);
    startTransition(async () => {
      const updated = await updateBlock(id, data);
      setList((prev) => prev.map((b) => (b.id === id ? updated : b)));
      showToast(`บันทึก "${data.title}" แล้ว`, "added");
    });
  }

  function confirmDelete() {
    if (!modal || modal.kind !== "confirm-delete") return;
    const { id, title } = modal;
    setList((prev) => prev.filter((b) => b.id !== id));
    setModal(null);
    startTransition(async () => {
      await deleteBlock(id);
      showToast(`ลบ "${title}" แล้ว`);
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <AdminToast toast={toast} />

      <AdminConfirmDeleteModal
        open={modal?.kind === "confirm-delete"}
        itemName={modal?.kind === "confirm-delete" ? modal.title : ""}
        isPending={isPending}
        onCancel={() => setModal(null)}
        onConfirm={confirmDelete}
      />

      <AdminModal
        open={modal?.kind === "edit"}
        onClose={() => setModal(null)}
        eyebrow="edit_block"
        title="แก้ไข Block"
      >
        {modal?.kind === "edit" && (
          <form
            key={modal.block.id}
            onSubmit={handleEditSave}
            className="flex flex-col gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Tag</label>
                <select
                  name="tag"
                  defaultValue={modal.block.tag}
                  className={selectCls}
                >
                  {TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>วันที่ (แสดงผล)</label>
                <input
                  name="date"
                  defaultValue={modal.block.date}
                  placeholder="May 2026"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>
                หัวข้อ <span className="text-red-500">*</span>
              </label>
              <input
                name="title"
                required
                defaultValue={modal.block.title}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                เนื้อหา <span className="text-red-500">*</span>
              </label>
              <textarea
                name="body"
                required
                rows={5}
                defaultValue={modal.block.body}
                className={textareaCls}
              />
            </div>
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
        eyebrow="admin_blocks"
        title="Blocks"
        description="จัดการโน้ตสั้นๆ บันทึกความรู้ และความคิดด้านวิศวกรรม พร้อมพรีวิวแบบเดียวกับหน้า /blocks"
        actions={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={showForm ? secondaryBtnCls : primaryBtnCls}
          >
            {showForm ? "ปิดฟอร์ม" : "+ เพิ่ม Block"}
          </button>
        }
      />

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
                  {"// new_block"}
                </p>
                <p className="mt-0.5 text-base font-semibold text-stone-900">
                  เขียน Block ใหม่
                </p>
              </div>
              <form onSubmit={handleAdd} className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Tag</label>
                    <select name="tag" className={selectCls}>
                      {TAGS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>วันที่ (แสดงผล)</label>
                    <input
                      name="date"
                      placeholder="May 2026"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>
                    หัวข้อ <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="title"
                    required
                    placeholder="ชื่อ block..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    เนื้อหา <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="body"
                    required
                    rows={4}
                    placeholder="เขียนสรุปแนวคิด เทคนิค หรือบันทึกสั้นๆ..."
                    className={textareaCls}
                  />
                </div>
                <div className="flex items-center gap-2.5 border-t border-[#ece5d7] pt-4">
                  <button
                    type="submit"
                    disabled={isPending}
                    className={primaryBtnCls}
                  >
                    {isPending ? "กำลังบันทึก..." : "บันทึก Block"}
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

      {/* Tag filter bar (matches public BlocksBrowser) */}
      {availableTags.length > 2 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {availableTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                  active
                    ? "border-stone-900 bg-stone-900 text-[#f6f2ea]"
                    : "border-[#dfd6c5] bg-[#fbf9f5] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                {tag === "All" ? `ทั้งหมด (${list.length})` : tag}
              </button>
            );
          })}
        </div>
      )}

      {/* Split: List management + Live Preview */}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* List */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.35 }}
          className={`${cardCls} h-fit overflow-hidden`}
        >
          <div className="border-b border-[#ece5d7] bg-[#f6f2ea]/85 px-5 py-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
              Blocks ({filtered.length})
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-stone-400">
              ยังไม่มี block — กด &quot;+ เพิ่ม Block&quot; เพื่อเริ่มต้น
            </div>
          ) : (
            <ul className="divide-y divide-[#ece5d7]">
              <AnimatePresence initial={false}>
                {filtered.map((block) => (
                  <m.li
                    key={block.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#f6f2ea]/70 sm:flex-row sm:items-start sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber-900">
                          {block.tag}
                        </span>
                        <span className="font-mono text-[11px] text-stone-400">
                          {block.date}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-stone-900">
                        {block.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">
                        {block.body}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => setModal({ kind: "edit", block })}
                        className="rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-2.5 py-1.5 text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
                      >
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setModal({
                            kind: "confirm-delete",
                            id: block.id,
                            title: block.title,
                          })
                        }
                        className="rounded-lg border border-transparent px-2.5 py-1.5 text-red-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        ลบ
                      </button>
                    </div>
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </m.div>

        {/* Live Preview matching public /blocks SpotlightCard */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.35 }}
          className="flex flex-col gap-3.5"
        >
          <p className="font-mono text-[11px] uppercase tracking-widest text-stone-400">
            {"// live_preview (/blocks)"}
          </p>
          <div className="grid gap-3.5">
            <AnimatePresence initial={false}>
              {filtered.slice(0, 4).map((block) => (
                <m.div
                  key={block.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                >
                  <SpotlightCard className="p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-amber-900">
                        {block.tag}
                      </span>
                      <span className="font-mono text-[11px] text-stone-400">
                        {block.date}
                      </span>
                    </div>
                    <p className="mb-1.5 text-sm font-semibold leading-snug text-stone-900">
                      {block.title}
                    </p>
                    <p className="line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-stone-500">
                      {block.body}
                    </p>
                  </SpotlightCard>
                </m.div>
              ))}
            </AnimatePresence>
            {filtered.length > 4 && (
              <p className="text-center font-mono text-[11px] text-stone-400">
                + {filtered.length - 4} more blocks
              </p>
            )}
          </div>
        </m.div>
      </div>
    </div>
  );
}
