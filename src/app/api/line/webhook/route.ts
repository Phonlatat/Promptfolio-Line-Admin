import { db } from "@/lib/db";
import { isHighDemandError, isQuotaError } from "@/lib/gemini";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";
import {
  downloadLineContent,
  getAllowedAdminUserIds,
  isAllowedLineAdmin,
  replyLineMessage,
  showLineLoading,
  verifyLineSignature,
} from "@/lib/line/client";
import {
  analyzePhotoWithGemini,
  runLineAdminAgent,
} from "@/lib/line/ai";
import {
  cancelPendingAction,
  createPendingAction,
  executePendingAction,
  extractExifHint,
  getActivePendingAction,
  quickTogglePhotoSlideshow,
  quickToggleProjectFeatured,
  setEditFocus,
  uploadLinePhotoToSupabase,
} from "@/lib/line/executor";
import {
  buildAboutOverviewMessage,
  buildBlocksCarouselMessage,
  buildHelpMessage,
  buildPendingFlexMessage,
  buildPhotosCarouselMessage,
  buildProjectsCarouselMessage,
} from "@/lib/line/flex";
import type {
  BlockDeletePayload,
  ExperienceDeletePayload,
  FocusEntityType,
  LineWebhookBody,
  LineWebhookEvent,
  PhotoDeletePayload,
  PhotoDraftPayload,
  ProjectDeletePayload,
} from "@/lib/line/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET() {
  return Response.json({
    ok: true,
    service: "promptfolio-line-webhook",
    version: "2.0-full-cms-tools",
    configured: {
      lineChannelSecret: Boolean(process.env.LINE_CHANNEL_SECRET?.trim()),
      lineChannelAccessToken: Boolean(
        process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim()
      ),
      lineAdminUserId: getAllowedAdminUserIds().length > 0,
      geminiApiKey: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()),
      supabaseStorage: Boolean(
        process.env.SUPABASE_URL?.trim() &&
          process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
      ),
    },
  });
}

