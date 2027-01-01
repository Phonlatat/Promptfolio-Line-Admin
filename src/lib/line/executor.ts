import { revalidatePath, revalidateTag } from "next/cache";
import exifr from "exifr";
import { db } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/queries";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";
import type {
  BlockDeletePayload,
  BlockDraftPayload,
  BlockUpdatePayload,
  EditFocusPayload,
  ExperienceDeletePayload,
  ExperienceDraftPayload,
  ExperienceUpdatePayload,
  FocusEntityType,
  LineActionType,
  PendingPayload,
  PhotoDeletePayload,
  PhotoDraftPayload,
  PhotoUpdatePayload,
  ProfileUpdatePayload,
  ProjectDeletePayload,
  ProjectDraftPayload,
  ProjectUpdatePayload,
  SkillUpdatePayload,
} from "./types";

const GALLERY_BUCKET = "gallery";
const PENDING_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  return url.replace(/\/+$/, "");
}

function formatSiteLink(path: string): string {
  const base = getSiteUrl();
  return base ? `\n🔗 ${base}${path}` : "";
}

function extensionFromContentType(contentType: string): string {
  const lower = contentType.toLowerCase();
  if (lower.includes("png")) return "png";
  if (lower.includes("webp")) return "webp";
  if (lower.includes("avif")) return "avif";
  if (lower.includes("gif")) return "gif";
  return "jpg";
}

function extractStorageFilename(src: string): string | null {
  const marker = `/object/public/${GALLERY_BUCKET}/`;
  const parts = src.split(marker);
  return parts[1] ? parts[1] : null;
}

export async function extractExifHint(
  buffer: Buffer
): Promise<string | undefined> {
  try {
    const parsed = await exifr.parse(buffer, {
      gps: true,
      pick: ["DateTimeOriginal", "CreateDate", "Make", "Model"],
    });
    if (!parsed) return undefined;

    const parts: string[] = [];
    const dt = parsed.DateTimeOriginal || parsed.CreateDate;
    if (dt instanceof Date && !Number.isNaN(dt.getTime())) {
      parts.push(
        new Intl.DateTimeFormat("en-US", {
          month: "short",
          year: "numeric",
        }).format(dt)
      );
    }
    if (
      typeof parsed.latitude === "number" &&
      typeof parsed.longitude === "number"
    ) {
      parts.push(
        `GPS (${parsed.latitude.toFixed(3)}, ${parsed.longitude.toFixed(3)})`
      );
    }
    return parts.length > 0 ? parts.join(" · ") : undefined;
  } catch {
    return undefined;
  }
}

export async function uploadLinePhotoToSupabase(
  buffer: Buffer,
  contentType: string
): Promise<{ src: string; storageFilename: string }> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured"
    );
  }

  const ext = extensionFromContentType(contentType);
  const storageFilename = `line-${Date.now()}.${ext}`;

  const res = await fetch(
    `${supabaseUrl}/storage/v1/object/${GALLERY_BUCKET}/${storageFilename}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": contentType || "image/jpeg",
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase upload failed (${res.status}): ${text}`);
  }

  return {
    src: `${supabaseUrl}/storage/v1/object/public/${GALLERY_BUCKET}/${storageFilename}`,
    storageFilename,
  };
}

export async function deleteSupabasePhotoFile(filename: string): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey || !filename) return;

  try {
    await fetch(
      `${supabaseUrl}/storage/v1/object/${GALLERY_BUCKET}/${filename}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${serviceKey}` },
      }
    );
  } catch (err) {
    console.warn("[line/executor] Failed to cleanup Supabase photo:", err);
  }
}

/* ── Pending Action & Edit Focus State ──────────────────────────────── */

export async function createPendingAction(params: {
  lineUserId: string;
  actionType: LineActionType;
  summary: string;
  payload: PendingPayload;
}) {
  // Supersede any stale edit_focus records when creating a concrete draft
  if (params.actionType !== "edit_focus") {
    await db.linePendingAction
      .updateMany({
        where: {
          lineUserId: params.lineUserId,
          actionType: "edit_focus",
          status: "pending",
        },
        data: { status: "cancelled" },
      })
      .catch(() => {});
  }

  return db.linePendingAction.create({
    data: {
      lineUserId: params.lineUserId,
      actionType: params.actionType,
      summary: params.summary,
      payload: JSON.parse(JSON.stringify(params.payload)),
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
    },
  });
}

