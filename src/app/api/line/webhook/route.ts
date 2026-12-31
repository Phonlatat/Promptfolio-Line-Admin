import { db } from "@/lib/db";
import {
  downloadLineContent,
  getAllowedAdminUserIds,
  isAllowedLineAdmin,
  probeLineToken,
  replyLineMessage,
  showLineLoading,
  verifyLineSignature,
} from "@/lib/line/client";
import {
  analyzePhotoWithGemini,
  parseLineCommandWithGemini,
  probeGemini,
} from "@/lib/line/ai";
import {
  cancelPendingAction,
  createPendingAction,
  executePendingAction,
  extractExifHint,
  getActivePendingAction,
  updatePendingActionPayload,
  uploadLinePhotoToSupabase,
} from "@/lib/line/executor";
import {
  buildBlocksListMessage,
  buildHelpMessage,
  buildPendingFlexMessage,
  buildProjectsListMessage,
} from "@/lib/line/flex";
import type {
  BlockDraftPayload,
  LineActionType,
  LineWebhookBody,
  LineWebhookEvent,
  PhotoDraftPayload,
  ProjectDraftPayload,
  ProjectUpdatePayload,
} from "@/lib/line/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const probe = url.searchParams.get("probe") === "1";

  const configured = {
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
  };

  if (!probe) {
    return Response.json({
      ok: true,
      service: "promptfolio-line-webhook",
      configured,
    });
  }

  const [lineToken, pendingTable, gemini] = await Promise.all([
    probeLineToken(),
    db.linePendingAction
      .count()
      .then((count) => ({ ok: true, count }))
      .catch((err) => ({
        ok: false,
        error: err instanceof Error ? err.message : "db error",
      })),
    probeGemini(),
  ]);

  return Response.json({
    ok: true,
    service: "promptfolio-line-webhook",
    configured,
    probe: {
      lineToken,
      pendingTable,
      gemini,
    },
  });
}