async function handleTextMessage(event: LineWebhookEvent) {
  const replyToken = event.replyToken;
  const userId = event.source?.userId;
  const rawText = event.message?.text?.trim() ?? "";

  if (!replyToken || !userId || !rawText) return;

  // Onboarding helper: allow checking LINE userId even before LINE_ADMIN_USER_ID is set
  const lower = rawText.toLowerCase();
  if (lower === "/id" || lower === "whoami" || lower === "myid") {
    const allowed = getAllowedAdminUserIds();
    const isAdmin = allowed.includes(userId);
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `🆔 LINE User ID ของคุณคือ:\n${userId}`,
          "",
          isAdmin
            ? "✅ บัญชีนี้ได้รับสิทธิ์ Admin แล้ว"
            : "นำค่านี้ไปใส่ในตัวแปร LINE_ADMIN_USER_ID บน Vercel และ .env.local เพื่อเปิดใช้งานครับ",
        ].join("\n"),
      },
    ]);
    return;
  }

  if (!isAllowedLineAdmin(userId)) {
    const hasAdmins = getAllowedAdminUserIds().length > 0;
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: hasAdmins
          ? "⛔ ขออภัย บัญชีนี้ไม่มีสิทธิ์สั่งงาน Admin Bot ครับ"
          : "⚙️ ยังไม่ได้ตั้งค่า LINE_ADMIN_USER_ID ครับ\nพิมพ์ /id เพื่อดู User ID ของคุณแล้วนำไปใส่ใน Environment Variables",
      },
    ]);
    return;
  }

  // Fast instant shortcuts + AI agent all wrapped safely in try/catch
  try {
    if (lower === "/help" || lower === "help" || lower === "คำสั่ง") {
      await replyLineMessage(replyToken, [buildHelpMessage()]);
      return;
    }

    if (
      lower === "/projects" ||
      lower === "ดูโปรเจกต์" ||
      lower === "ดูโปรเจกต์ทั้งหมด" ||
      lower === "ดูโปรเจค" ||
      lower === "ดูโปรเจคทั้งหมด"
    ) {
      const fullProjects = await db.project.findMany({
        orderBy: { createdAt: "desc" },
      });
      await replyLineMessage(replyToken, [
        buildProjectsCarouselMessage(fullProjects),
      ]);
      return;
    }

    if (
      lower === "/blocks" ||
      lower === "ดูโน้ต" ||
      lower === "ดูโน้ตล่าสุด" ||
      lower === "ดู blocks"
    ) {
      const fullBlocks = await db.block.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      });
      await replyLineMessage(replyToken, [
        buildBlocksCarouselMessage(fullBlocks),
      ]);
      return;
    }

    if (
      lower === "/photos" ||
      lower === "ดูรูป" ||
      lower === "ดูรูปทั้งหมด" ||
      lower === "ดูรูปในแกลเลอรี" ||
      lower === "ดูแกลเลอรี"
    ) {
      const fullPhotos = await db.photo.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      });
      await replyLineMessage(replyToken, [
        buildPhotosCarouselMessage(fullPhotos),
      ]);
      return;
    }

    if (
      lower === "/about" ||
      lower === "ดูโปรไฟล์" ||
      lower === "ดูหน้า about" ||
      lower === "ดูข้อมูลหน้า about"
    ) {
      const [profile, skills, experience] = await Promise.all([
        db.profile.findUnique({ where: { id: "singleton" } }),
        db.skillGroup.findMany({ orderBy: { createdAt: "asc" } }),
        db.experience.findMany({ orderBy: { order: "asc" } }),
      ]);
      await replyLineMessage(replyToken, [
        buildAboutOverviewMessage({
          profile: profile ?? PROFILE_DEFAULTS,
          skills,
          experience,
        }),
      ]);
      return;
    }

    await showLineLoading(userId, 25);

    const activePending = await getActivePendingAction(userId);
    const messages = await runLineAdminAgent({
      userId,
      userText: rawText,
      activePending,
    });
    await replyLineMessage(replyToken, messages);
  } catch (err) {
    console.error("[line/webhook] handleTextMessage failed:", err);
    const rawDetail =
      err instanceof Error ? err.message : "Unknown error";
    const isQuota = isQuotaError(err);
    const isHighDemand = isHighDemandError(err);
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: isQuota
          ? "⚠️ โควตา Gemini API (Google AI Studio) เต็มชั่วคราวทุกโมเดลสำรองครับ\n\n• ตรวจสอบโควตา/Billing ได้ที่ https://aistudio.google.com/apikey\n• ระหว่างนี้คำสั่ง /projects /blocks /photos /about และปุ่มกดบนการ์ดยังใช้งานได้ปกติครับ"
          : isHighDemand
            ? "⏳ ตอนนี้เซิร์ฟเวอร์ Gemini มีผู้ใช้งานหนาแน่นชั่วคราวทุกโมเดลสำรองครับ\n\nลองส่งคำสั่งเดิมซ้ำอีกครั้งใน 10-30 วินาที หรือใช้คำสั่ง /projects /blocks /photos /about ได้ทันทีครับ"
            : `⚠️ เกิดข้อผิดพลาดในการประมวลผลคำสั่งครับ\n\nรายละเอียด: ${rawDetail.slice(0, 220)}`,
      },
    ]).catch(() => {});
  }
}

async function handleImageMessage(event: LineWebhookEvent) {
  const replyToken = event.replyToken;
  const userId = event.source?.userId;
  const messageId = event.message?.id;

  if (!replyToken || !userId || !messageId) return;

  if (!isAllowedLineAdmin(userId)) {
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: "⛔ บัญชีนี้ไม่มีสิทธิ์อัปโหลดรูปครับ (พิมพ์ /id เพื่อตั้งค่า Admin)",
      },
    ]);
    return;
  }

  await showLineLoading(userId, 25);

  try {
    const { buffer, contentType } = await downloadLineContent(messageId);
    const [exifHint, uploaded] = await Promise.all([
      extractExifHint(buffer),
      uploadLinePhotoToSupabase(buffer, contentType),
    ]);

    const meta = await analyzePhotoWithGemini({
      buffer,
      contentType,
      exifHint,
    });

    const payload: PhotoDraftPayload = {
      src: uploaded.src,
      storageFilename: uploaded.storageFilename,
      alt: meta.alt,
      caption: meta.caption,
      inSlideshow: false,
    };

    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "create_photo",
      summary: `Photo: ${payload.caption}`,
      payload,
    });

    await replyLineMessage(replyToken, [
      buildPendingFlexMessage(pending.id, "create_photo", payload),
    ]);
  } catch (err) {
    console.error("[line/webhook] handleImageMessage failed:", err);
    const detail =
      err instanceof Error ? err.message.slice(0, 180) : "Unknown error";
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: `⚠️ อัปโหลดรูปไม่สำเร็จครับ\n\nรายละเอียด: ${detail}`,
      },
    ]).catch(() => {});
  }
}