export async function setEditFocus(params: {
  lineUserId: string;
  entity: FocusEntityType;
  entityId: string;
  label: string;
}) {
  await db.linePendingAction
    .updateMany({
      where: {
        lineUserId: params.lineUserId,
        actionType: "edit_focus",
        status: "pending",
      },
      data: { status: "cancelled" },
    })
    .catch(() => {});

  const payload: EditFocusPayload = {
    entity: params.entity,
    entityId: params.entityId,
    label: params.label,
  };

  return db.linePendingAction.create({
    data: {
      lineUserId: params.lineUserId,
      actionType: "edit_focus",
      summary: `Focus ${params.entity}: ${params.label}`,
      payload: JSON.parse(JSON.stringify(payload)),
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
    },
  });
}

export async function getActivePendingAction(lineUserId: string) {
  return db.linePendingAction.findFirst({
    where: {
      lineUserId,
      status: "pending",
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function updatePendingActionPayload(params: {
  id: string;
  summary: string;
  payload: PendingPayload;
}) {
  return db.linePendingAction.update({
    where: { id: params.id },
    data: {
      summary: params.summary,
      payload: JSON.parse(JSON.stringify(params.payload)),
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
    },
  });
}

/* ── Instant Reversible Toggles (Carousel Quick Actions) ────────────── */

export async function quickToggleProjectFeatured(
  projectId: string
): Promise<{ ok: boolean; message: string }> {
  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) {
    return { ok: false, message: "ไม่พบโปรเจกต์นี้ในฐานข้อมูลครับ" };
  }
  const next = !project.featured;
  await db.project.update({
    where: { id: projectId },
    data: { featured: next },
  });
  revalidateTag(CACHE_TAGS.projects, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/admin/projects");
  return {
    ok: true,
    message: next
      ? `⭐ ปักหมุด "${project.title}" เป็น Featured หน้าแรกเรียบร้อยแล้วครับ!${formatSiteLink("/")}`
      : `ยกเลิก Featured ของ "${project.title}" เรียบร้อยแล้วครับ`,
  };
}

export async function quickTogglePhotoSlideshow(
  photoId: string
): Promise<{ ok: boolean; message: string }> {
  const photo = await db.photo.findUnique({ where: { id: photoId } });
  if (!photo) {
    return { ok: false, message: "ไม่พบรูปภาพนี้ในฐานข้อมูลครับ" };
  }
  const next = !photo.inSlideshow;
  await db.photo.update({
    where: { id: photoId },
    data: { inSlideshow: next },
  });
  revalidateTag(CACHE_TAGS.photos, { expire: 0 });
  revalidateTag(CACHE_TAGS.about, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/about");
  return {
    ok: true,
    message: next
      ? `🎞️ เพิ่มรูป "${photo.caption || "Photo"}" เข้า Slideshow หน้าแรกแล้วครับ!${formatSiteLink("/")}`
      : `นำรูป "${photo.caption || "Photo"}" ออกจาก Slideshow หน้าแรกแล้วครับ`,
  };
}

/* ── Revalidation helpers ───────────────────────────────────────────── */

function revalidateProjects(projectId?: string) {
  revalidateTag(CACHE_TAGS.projects, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/projects");
  if (projectId) revalidatePath(`/projects/${projectId}`);
  revalidatePath("/admin/projects");
  revalidatePath("/admin");
}

function revalidateBlocks() {
  revalidateTag(CACHE_TAGS.blocks, { expire: 0 });
  revalidatePath("/blocks");
  revalidatePath("/admin/blocks");
  revalidatePath("/admin");
}

function revalidateAbout() {
  revalidateTag(CACHE_TAGS.about, { expire: 0 });
  revalidateTag(CACHE_TAGS.photos, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/about");
  revalidatePath("/admin");
}

/* ── Execute Confirmed Pending Action ───────────────────────────────── */

export async function executePendingAction(params: {
  pendingId: string;
  lineUserId: string;
  forceSlideshow?: boolean;
}): Promise<{ ok: boolean; message: string }> {
  const existing = await db.linePendingAction.findUnique({
    where: { id: params.pendingId },
  });

  if (!existing || existing.lineUserId !== params.lineUserId) {
    return { ok: false, message: "ไม่พบรายการ Draft นี้ครับ" };
  }

  if (existing.status === "confirmed") {
    return { ok: false, message: "รายการนี้ถูกดำเนินการไปแล้วครับ" };
  }

  if (existing.status === "cancelled") {
    return { ok: false, message: "รายการนี้ถูกยกเลิกไปแล้วครับ" };
  }

  const now = new Date();
  if (existing.expiresAt <= now) {
    await db.linePendingAction.update({
      where: { id: existing.id },
      data: { status: "expired" },
    });
    if (existing.actionType === "create_photo") {
      const p = existing.payload as unknown as PhotoDraftPayload;
      if (p.storageFilename) {
        await deleteSupabasePhotoFile(p.storageFilename);
      }
    }
    return {
      ok: false,
      message: "Draft นี้หมดอายุแล้วครับ (เกิน 30 นาที) ส่งคำสั่งใหม่ได้เลย",
    };
  }

  // Atomic claim so double-tapping Confirm never executes twice
  const claimed = await db.linePendingAction.updateMany({
    where: {
      id: existing.id,
      lineUserId: params.lineUserId,
      status: "pending",
    },
    data: { status: "confirmed" },
  });

  if (claimed.count === 0) {
    return { ok: false, message: "รายการนี้ถูกดำเนินการไปแล้วครับ" };
  }

  try {
    const actionType = existing.actionType as LineActionType;

    /* ── Blocks ── */
    if (actionType === "create_block") {
      const p = existing.payload as unknown as BlockDraftPayload;
      const created = await db.block.create({
        data: { tag: p.tag, date: p.date, title: p.title, body: p.body },
      });
      revalidateBlocks();
      return {
        ok: true,
        message: `✅ เผยแพร่ Block ใหม่เรียบร้อย!\n\n[${created.tag}] ${created.title}${formatSiteLink("/blocks")}`,
      };
    }

    if (actionType === "update_block") {
      const p = existing.payload as unknown as BlockUpdatePayload;
      const data: Record<string, unknown> = {};
      if (p.tag) data.tag = p.tag;
      if (p.date) data.date = p.date;
      if (p.title) data.title = p.title;
      if (p.body) data.body = p.body;
      const updated = await db.block.update({
        where: { id: p.blockId },
        data,
      });
      revalidateBlocks();
      return {
        ok: true,
        message: `✅ อัปเดต Block "[${updated.tag}] ${updated.title}" เรียบร้อย!${formatSiteLink("/blocks")}`,
      };
    }

    if (actionType === "delete_block") {
      const p = existing.payload as unknown as BlockDeletePayload;
      await db.block.delete({ where: { id: p.blockId } });
      revalidateBlocks();
      return {
        ok: true,
        message: `🗑️ ลบ Block "${p.title}" เรียบร้อยแล้วครับ`,
      };
    }

    /* ── Projects ── */
    if (actionType === "create_project") {
      const p = existing.payload as unknown as ProjectDraftPayload;
      const created = await db.project.create({
        data: {
          title: p.title,
          description: p.description,
          longDescription: p.longDescription ?? null,
          status: p.status,
          tags: p.tags,
          startDate: p.startDate,
          endDate: p.endDate ?? null,
          featured: p.featured,
          githubUrl: p.githubUrl ?? null,
          liveUrl: p.liveUrl ?? null,
          demoUrl: p.demoUrl ?? null,
        },
      });
      revalidateProjects(created.id);
      return {
        ok: true,
        message: `✅ เพิ่มโปรเจกต์ "${created.title}" ขึ้นเว็บเรียบร้อย!${formatSiteLink(`/projects/${created.id}`)}`,
      };
    }

    if (actionType === "update_project") {
      const p = existing.payload as unknown as ProjectUpdatePayload;
      const data: Record<string, unknown> = {};
      if (p.title) data.title = p.title;
      if (p.description) data.description = p.description;
      if (p.longDescription !== undefined && p.longDescription !== null)
        data.longDescription = p.longDescription;
      if (p.status) data.status = p.status;
      if (Array.isArray(p.tags)) data.tags = p.tags;
      if (p.startDate) data.startDate = p.startDate;
      if (p.clearEndDate) data.endDate = null;
      else if (p.endDate !== undefined && p.endDate !== null)
        data.endDate = p.endDate;
      if (typeof p.featured === "boolean") data.featured = p.featured;
      if (p.clearGithubUrl) data.githubUrl = null;
      else if (p.githubUrl !== undefined && p.githubUrl !== null)
        data.githubUrl = p.githubUrl;
      if (p.clearLiveUrl) data.liveUrl = null;
      else if (p.liveUrl !== undefined && p.liveUrl !== null)
        data.liveUrl = p.liveUrl;
      if (p.clearDemoUrl) data.demoUrl = null;
      else if (p.demoUrl !== undefined && p.demoUrl !== null)
        data.demoUrl = p.demoUrl;

      const updated = await db.project.update({
        where: { id: p.projectId },
        data,
      });
      revalidateProjects(updated.id);
      return {
        ok: true,
        message: `✅ อัปเดตโปรเจกต์ "${updated.title}" เรียบร้อย! (status: ${updated.status})${formatSiteLink(`/projects/${updated.id}`)}`,
      };
    }

    if (actionType === "delete_project") {
      const p = existing.payload as unknown as ProjectDeletePayload;
      await db.project.delete({ where: { id: p.projectId } });
      revalidateProjects();
      return {
        ok: true,
        message: `🗑️ ลบโปรเจกต์ "${p.title}" ออกจากเว็บไซต์เรียบร้อยแล้วครับ`,
      };
    }

    /* ── Profile ── */
    if (actionType === "update_profile") {
      const p = existing.payload as unknown as ProfileUpdatePayload;
      const current = await db.profile.findUnique({
        where: { id: "singleton" },
      });
      const merged = {
        mainPhoto: current?.mainPhoto ?? PROFILE_DEFAULTS.mainPhoto,
        photoCaption:
          p.photoCaption ?? current?.photoCaption ?? PROFILE_DEFAULTS.photoCaption,
        name: p.name ?? current?.name ?? PROFILE_DEFAULTS.name,
        title: p.title ?? current?.title ?? PROFILE_DEFAULTS.title,
        description:
          p.description ?? current?.description ?? PROFILE_DEFAULTS.description,
        university:
          p.university ?? current?.university ?? PROFILE_DEFAULTS.university,
        degree: p.degree ?? current?.degree ?? PROFILE_DEFAULTS.degree,
        location: p.location ?? current?.location ?? PROFILE_DEFAULTS.location,
      };
      await db.profile.upsert({
        where: { id: "singleton" },
        update: merged,
        create: { id: "singleton", ...merged },
      });
      revalidateAbout();
      return {
        ok: true,
        message: `✅ อัปเดตข้อมูล Profile หน้า About เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    /* ── Skills ── */
    if (actionType === "update_skills") {
      const p = existing.payload as unknown as SkillUpdatePayload;
      if (p.mode === "create_category") {
        await db.skillGroup.create({
          data: { category: p.category, items: p.items },
        });
        revalidateAbout();
        return {
          ok: true,
          message: `✅ เพิ่มหมวดหมู่ Skills "${p.category}" (${p.items.length} รายการ) เรียบร้อย!${formatSiteLink("/about")}`,
        };
      }
      if (p.mode === "delete_category" && p.skillGroupId) {
        await db.skillGroup.delete({ where: { id: p.skillGroupId } });
        revalidateAbout();
        return {
          ok: true,
          message: `🗑️ ลบหมวดหมู่ Skills "${p.category}" เรียบร้อยแล้วครับ`,
        };
      }
      if (p.skillGroupId) {
        await db.skillGroup.update({
          where: { id: p.skillGroupId },
          data: { items: p.items },
        });
        revalidateAbout();
        return {
          ok: true,
          message: `✅ อัปเดต Skills หมวด "${p.category}" เรียบร้อย! (${p.items.join(", ") || "ว่าง"})${formatSiteLink("/about")}`,
        };
      }
      return { ok: false, message: "ไม่พบหมวดหมู่ Skills ที่ต้องการแก้ไขครับ" };
    }

    /* ── Experience ── */
    if (actionType === "create_experience") {
      const p = existing.payload as unknown as ExperienceDraftPayload;
      const count = await db.experience.count();
      const created = await db.experience.create({
        data: {
          year: p.year,
          role: p.role,
          company: p.company,
          desc: p.desc,
          order: count,
        },
      });
      revalidateAbout();
      return {
        ok: true,
        message: `✅ เพิ่มประสบการณ์ "${created.role} (${created.year})" เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    if (actionType === "update_experience") {
      const p = existing.payload as unknown as ExperienceUpdatePayload;
      const data: Record<string, unknown> = {};
      if (p.year) data.year = p.year;
      if (p.role) data.role = p.role;
      if (p.company !== undefined && p.company !== null)
        data.company = p.company;
      if (p.desc !== undefined && p.desc !== null) data.desc = p.desc;

      const updated = await db.experience.update({
        where: { id: p.experienceId },
        data,
      });
      revalidateAbout();
      return {
        ok: true,
        message: `✅ อัปเดตประสบการณ์ "${updated.role} (${updated.year})" เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    if (actionType === "delete_experience") {
      const p = existing.payload as unknown as ExperienceDeletePayload;
      await db.experience.delete({ where: { id: p.experienceId } });
      revalidateAbout();
      return {
        ok: true,
        message: `🗑️ ลบประสบการณ์ "${p.role} (${p.year})" เรียบร้อยแล้วครับ`,
      };
    }

    /* ── Photos ── */
    if (actionType === "create_photo") {
      const p = existing.payload as unknown as PhotoDraftPayload;
      const inSlideshow = params.forceSlideshow ?? p.inSlideshow;
      const count = await db.photo.count();
      const created = await db.photo.create({
        data: {
          src: p.src,
          alt: p.alt,
          caption: p.caption,
          inSlideshow,
          order: count,
        },
      });
      revalidateAbout();
      return {
        ok: true,
        message: `✅ เพิ่มรูป "${created.caption || "New Photo"}" ลง${inSlideshow ? " Gallery + Slideshow หน้าแรก" : " Gallery"} เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    if (actionType === "update_photo") {
      const p = existing.payload as unknown as PhotoUpdatePayload;
      const data: Record<string, unknown> = {};
      if (p.caption !== undefined && p.caption !== null)
        data.caption = p.caption;
      if (p.alt !== undefined && p.alt !== null) data.alt = p.alt;
      if (typeof p.inSlideshow === "boolean") data.inSlideshow = p.inSlideshow;

      const updated = await db.photo.update({
        where: { id: p.photoId },
        data,
      });
      revalidateAbout();
      return {
        ok: true,
        message: `✅ อัปเดตข้อมูลรูป "${updated.caption || "Photo"}" เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    if (actionType === "delete_photo") {
      const p = existing.payload as unknown as PhotoDeletePayload;
      const photo = await db.photo.findUnique({
        where: { id: p.photoId },
        select: { src: true },
      });
      await db.photo.delete({ where: { id: p.photoId } });
      const filename = photo?.src ? extractStorageFilename(photo.src) : null;
      if (filename) {
        await deleteSupabasePhotoFile(filename);
      }
      revalidateAbout();
      return {
        ok: true,
        message: `🗑️ ลบรูป "${p.caption || "Photo"}" ออกจากแกลเลอรีและ Storage เรียบร้อยแล้วครับ`,
      };
    }

    return {
      ok: false,
      message: `ไม่รองรับ action type: ${existing.actionType}`,
    };
  } catch (err) {
    // Roll back status to pending if DB write failed
    await db.linePendingAction
      .update({
        where: { id: existing.id },
        data: { status: "pending" },
      })
      .catch(() => {});
    console.error("[line/executor] executePendingAction error:", err);
    return {
      ok: false,
      message:
        "เกิดข้อผิดพลาดระหว่างบันทึกข้อมูลลงฐานข้อมูลครับ (อาจถูกลบไปแล้วหรือฐานข้อมูลไม่ตอบสนอง)",
    };
  }
}

export async function cancelPendingAction(params: {
  pendingId: string;
  lineUserId: string;
}): Promise<{ ok: boolean; message: string }> {
  const existing = await db.linePendingAction.findUnique({
    where: { id: params.pendingId },
  });

  if (!existing || existing.lineUserId !== params.lineUserId) {
    return { ok: false, message: "ไม่พบรายการ Draft นี้ครับ" };
  }

  if (existing.status !== "pending") {
    return {
      ok: false,
      message: `รายการนี้สถานะเป็น "${existing.status}" แล้วครับ`,
    };
  }

  await db.linePendingAction.update({
    where: { id: existing.id },
    data: { status: "cancelled" },
  });

  if (existing.actionType === "create_photo") {
    const p = existing.payload as unknown as PhotoDraftPayload;
    if (p.storageFilename) {
      await deleteSupabasePhotoFile(p.storageFilename);
    }
  }

  return { ok: true, message: "🗑️ ยกเลิก Draft เรียบร้อยแล้วครับ" };
}