async function handleTextMessage(event: LineWebhookEvent) {
  const replyToken = event.replyToken;
  const userId = event.source?.userId;
  const rawText = event.message?.text?.trim() ?? "";

  if (!replyToken || !userId || !rawText) return;

  // Onboarding helper: allow checking your own LINE userId even before LINE_ADMIN_USER_ID is set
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

  // Fast shortcuts without calling Gemini
  if (lower === "/help" || lower === "help" || lower === "คำสั่ง") {
    await replyLineMessage(replyToken, [buildHelpMessage()]);
    return;
  }

  await showLineLoading(userId, 20);

  try {
    const [projects, recentBlocks, activePending] = await Promise.all([
      db.project.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          status: true,
          tags: true,
          featured: true,
        },
      }),
      db.block.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, tag: true, title: true, date: true },
      }),
      getActivePendingAction(userId),
    ]);

    const parsed = await parseLineCommandWithGemini({
      userText: rawText,
      projects,
      recentBlocks,
      activePending,
    });

    if (parsed.intent === "help") {
      await replyLineMessage(replyToken, [buildHelpMessage()]);
      return;
    }

    if (parsed.intent === "list_projects") {
      const fullProjects = await db.project.findMany({
        orderBy: { createdAt: "desc" },
      });
      await replyLineMessage(replyToken, [
        buildProjectsListMessage(fullProjects),
      ]);
      return;
    }

    if (parsed.intent === "list_blocks") {
      const fullBlocks = await db.block.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      });
      await replyLineMessage(replyToken, [buildBlocksListMessage(fullBlocks)]);
      return;
    }

    if (parsed.intent === "create_block" && parsed.blockDraft) {
      const payload: BlockDraftPayload = parsed.blockDraft;
      const pending = await createPendingAction({
        lineUserId: userId,
        actionType: "create_block",
        summary: `Block: ${payload.title}`,
        payload,
      });
      await replyLineMessage(replyToken, [
        buildPendingFlexMessage(pending.id, "create_block", payload),
      ]);
      return;
    }

    if (parsed.intent === "create_project" && parsed.projectDraft) {
      const payload: ProjectDraftPayload = parsed.projectDraft;
      const pending = await createPendingAction({
        lineUserId: userId,
        actionType: "create_project",
        summary: `Project: ${payload.title}`,
        payload,
      });
      await replyLineMessage(replyToken, [
        buildPendingFlexMessage(pending.id, "create_project", payload),
      ]);
      return;
    }

    if (parsed.intent === "update_project" && parsed.projectUpdate) {
      const payload: ProjectUpdatePayload = parsed.projectUpdate;
      const pending = await createPendingAction({
        lineUserId: userId,
        actionType: "update_project",
        summary: `Update Project: ${payload.projectTitle}`,
        payload,
      });
      await replyLineMessage(replyToken, [
        buildPendingFlexMessage(pending.id, "update_project", payload),
      ]);
      return;
    }

    if (parsed.intent === "edit_pending_draft" && activePending) {
      const actionType = activePending.actionType as LineActionType;

      if (actionType === "create_block" && parsed.blockDraft) {
        const updated = await updatePendingActionPayload({
          id: activePending.id,
          summary: `Block: ${parsed.blockDraft.title}`,
          payload: parsed.blockDraft,
        });
        await replyLineMessage(replyToken, [
          buildPendingFlexMessage(updated.id, "create_block", parsed.blockDraft),
        ]);
        return;
      }

      if (actionType === "create_project" && parsed.projectDraft) {
        const updated = await updatePendingActionPayload({
          id: activePending.id,
          summary: `Project: ${parsed.projectDraft.title}`,
          payload: parsed.projectDraft,
        });
        await replyLineMessage(replyToken, [
          buildPendingFlexMessage(
            updated.id,
            "create_project",
            parsed.projectDraft
          ),
        ]);
        return;
      }

      if (actionType === "update_project" && parsed.projectUpdate) {
        const updated = await updatePendingActionPayload({
          id: activePending.id,
          summary: `Update Project: ${parsed.projectUpdate.projectTitle}`,
          payload: parsed.projectUpdate,
        });
        await replyLineMessage(replyToken, [
          buildPendingFlexMessage(
            updated.id,
            "update_project",
            parsed.projectUpdate
          ),
        ]);
        return;
      }

      if (actionType === "create_photo" && parsed.photoDraftUpdate) {
        const current = activePending.payload as unknown as PhotoDraftPayload;
        const merged: PhotoDraftPayload = {
          ...current,
          caption: parsed.photoDraftUpdate.caption ?? current.caption,
          alt: parsed.photoDraftUpdate.alt ?? current.alt,
          inSlideshow:
            typeof parsed.photoDraftUpdate.inSlideshow === "boolean"
              ? parsed.photoDraftUpdate.inSlideshow
              : current.inSlideshow,
        };
        const updated = await updatePendingActionPayload({
          id: activePending.id,
          summary: `Photo: ${merged.caption}`,
          payload: merged,
        });
        await replyLineMessage(replyToken, [
          buildPendingFlexMessage(updated.id, "create_photo", merged),
        ]);
        return;
      }
    }

    await replyLineMessage(replyToken, [
      {
        type: "text",
        text:
          parsed.replyText ||
          "รับทราบครับ พิมพ์ /help เพื่อดูตัวอย่างคำสั่งที่ใช้ได้เลย",
      },
    ]);
  } catch (err) {
    console.error("[line/webhook] handleTextMessage failed:", err);
    const detail =
      err instanceof Error ? err.message.slice(0, 180) : "Unknown error";
    await replyLineMessage(replyToken, [
      {
        type: "text",
        text: `⚠️ เกิดข้อผิดพลาดในการประมวลผลคำสั่งครับ\n\nรายละเอียด: ${detail}`,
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
  const pendingId = params.get("id");

  if (!action || !pendingId) return;

  if (action === "confirm" || action === "confirm_slideshow") {
    const result = await executePendingAction({
      pendingId,
      lineUserId: userId,
      forceSlideshow: action === "confirm_slideshow" ? true : undefined,
    });
    await replyLineMessage(replyToken, [{ type: "text", text: result.message }]);
    return;
  }

  if (action === "cancel") {
    const result = await cancelPendingAction({
      pendingId,
      lineUserId: userId,
    });
    await replyLineMessage(replyToken, [{ type: "text", text: result.message }]);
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
    // LINE Webhook "Verify" button sends { events: [] }
    return Response.json({ ok: true });
  }

  console.log(
    `[line/webhook] received ${events.length} event(s):`,
    events.map((e) => `${e.type}:${e.message?.type ?? "-"}`).join(", ")
  );

  // Process all events synchronously before returning 200 OK so Vercel serverless
  // never terminates before LINE Reply API / revalidateTag completes.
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
