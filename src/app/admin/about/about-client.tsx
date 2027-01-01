"use client";

import { useState, useTransition, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, AnimatePresence } from "framer-motion";
import type { Profile, SkillGroup, Experience, Photo } from "@prisma/client";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";
import {
  inputCls,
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
  type AdminToastState,
} from "@/components/AdminUI";
import {
  saveProfile,
  createSkillGroup,
  deleteSkillGroup,
  updateSkillItems,
  createExperience,
  updateExperience,
  deleteExperience,
  createPhoto,
  deletePhoto,
  togglePhotoSlideshow,
  uploadPhotoFile,
  updatePhotoMeta,
} from "./actions";

type Tab = "profile" | "skills" | "experience" | "gallery";

interface Props {
  initialProfile: Profile | null;
  initialSkills: SkillGroup[];
  initialExperience: Experience[];
  initialPhotos: Photo[];
}

const DEFAULT_PROFILE: Profile = {
  id: "singleton",
  ...PROFILE_DEFAULTS,
  createdAt: new Date(),
  updatedAt: new Date(),
};

async function readExifCaption(file: File): Promise<string | null> {
  try {
    const { gps } = await import("exifr");
    const result = await gps(file);
    if (!result?.latitude || !result?.longitude) return null;
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${result.latitude}&lon=${result.longitude}&format=json&accept-language=en`,
      { headers: { "User-Agent": "Promptfolio/1.0" } }
    );
    const data = await r.json();
    const addr = data.address;
    const city = addr?.city || addr?.town || addr?.village || addr?.county;
    const country = addr?.country;
    if (city && country) return `${city} · ${country}`;
    if (country) return country;
    return null;
  } catch {
    return null;
  }
}

export default function AdminAboutClient({
  initialProfile,
  initialSkills,
  initialExperience,
  initialPhotos,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [profile, setProfile] = useState<Profile>(
    initialProfile ?? DEFAULT_PROFILE
  );
  const [skills, setSkills] = useState<SkillGroup[]>(initialSkills);
  const [experience, setExperience] = useState<Experience[]>(initialExperience);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [toast, setToast] = useState<AdminToastState | null>(null);
  const [isPending, startTransition] = useTransition();

  // Profile photo
  const profileFileRef = useRef<HTMLInputElement>(null);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState(profile.mainPhoto);

  // Gallery upload
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const [galleryMode, setGalleryMode] = useState<"upload" | "url">("upload");
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryPreview, setGalleryPreview] = useState<string | null>(null);
  const [galleryAlt, setGalleryAlt] = useState("");
  const [galleryCaption, setGalleryCaption] = useState("");
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Modals
  const [editingExp, setEditingExp] = useState<Experience | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<Photo | null>(null);

  function showToast(
    message: string,
    variant: AdminToastState["variant"] = "success"
  ) {
    setToast({ message, variant });
    setTimeout(() => setToast(null), 3000);
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "profile", label: "Profile" },
    { id: "skills", label: "Skills", count: skills.length },
    { id: "experience", label: "Experience", count: experience.length },
    { id: "gallery", label: "Gallery", count: photos.length },
  ];

  /* ── Profile ─────────────────────────────────────────────────────── */
  function handleProfileFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFile(file);
    setProfilePreview(URL.createObjectURL(file));
  }

  function handleProfileSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      mainPhoto: profileFile
        ? profile.mainPhoto
        : (fd.get("mainPhotoPath") as string).trim() || profile.mainPhoto,
      photoCaption: fd.get("photoCaption") as string,
      name: fd.get("name") as string,
      title: fd.get("title") as string,
      description: fd.get("description") as string,
      university: fd.get("university") as string,
      degree: fd.get("degree") as string,
      location: fd.get("location") as string,
    };
    const capturedFile = profileFile;
    startTransition(async () => {
      let finalData = { ...data };
      if (capturedFile) {
        const uploadFd = new FormData();
        uploadFd.set("file", capturedFile);
        const url = await uploadPhotoFile(uploadFd);
        finalData = { ...finalData, mainPhoto: url };
        setProfilePreview(url);
        setProfileFile(null);
      }
      setProfile((p) => ({ ...p, ...finalData }));
      await saveProfile(finalData);
      showToast("บันทึก Profile เรียบร้อยแล้ว");
    });
  }

  /* ── Skills ──────────────────────────────────────────────────────── */
  function addSkill(group: SkillGroup, skill: string) {
    const trimmed = skill.trim();
    if (!trimmed || group.items.includes(trimmed)) return;
    const newItems = [...group.items, trimmed];
    setSkills((prev) =>
      prev.map((g) => (g.id === group.id ? { ...g, items: newItems } : g))
    );
    startTransition(async () => {
      await updateSkillItems(group.id, newItems);
      showToast(`เพิ่ม "${trimmed}" แล้ว`, "added");
    });
  }

  function removeSkill(group: SkillGroup, skill: string) {
    const newItems = group.items.filter((i) => i !== skill);
    setSkills((prev) =>
      prev.map((g) => (g.id === group.id ? { ...g, items: newItems } : g))
    );
    startTransition(async () => {
      await updateSkillItems(group.id, newItems);
      showToast(`ลบ "${skill}" แล้ว`);
    });
  }

  function addCategory(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const group = await createSkillGroup(trimmed);
      setSkills((prev) => [...prev, group]);
      showToast(`เพิ่มหมวดหมู่ "${trimmed}" แล้ว`, "added");
    });
  }

  function removeCategory(id: string) {
    setSkills((prev) => prev.filter((g) => g.id !== id));
    startTransition(async () => {
      await deleteSkillGroup(id);
      showToast("ลบหมวดหมู่แล้ว");
    });
  }

  /* ── Experience ──────────────────────────────────────────────────── */
  function handleAddExperience(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      year: fd.get("year") as string,
      role: fd.get("role") as string,
      company: fd.get("company") as string,
      desc: fd.get("desc") as string,
    };
    e.currentTarget.reset();
    startTransition(async () => {
      const exp = await createExperience(data);
      setExperience((prev) => [...prev, exp]);
      showToast(`เพิ่ม "${data.role}" แล้ว`, "added");
    });
  }

  function handleSaveEditExp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingExp) return;
    const fd = new FormData(e.currentTarget);
    const data = {
      year: fd.get("year") as string,
      role: fd.get("role") as string,
      company: fd.get("company") as string,
      desc: fd.get("desc") as string,
    };
    const id = editingExp.id;
    setExperience((prev) =>
      prev.map((x) => (x.id === id ? { ...x, ...data } : x))
    );
    setEditingExp(null);
    startTransition(async () => {
      await updateExperience(id, data);
      showToast("บันทึกแล้ว");
    });
  }

  function removeExperience(id: string) {
    setExperience((prev) => prev.filter((x) => x.id !== id));
    startTransition(async () => {
      await deleteExperience(id);
      showToast("ลบแล้ว");
    });
  }

  /* ── Gallery ─────────────────────────────────────────────────────── */
  async function handleGalleryFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setGalleryFile(file);
    setGalleryPreview(URL.createObjectURL(file));
    setGalleryAlt(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
    setIsDetectingLocation(true);
    const caption = await readExifCaption(file);
    setGalleryCaption(caption ?? "");
    setIsDetectingLocation(false);
  }

  function addPhotoByUrl(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const src = (fd.get("src") as string).trim();
    if (!src) return;
    const data = {
      src,
      alt: (fd.get("alt") as string) || src,
      caption: (fd.get("caption") as string) || "",
    };
    e.currentTarget.reset();
    startTransition(async () => {
      const photo = await createPhoto(data);
      setPhotos((prev) => [...prev, photo]);
      showToast("เพิ่มรูปภาพแล้ว", "added");
    });
  }

  function addPhotoByUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!galleryFile) return;
    const file = galleryFile;
    const alt = galleryAlt || file.name;
    const caption = galleryCaption;
    startTransition(async () => {
      const uploadFd = new FormData();
      uploadFd.set("file", file);
      const src = await uploadPhotoFile(uploadFd);
      const photo = await createPhoto({ src, alt, caption });
      setPhotos((prev) => [...prev, photo]);
      setGalleryFile(null);
      setGalleryPreview(null);
      setGalleryAlt("");
      setGalleryCaption("");
      if (galleryFileRef.current) galleryFileRef.current.value = "";
      showToast("เพิ่มรูปภาพแล้ว", "added");
    });
  }

  function removePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    startTransition(async () => {
      await deletePhoto(id);
      showToast("ลบรูปภาพแล้ว");
    });
  }

  function toggleSlideshow(photo: Photo) {
    const next = !photo.inSlideshow;
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id ? { ...p, inSlideshow: next } : p))
    );
    startTransition(async () => {
      await togglePhotoSlideshow(photo.id, next);
      showToast(
        next ? "เพิ่มใน Slideshow แล้ว" : "ลบออกจาก Slideshow แล้ว",
        "added"
      );
    });
  }

  function handleSavePhotoMeta(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingPhoto) return;
    const fd = new FormData(e.currentTarget);
    const alt = fd.get("alt") as string;
    const caption = fd.get("caption") as string;
    const id = editingPhoto.id;
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, alt, caption } : p))
    );
    setEditingPhoto(null);
    startTransition(async () => {
      await updatePhotoMeta(id, { alt, caption });
      showToast("บันทึก caption แล้ว");
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <AdminToast toast={toast} />

      {/* ── Experience Edit Modal ── */}
      <AdminModal
        open={Boolean(editingExp)}
        onClose={() => setEditingExp(null)}
        eyebrow="edit_experience"
        title="แก้ไข Experience"
        maxWidth="max-w-xl"
      >
        {editingExp && (
          <form
            key={editingExp.id}
            onSubmit={handleSaveEditExp}
            className="flex flex-col gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>ปี</label>
                <input
                  name="year"
                  required
                  defaultValue={editingExp.year}
                  placeholder="2025"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>
                  ตำแหน่ง <span className="text-red-500">*</span>
                </label>
                <input
                  name="role"
                  required
                  defaultValue={editingExp.role}
                  placeholder="Front-End Developer"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>บริษัท / สถาบัน</label>
                <input
                  name="company"
                  defaultValue={editingExp.company}
                  placeholder="Company Name"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบาย</label>
              <textarea
                name="desc"
                rows={3}
                defaultValue={editingExp.desc}
                placeholder="บอกเล่าสิ่งที่ทำ..."
                className={textareaCls}
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-[#ece5d7] pt-4">
              <button
                type="button"
                onClick={() => setEditingExp(null)}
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

      {/* ── Photo Edit Modal ── */}
      <AdminModal
        open={Boolean(editingPhoto)}
        onClose={() => setEditingPhoto(null)}
        eyebrow="edit_photo"
        title="แก้ไขข้อมูลรูปภาพ"
        maxWidth="max-w-md"
      >
        {editingPhoto && (
          <div>
            <div className="relative mb-4 h-40 w-full overflow-hidden rounded-xl border border-[#e2dacb] bg-[#efe9dd]">
              <Image
                src={editingPhoto.src}
                alt={editingPhoto.alt}
                fill
                className="object-cover"
                sizes="400px"
              />
            </div>
            <form
              key={editingPhoto.id}
              onSubmit={handleSavePhotoMeta}
              className="flex flex-col gap-4"
            >
              <div>
                <label className={labelCls}>Alt Text</label>
                <input
                  name="alt"
                  defaultValue={editingPhoto.alt}
                  placeholder="Description of photo"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Caption</label>
                <input
                  name="caption"
                  defaultValue={editingPhoto.caption}
                  placeholder="Tokyo · Japan"
                  className={inputCls}
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 border-t border-[#ece5d7] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className={secondaryBtnCls}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className={primaryBtnCls}
                >
                  {isPending ? "กำลังบันทึก..." : "บันทึก"}
                </button>
              </div>
            </form>
          </div>
        )}
      </AdminModal>

      {/* Header */}
      <AdminPageHeader
        eyebrow="admin_about"
        title="About Me"
        description="จัดการข้อมูลโปรไฟล์ หมวดหมู่ Skills ประสบการณ์ทำงาน และแกลเลอรีรูปภาพ"
        actions={
          <Link href="/about" target="_blank" className={secondaryBtnCls}>
            ดูหน้า /about ↗
          </Link>
        }
      />

      {/* Warm Pill Tabs */}
      <div className="mb-8 inline-flex w-full flex-wrap gap-1 rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-1.5 sm:w-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm transition-colors sm:flex-initial ${
                isActive
                  ? "font-medium text-stone-900"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {isActive && (
                <m.span
                  layoutId="admin-about-tab"
                  className="absolute inset-0 rounded-xl bg-[#efe9dd]"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`relative z-10 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive
                      ? "bg-[#fbf9f5] text-amber-900"
                      : "bg-[#f6f2ea] text-stone-400"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ════ PROFILE ════ */}
      {activeTab === "profile" && (
        <m.div
          key="tab-profile"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <form
            onSubmit={handleProfileSave}
            className="grid gap-6 lg:grid-cols-[280px_1fr]"
          >
            {/* Photo card */}
            <div className={`${cardCls} flex flex-col gap-4 p-5`}>
              <p className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                {"// portrait"}
              </p>
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-[#dfd6c5] bg-[#efe9dd]">
                {profilePreview.startsWith("blob:") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profilePreview}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Image
                    src={profilePreview || "/me/aquarium.jpg"}
                    alt="Profile"
                    fill
                    className="object-cover"
                    sizes="280px"
                  />
                )}
              </div>
              <input
                ref={profileFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleProfileFileChange}
              />
              <button
                type="button"
                onClick={() => profileFileRef.current?.click()}
                className={`${secondaryBtnCls} w-full truncate`}
              >
                {profileFile ? profileFile.name : "เลือกรูปภาพใหม่..."}
              </button>
              {profileFile ? (
                <p className="font-mono text-[11px] text-amber-800">
                  รูปจะอัปโหลดเมื่อกด &quot;บันทึก Profile&quot;
                </p>
              ) : (
                <div>
                  <label className={labelCls}>หรือใส่ Path / URL</label>
                  <input
                    name="mainPhotoPath"
                    value={profilePreview}
                    onChange={(e) => setProfilePreview(e.target.value)}
                    placeholder="/me/aquarium.jpg"
                    className={inputCls}
                  />
                </div>
              )}
              <div>
                <label className={labelCls}>Caption</label>
                <input
                  name="photoCaption"
                  defaultValue={profile.photoCaption}
                  className={inputCls}
                  placeholder="Japan, 2024"
                />
              </div>
            </div>

            {/* Info card */}
            <div className={`${cardCls} flex flex-col gap-6 p-6`}>
              <div>
                <p className="mb-4 font-mono text-[10px] uppercase tracking-widest text-stone-400">
                  {"// general_info"}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>ชื่อ (Headline)</label>
                    <input
                      name="name"
                      defaultValue={profile.name}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Subtitle</label>
                    <input
                      name="title"
                      defaultValue={profile.title}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className={labelCls}>Bio</label>
                  <textarea
                    name="description"
                    rows={4}
                    defaultValue={profile.description}
                    className={textareaCls}
                  />
                </div>
              </div>

              <div className="border-t border-[#ece5d7] pt-5">
                <p className="mb-4 font-mono text-[10px] uppercase tracking-widest text-stone-400">
                  {"// quick_info"}
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>University</label>
                    <input
                      name="university"
                      defaultValue={profile.university}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Degree</label>
                    <input
                      name="degree"
                      defaultValue={profile.degree}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Location</label>
                    <input
                      name="location"
                      defaultValue={profile.location}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-auto flex items-center justify-end border-t border-[#ece5d7] pt-5">
                <button
                  type="submit"
                  disabled={isPending}
                  className={primaryBtnCls}
                >
                  {isPending ? "กำลังบันทึก..." : "บันทึก Profile"}
                </button>
              </div>
            </div>
          </form>
        </m.div>
      )}

      {/* ════ SKILLS ════ */}
      {activeTab === "skills" && (
        <m.div
          key="tab-skills"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-5"
        >
          {skills.map((group) => (
            <SkillGroupCard
              key={group.id}
              group={group}
              onAddSkill={(skill) => addSkill(group, skill)}
              onRemoveSkill={(skill) => removeSkill(group, skill)}
              onRemoveCategory={() => removeCategory(group.id)}
            />
          ))}
          <AddCategoryForm onAdd={addCategory} />
        </m.div>
      )}

      {/* ════ EXPERIENCE ════ */}
      {activeTab === "experience" && (
        <m.div
          key="tab-experience"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-6"
        >
          <div className={`${cardCls} overflow-hidden`}>
            <div className="border-b border-[#ece5d7] bg-[#f6f2ea]/85 px-5 py-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
                Experience ({experience.length})
              </p>
            </div>
            <ul className="divide-y divide-[#ece5d7]">
              {experience.map((exp) => (
                <m.li
                  key={exp.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 24 }}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#f6f2ea]/70 sm:flex-row sm:items-start sm:gap-6"
                >
                  <p className="w-16 shrink-0 font-mono text-xs font-medium text-amber-900">
                    {exp.year}
                  </p>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-stone-900">
                      {exp.role}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-stone-500">
                      {exp.company}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                      {exp.desc}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEditingExp(exp)}
                      className="rounded-lg border border-[#dfd6c5] bg-[#fbf9f5] px-2.5 py-1.5 text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExperience(exp.id)}
                      className="rounded-lg border border-transparent px-2.5 py-1.5 text-red-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      ลบ
                    </button>
                  </div>
                </m.li>
              ))}
              {experience.length === 0 && (
                <li className="py-12 text-center text-sm text-stone-400">
                  ยังไม่มีประสบการณ์ — เพิ่มด้านล่าง
                </li>
              )}
            </ul>
          </div>

          {/* Add new */}
          <div className={`${cardCls} p-6`}>
            <div className="mb-5 border-b border-[#ece5d7] pb-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-amber-800/80">
                {"// add_experience"}
              </p>
              <p className="mt-0.5 text-base font-semibold text-stone-900">
                เพิ่มประสบการณ์ใหม่
              </p>
            </div>
            <form onSubmit={handleAddExperience} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>ปี</label>
                  <input
                    name="year"
                    required
                    placeholder="2025"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    ตำแหน่ง <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="role"
                    required
                    placeholder="Full-Stack Developer"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>บริษัท / สถาบัน</label>
                  <input
                    name="company"
                    placeholder="Company Name"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>คำอธิบาย</label>
                <textarea
                  name="desc"
                  rows={2}
                  placeholder="บอกเล่าสิ่งที่รับผิดชอบหรือผลลัพธ์..."
                  className={textareaCls}
                />
              </div>
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isPending}
                  className={primaryBtnCls}
                >
                  + เพิ่ม Experience
                </button>
              </div>
            </form>
          </div>
        </m.div>
      )}

      {/* ════ GALLERY ════ */}
      {activeTab === "gallery" && (
        <m.div
          key="tab-gallery"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-6"
        >
          {/* Warm info strip */}
          <div className="flex flex-col justify-between gap-2 rounded-2xl border border-amber-800/20 bg-amber-900/5 px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 shrink-0 text-amber-800"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-xs leading-relaxed text-amber-950/85">
                รูปที่เปิดปุ่ม <strong>Slideshow</strong> จะแสดงบนหน้าแรก —
                กดไอคอนดินสอเพื่อแก้ไข alt text และ caption
              </p>
            </div>
            {photos.length > 0 && (
              <span className="shrink-0 font-mono text-[11px] text-amber-900">
                Slideshow: {photos.filter((p) => p.inSlideshow).length} /{" "}
                {photos.length}
              </span>
            )}
          </div>

          {/* Photo grid */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence initial={false}>
              {photos.map((photo) => (
                <m.div
                  key={photo.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.18 } }}
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#dfd6c5] bg-[#efe9dd] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    sizes="(max-width: 640px) 50vw, 25vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-transparent to-stone-950/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                  {photo.caption && (
                    <div className="absolute bottom-0 left-0 right-0 translate-y-1.5 p-2.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="truncate rounded-lg bg-[#fbf9f5]/92 px-2.5 py-1 font-mono text-[10px] text-stone-700 backdrop-blur-sm">
                        {photo.caption}
                      </p>
                    </div>
                  )}

                  {/* Slideshow toggle */}
                  <button
                    type="button"
                    onClick={() => toggleSlideshow(photo)}
                    title={
                      photo.inSlideshow
                        ? "ลบออกจาก Slideshow"
                        : "เพิ่มใน Slideshow"
                    }
                    className={`absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition-all ${
                      photo.inSlideshow
                        ? "bg-amber-700 text-[#fbf9f5] shadow-sm"
                        : "bg-stone-900/65 text-[#f6f2ea] opacity-0 backdrop-blur-sm group-hover:opacity-100"
                    }`}
                  >
                    <svg
                      width="9"
                      height="9"
                      viewBox="0 0 24 24"
                      fill={photo.inSlideshow ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="23 7 16 12 23 17 23 7" />
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                    </svg>
                    {photo.inSlideshow ? "Slideshow" : "+ Slide"}
                  </button>

                  {/* Edit pencil */}
                  <button
                    type="button"
                    onClick={() => setEditingPhoto(photo)}
                    className="absolute right-10 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#fbf9f5]/90 text-stone-700 opacity-0 shadow-sm backdrop-blur-sm transition-all hover:bg-[#fbf9f5] group-hover:opacity-100"
                    title="แก้ไข alt / caption"
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-red-600/90 text-white opacity-0 shadow-sm transition-all hover:bg-red-600 group-hover:opacity-100"
                    title="ลบรูปภาพ"
                  >
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </m.div>
              ))}
            </AnimatePresence>
          </div>

          {photos.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#dfd6c5] bg-[#fbf9f5]/70 py-14 text-center text-sm text-stone-400">
              ยังไม่มีรูปภาพ — อัปโหลดหรือเพิ่ม URL ด้านล่าง
            </div>
          )}

          {/* Add photo form */}
          <div className={`${cardCls} p-6`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#ece5d7] pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-amber-800/80">
                  {"// upload_photo"}
                </p>
                <p className="mt-0.5 text-base font-semibold text-stone-900">
                  เพิ่มรูปภาพเข้าแกลเลอรี
                </p>
              </div>
              <div className="flex rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] p-1 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => setGalleryMode("upload")}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    galleryMode === "upload"
                      ? "bg-stone-900 font-medium text-[#f6f2ea]"
                      : "text-stone-500 hover:text-stone-900"
                  }`}
                >
                  อัปโหลดไฟล์
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryMode("url")}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    galleryMode === "url"
                      ? "bg-stone-900 font-medium text-[#f6f2ea]"
                      : "text-stone-500 hover:text-stone-900"
                  }`}
                >
                  Path / URL
                </button>
              </div>
            </div>

            {galleryMode === "upload" ? (
              <form
                onSubmit={addPhotoByUpload}
                className="flex flex-col gap-4"
              >
                <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleGalleryFileChange}
                />
                <button
                  type="button"
                  onClick={() => galleryFileRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed py-9 transition-colors ${
                    galleryFile
                      ? "border-amber-800/40 bg-[#efe9dd]/60"
                      : "border-[#dfd6c5] bg-[#f6f2ea]/70 hover:border-stone-400 hover:bg-[#efe9dd]/50"
                  }`}
                >
                  {galleryPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={galleryPreview}
                      alt="preview"
                      className="h-24 w-24 rounded-xl border border-[#dfd6c5] object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] text-stone-500">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>
                  )}
                  <p className="text-sm font-medium text-stone-700">
                    {galleryFile
                      ? galleryFile.name
                      : "คลิกเพื่อเลือกรูปภาพจากเครื่อง"}
                  </p>
                  <p className="font-mono text-[11px] text-stone-400">
                    {isDetectingLocation
                      ? "กำลังตรวจจับสถานที่จาก EXIF GPS..."
                      : "รองรับการอ่านพิกัด EXIF เพื่อตั้ง Caption อัตโนมัติ"}
                  </p>
                </button>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Alt Text</label>
                    <input
                      value={galleryAlt}
                      onChange={(e) => setGalleryAlt(e.target.value)}
                      placeholder="Description of photo"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-stone-600">
                      Caption
                      {isDetectingLocation && (
                        <span className="font-mono text-[10px] text-amber-800">
                          ตรวจจับ GPS...
                        </span>
                      )}
                    </label>
                    <input
                      value={galleryCaption}
                      onChange={(e) => setGalleryCaption(e.target.value)}
                      placeholder="Tokyo · Japan (auto-detect จาก EXIF)"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isPending || !galleryFile}
                    className={primaryBtnCls}
                  >
                    {isPending ? "กำลังอัปโหลด..." : "อัปโหลดและเพิ่มรูป"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={addPhotoByUrl} className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>
                      Image Path <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="src"
                      required
                      placeholder="/me/photo.jpg"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Alt Text</label>
                    <input
                      name="alt"
                      placeholder="Description of photo"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Caption</label>
                    <input
                      name="caption"
                      placeholder="Tokyo · Japan"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isPending}
                    className={primaryBtnCls}
                  >
                    เพิ่มรูปภาพ
                  </button>
                </div>
              </form>
            )}
          </div>
        </m.div>
      )}
    </div>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────── */

function SkillGroupCard({
  group,
  onAddSkill,
  onRemoveSkill,
  onRemoveCategory,
}: {
  group: SkillGroup;
  onAddSkill: (skill: string) => void;
  onRemoveSkill: (skill: string) => void;
  onRemoveCategory: () => void;
}) {
  const [input, setInput] = useState("");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    onAddSkill(input);
    setInput("");
  }

  return (
    <div className={`${cardCls} p-5`}>
      <div className="mb-4 flex items-center justify-between border-b border-[#ece5d7] pb-3">
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-900">
            {group.category}
          </p>
          <span className="rounded-md bg-[#efe9dd] px-1.5 py-0.5 font-mono text-[10px] text-stone-500">
            {group.items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onRemoveCategory}
          className="rounded-lg px-2.5 py-1 font-mono text-[11px] text-red-500 transition-colors hover:bg-red-50 hover:text-red-700"
        >
          ลบหมวดหมู่
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {group.items.map((item) => (
            <m.span
              key={item}
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.14 } }}
              className="group inline-flex items-center gap-1.5 rounded-lg border border-[#e5decb] bg-[#f6f2ea] px-2.5 py-1 font-mono text-xs text-stone-700"
            >
              {item}
              <button
                type="button"
                onClick={() => onRemoveSkill(item)}
                aria-label={`ลบ ${item}`}
                className="flex h-4 w-4 items-center justify-center rounded-full bg-[#dfd6c5] text-stone-600 transition-colors hover:bg-red-500 hover:text-white"
              >
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </m.span>
          ))}
        </AnimatePresence>
        {group.items.length === 0 && (
          <span className="text-xs text-stone-400">ยังไม่มี skill ในหมวดนี้</span>
        )}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="เพิ่ม skill เช่น Next.js, Docker..."
          className={`${inputCls} flex-1`}
        />
        <button type="submit" className={primaryBtnCls}>
          เพิ่ม
        </button>
      </form>
    </div>
  );
}

function AddCategoryForm({ onAdd }: { onAdd: (name: string) => void }) {
  const [input, setInput] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onAdd(input);
    setInput("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-[#cbbba3] bg-[#fbf9f5]/70 p-5 sm:flex-row sm:items-center"
    >
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="ชื่อหมวดหมู่ใหม่ (เช่น Mobile, DevOps, AI)"
        className={`${inputCls} flex-1 bg-[#fbf9f5]`}
      />
      <button type="submit" className={`${primaryBtnCls} shrink-0`}>
        + เพิ่มหมวดหมู่
      </button>
    </form>
  );
}
