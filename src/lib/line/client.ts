import crypto from "crypto";
import type { LineMessage } from "./types";

const LINE_API_BASE = "https://api.line.me/v2/bot";
const LINE_DATA_BASE = "https://api-data.line.me/v2/bot";

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

function getAccessToken(): string {
  const token = cleanEnv(process.env.LINE_CHANNEL_ACCESS_TOKEN);
  if (!token) {
    throw new Error("LINE_CHANNEL_ACCESS_TOKEN is not configured");
  }
  return token;
}

export function verifyLineSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = cleanEnv(process.env.LINE_CHANNEL_SECRET);
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("base64");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function getAllowedAdminUserIds(): string[] {
  const raw = cleanEnv(process.env.LINE_ADMIN_USER_ID);
  if (!raw) return [];
  return raw
    .split(",")
    .map((id) => cleanEnv(id))
    .filter(Boolean);
}

export function isAllowedLineAdmin(userId?: string): boolean {
  if (!userId) return false;
  const allowed = getAllowedAdminUserIds();
  if (allowed.length === 0) return false;
  return allowed.includes(userId);
}

export async function showLineLoading(
  chatId: string,
  loadingSeconds = 20
): Promise<void> {
  const token = cleanEnv(process.env.LINE_CHANNEL_ACCESS_TOKEN);
  if (!token || !chatId) return;

  try {
    await fetch(`${LINE_API_BASE}/chat/loading/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        chatId,
        loadingSeconds: Math.min(60, Math.max(5, loadingSeconds)),
      }),
    });
  } catch (err) {
    console.warn("[line] showLineLoading failed:", err);
  }
}

export async function replyLineMessage(
  replyToken: string,
  messages: LineMessage[]
): Promise<void> {
  if (!replyToken || messages.length === 0) return;

  const token = getAccessToken();
  const res = await fetch(`${LINE_API_BASE}/message/reply`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      replyToken,
      messages: messages.slice(0, 5),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`[line] reply failed (${res.status}):`, text);
    throw new Error(`LINE reply failed (${res.status}): ${text}`);
  }
}

export async function pushLineMessage(
  to: string,
  messages: LineMessage[]
): Promise<void> {
  if (!to || messages.length === 0) return;

  const token = getAccessToken();
  const res = await fetch(`${LINE_API_BASE}/message/push`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      to,
      messages: messages.slice(0, 5),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`[line] push failed (${res.status}):`, text);
    throw new Error(`LINE push failed (${res.status}): ${text}`);
  }
}

export async function pushToLineAdmins(
  messages: LineMessage[]
): Promise<{ sent: number; total: number }> {
  const admins = getAllowedAdminUserIds();
  if (admins.length === 0 || messages.length === 0) {
    return { sent: 0, total: admins.length };
  }

  const results = await Promise.allSettled(
    admins.map((adminId) => pushLineMessage(adminId, messages))
  );
  const sent = results.filter((r) => r.status === "fulfilled").length;
  return { sent, total: admins.length };
}

export async function downloadLineContent(
  messageId: string
): Promise<{ buffer: Buffer; contentType: string }> {
  const token = getAccessToken();
  const res = await fetch(`${LINE_DATA_BASE}/message/${messageId}/content`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`LINE download content failed (${res.status}): ${text}`);
  }

  const contentType = res.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
  };
}
