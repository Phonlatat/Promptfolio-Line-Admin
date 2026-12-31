import { revalidatePath, revalidateTag } from "next/cache";
import exifr from "exifr";
import { db } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/queries";
import type {
  BlockDraftPayload,
  LineActionType,
  PhotoDraftPayload,
  ProjectDraftPayload,
  ProjectUpdatePayload,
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

export async function extractExifHint(buffer: Buffer): Promise<string | undefined> {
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
        new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(dt)
      );
    }
    if (typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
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
    throw new Error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured");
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

export async function createPendingAction(params: {
  lineUserId: string;
  actionType: LineActionType;
  summary: string;
  payload:
    | BlockDraftPayload
    | ProjectDraftPayload
    | ProjectUpdatePayload
    | PhotoDraftPayload;
}) {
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
  payload:
    | BlockDraftPayload
    | ProjectDraftPayload
    | ProjectUpdatePayload
    | PhotoDraftPayload;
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
    return { ok: false, message: "รายการนี้ถูกเผยแพร่ไปแล้วครับ" };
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

  // Atomic claim so double-tapping Confirm in LINE never creates duplicate rows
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
    if (existing.actionType === "create_block") {
      const p = existing.payload as unknown as BlockDraftPayload;
      const created = await db.block.create({
        data: {
          tag: p.tag,
          date: p.date,
          title: p.title,
          body: p.body,
        },
      });
      revalidateTag(CACHE_TAGS.blocks, { expire: 0 });
      revalidatePath("/blocks");
      revalidatePath("/admin/blocks");

      return {
        ok: true,
        message: `✅ เผยแพร่ Block ใหม่เรียบร้อย!\n\n[${created.tag}] ${created.title}${formatSiteLink("/blocks")}`,
      };
    }

    if (existing.actionType === "create_project") {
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
      revalidateTag(CACHE_TAGS.projects, { expire: 0 });
      revalidatePath("/");
      revalidatePath("/projects");
      revalidatePath("/admin/projects");

      return {
        ok: true,
        message: `✅ เพิ่มโปรเจกต์ "${created.title}" ขึ้นเว็บเรียบร้อย!${formatSiteLink(`/projects/${created.id}`)}`,
      };
    }

    if (existing.actionType === "update_project") {
      const p = existing.payload as unknown as ProjectUpdatePayload;
      const data: Record<string, unknown> = {};
      if (p.title) data.title = p.title;
      if (p.description) data.description = p.description;
      if (p.longDescription !== undefined && p.longDescription !== null)
        data.longDescription = p.longDescription;
      if (p.status) data.status = p.status;
      if (p.tags && p.tags.length > 0) data.tags = p.tags;
      if (p.startDate) data.startDate = p.startDate;
      if (p.endDate !== undefined && p.endDate !== null) data.endDate = p.endDate;
      if (typeof p.featured === "boolean") data.featured = p.featured;
      if (p.githubUrl !== undefined && p.githubUrl !== null)
        data.githubUrl = p.githubUrl;
      if (p.liveUrl !== undefined && p.liveUrl !== null) data.liveUrl = p.liveUrl;
      if (p.demoUrl !== undefined && p.demoUrl !== null) data.demoUrl = p.demoUrl;

      const updated = await db.project.update({
        where: { id: p.projectId },
        data,
      });
      revalidateTag(CACHE_TAGS.projects, { expire: 0 });
      revalidatePath("/");
      revalidatePath("/projects");
      revalidatePath(`/projects/${updated.id}`);
      revalidatePath("/admin/projects");

      return {
        ok: true,
        message: `✅ อัปเดตโปรเจกต์ "${updated.title}" เรียบร้อย! (status: ${updated.status})${formatSiteLink(`/projects/${updated.id}`)}`,
      };
    }

    if (existing.actionType === "create_photo") {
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
      revalidateTag(CACHE_TAGS.photos, { expire: 0 });
      revalidateTag(CACHE_TAGS.about, { expire: 0 });
      revalidatePath("/");
      revalidatePath("/about");
      revalidatePath("/admin/about");

      return {
        ok: true,
        message: `✅ เพิ่มรูป "${created.caption || "New Photo"}" ลง${inSlideshow ? " Gallery + Slideshow หน้าแรก" : " Gallery"} เรียบร้อย!${formatSiteLink("/about")}`,
      };
    }

    return { ok: false, message: `ไม่รองรับ action type: ${existing.actionType}` };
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
      message: "เกิดข้อผิดพลาดระหว่างบันทึกข้อมูลลงฐานข้อมูลครับ ลองกดยืนยันอีกครั้งได้",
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
    return { ok: false, message: `รายการนี้สถานะเป็น "${existing.status}" แล้วครับ` };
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