async function handleFocusPostback(params: {
  replyToken: string;
  userId: string;
  entity: FocusEntityType;
  entityId: string;
}) {
  const { replyToken, userId, entity, entityId } = params;

  if (entity === "project") {
    const p = await db.project.findUnique({ where: { id: entityId } });
    if (!p) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบโปรเจกต์นี้ในฐานข้อมูลแล้วครับ" },
      ]);
      return;
    }
    await setEditFocus({
      lineUserId: userId,
      entity: "project",
      entityId: p.id,
      label: p.title,
    });
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `✏️ กำลังแก้ไขโปรเจกต์: ${p.title}`,
          "",
          `• Status: ${p.status} ${p.featured ? "⭐ Featured" : ""}`,
          `• Tags: ${p.tags.join(", ") || "-"}`,
          `• คำอธิบาย: ${p.description}`,
          p.liveUrl ? `• Live: ${p.liveUrl}` : null,
          p.githubUrl ? `• GitHub: ${p.githubUrl}` : null,
          "",
          'พิมพ์สิ่งที่อยากปรับแก้ได้เลยครับ เช่น "เปลี่ยนสถานะเป็น completed", "เพิ่มแท็ก Redis", หรือ "เกลาคำอธิบายให้กระชับขึ้น"',
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ]);
    return;
  }

  if (entity === "block") {
    const b = await db.block.findUnique({ where: { id: entityId } });
    if (!b) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบ Block นี้ในฐานข้อมูลแล้วครับ" },
      ]);
      return;
    }
    await setEditFocus({
      lineUserId: userId,
      entity: "block",
      entityId: b.id,
      label: b.title,
    });
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `✏️ กำลังแก้ไข Block: [${b.tag}] ${b.title} (${b.date})`,
          "",
          `เนื้อหาปัจจุบัน:\n${b.body}`,
          "",
          'พิมพ์สิ่งที่อยากปรับแก้ได้เลยครับ เช่น "เติมต่อท้ายว่า...", "เปลี่ยน tag เป็น Tutorial", หรือ "เกลาเนื้อหาให้อ่านง่ายขึ้น"',
        ].join("\n"),
      },
    ]);
    return;
  }

  if (entity === "photo") {
    const ph = await db.photo.findUnique({ where: { id: entityId } });
    if (!ph) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบรูปภาพนี้ในฐานข้อมูลแล้วครับ" },
      ]);
      return;
    }
    await setEditFocus({
      lineUserId: userId,
      entity: "photo",
      entityId: ph.id,
      label: ph.caption || "Photo",
    });
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `✏️ กำลังแก้ไขรูปภาพ: ${ph.caption || "(ไม่มี Caption)"}`,
          `• Alt Text: ${ph.alt || "-"}`,
          `• Slideshow: ${ph.inSlideshow ? "เปิดอยู่" : "ปิดอยู่"}`,
          "",
          'พิมพ์สิ่งที่อยากแก้ได้เลยครับ เช่น "เปลี่ยนแคปชันเป็น Shibuya · Japan" หรือ "เปิด Slideshow"',
        ].join("\n"),
      },
    ]);
    return;
  }

  if (entity === "profile") {
    const prof =
      (await db.profile.findUnique({ where: { id: "singleton" } })) ??
      PROFILE_DEFAULTS;
    await setEditFocus({
      lineUserId: userId,
      entity: "profile",
      entityId: "singleton",
      label: prof.name,
    });
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `✏️ กำลังแก้ไขข้อมูล Profile หน้า About`,
          "",
          `• Name: ${prof.name}`,
          `• Title: ${prof.title}`,
          `• Bio: ${prof.description}`,
          `• University: ${prof.university}`,
          `• Degree: ${prof.degree}`,
          `• Location: ${prof.location}`,
          "",
          'พิมพ์สิ่งที่อยากปรับได้เลยครับ เช่น "แก้ Bio เพิ่มว่าเชี่ยวชาญ AI Agent" หรือ "เปลี่ยน Location เป็น Bangkok, Thailand"',
        ].join("\n"),
      },
    ]);
    return;
  }

  if (entity === "skill_group") {
    const groups = await db.skillGroup.findMany({
      orderBy: { createdAt: "asc" },
    });
    await setEditFocus({
      lineUserId: userId,
      entity: "skill_group",
      entityId: "all",
      label: "Skills",
    });
    const listStr =
      groups.length > 0
        ? groups.map((g) => `• ${g.category}: ${g.items.join(", ")}`).join("\n")
        : "(ยังไม่มีหมวดหมู่)";
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          "✏️ กำลังแก้ไข Skills หน้า About",
          "",
          listStr,
          "",
          'พิมพ์สั่งได้เลยครับ เช่น "เพิ่ม Docker ในหมวด DevOps", "ลบ PHP ออกจากหมวด Backend", หรือ "สร้างหมวด AI ใส่ Gemini, AI SDK"',
        ].join("\n"),
      },
    ]);
    return;
  }

  if (entity === "experience") {
    const exp = await db.experience.findUnique({ where: { id: entityId } });
    if (!exp) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบข้อมูล Experience นี้แล้วครับ" },
      ]);
      return;
    }
    await setEditFocus({
      lineUserId: userId,
      entity: "experience",
      entityId: exp.id,
      label: `${exp.role} (${exp.year})`,
    });
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: [
          `✏️ กำลังแก้ไข Experience: ${exp.role} (${exp.year})`,
          `• บริษัท / สถาบัน: ${exp.company || "-"}`,
          `• คำอธิบาย: ${exp.desc || "-"}`,
          "",
          'พิมพ์สิ่งที่อยากปรับแก้ได้เลยครับ เช่น "แก้ปีเป็น 2025 - Present" หรือ "แก้คำอธิบายเป็น..."',
        ].join("\n"),
      },
    ]);
  }
}

async function handleAskDeletePostback(params: {
  replyToken: string;
  userId: string;
  entity: string;
  entityId: string;
}) {
  const { replyToken, userId, entity, entityId } = params;

  if (entity === "project") {
    const p = await db.project.findUnique({ where: { id: entityId } });
    if (!p) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบโปรเจกต์นี้แล้วครับ" },
      ]);
      return;
    }
    const payload: ProjectDeletePayload = {
      projectId: p.id,
      title: p.title,
      status: p.status,
      tags: p.tags,
      descriptionPreview: p.description.slice(0, 180),
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_project",
      summary: `Delete Project: ${p.title}`,
      payload,
    });
    await replyLineMessage(replyToken, [
      buildPendingFlexMessage(pending.id, "delete_project", payload),
    ]);
    return;
  }

  if (entity === "block") {
    const b = await db.block.findUnique({ where: { id: entityId } });
    if (!b) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบ Block นี้แล้วครับ" },
      ]);
      return;
    }
    const payload: BlockDeletePayload = {
      blockId: b.id,
      title: b.title,
      tag: b.tag,
      date: b.date,
      bodyPreview: b.body.slice(0, 180),
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_block",
      summary: `Delete Block: ${b.title}`,
      payload,
    });
    await replyLineMessage(replyToken, [
      buildPendingFlexMessage(pending.id, "delete_block", payload),
    ]);
    return;
  }

  if (entity === "photo") {
    const ph = await db.photo.findUnique({ where: { id: entityId } });
    if (!ph) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบรูปภาพนี้แล้วครับ" },
      ]);
      return;
    }
    const payload: PhotoDeletePayload = {
      photoId: ph.id,
      src: ph.src,
      caption: ph.caption,
      alt: ph.alt,
      inSlideshow: ph.inSlideshow,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_photo",
      summary: `Delete Photo: ${ph.caption || "Photo"}`,
      payload,
    });
    await replyLineMessage(replyToken, [
      buildPendingFlexMessage(pending.id, "delete_photo", payload),
    ]);
    return;
  }

  if (entity === "experience") {
    const exp = await db.experience.findUnique({ where: { id: entityId } });
    if (!exp) {
      await replyLineMessage(replyToken, [
        { type: "text", text: "ไม่พบ Experience นี้แล้วครับ" },
      ]);
      return;
    }
    const payload: ExperienceDeletePayload = {
      experienceId: exp.id,
      year: exp.year,
      role: exp.role,
      company: exp.company,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_experience",
      summary: `Delete Experience: ${exp.role}`,
      payload,
    });
    await replyLineMessage(replyToken, [
      buildPendingFlexMessage(pending.id, "delete_experience", payload),
    ]);
  }
}

async function handlePostback(event: LineWebhookEvent) {
  const replyToken = event.replyToken;
  const userId = event.source?.userId;
  const rawData = event.postback?.data ?? "";

  if (!replyToken || !userId || !rawData) return;

  if (!isAllowedLineAdmin(userId)) {
    await replyLineMessage(replyToken, [
      { type: "text", text: "⛔ ไม่มีสิทธิ์ดำเนินการครับ" },
    ]);
    return;
  }

  const params = new URLSearchParams(rawData);
  const action = params.get("action");
  const id = params.get("id");
  const entity = params.get("entity");

  if (!action || !id) return;

  try {
    if (action === "confirm" || action === "confirm_slideshow") {
      const result = await executePendingAction({
        pendingId: id,
        lineUserId: userId,
        forceSlideshow: action === "confirm_slideshow" ? true : undefined,
      });
      await replyLineMessage(replyToken, [
        { type: "text", text: result.message },
      ]);
      return;
    }

    if (action === "cancel") {
      const result = await cancelPendingAction({
        pendingId: id,
        lineUserId: userId,
      });
      await replyLineMessage(replyToken, [
        { type: "text", text: result.message },
      ]);
      return;
    }

    if (action === "focus" && entity) {
      await handleFocusPostback({
        replyToken,
        userId,
        entity: entity as FocusEntityType,
        entityId: id,
      });
      return;
    }

    if (action === "ask_delete" && entity) {
      await handleAskDeletePostback({
        replyToken,
        userId,
        entity,
        entityId: id,
      });
      return;
    }

    if (action === "toggle_featured") {
      const result = await quickToggleProjectFeatured(id);
      await replyLineMessage(replyToken, [
        { type: "text", text: result.message },
      ]);
      return;
    }

    if (action === "toggle_slideshow") {
      const result = await quickTogglePhotoSlideshow(id);
      await replyLineMessage(replyToken, [
        { type: "text", text: result.message },
      ]);
    }
  } catch (err) {
    console.error("[line/webhook] handlePostback failed:", err);
    await replyLineMessage(replyToken, [
      { type: "text", text: "⚠️ เกิดข้อผิดพลาดระหว่างดำเนินการครับ ลองอีกครั้งได้เลย" },
    ]).catch(() => {});
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-line-signature");

  if (!verifyLineSignature(rawBody, signature)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: LineWebhookBody;
  try {
    body = JSON.parse(rawBody) as LineWebhookBody;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const events = body.events ?? [];
  if (events.length === 0) {
    return Response.json({ ok: true });
  }

  console.log(
    `[line/webhook] received ${events.length} event(s):`,
    events.map((e) => `${e.type}:${e.message?.type ?? "-"}`).join(", ")
  );

  const results = await Promise.allSettled(
    events.map(async (event) => {
      if (event.type === "postback") {
        await handlePostback(event);
      } else if (event.type === "message") {
        if (event.message?.type === "text") {
          await handleTextMessage(event);
        } else if (event.message?.type === "image") {
          await handleImageMessage(event);
        }
      }
    })
  );

  for (const r of results) {
    if (r.status === "rejected") {
      console.error("[line/webhook] event handler rejected:", r.reason);
    }
  }

  return Response.json({ ok: true });
}
