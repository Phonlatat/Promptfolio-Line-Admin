import type { Block, Project } from "@prisma/client";
import type {
  BlockDraftPayload,
  LineActionType,
  LineMessage,
  PhotoDraftPayload,
  ProjectDraftPayload,
  ProjectUpdatePayload,
} from "./types";

const COLORS = {
  bg: "#FAF9F6",
  border: "#E7E5E4",
  ink: "#1C1917",
  muted: "#78716C",
  badgeBg: "#F5F5F4",
  confirm: "#1C1917",
  confirmAlt: "#44403C",
  cancel: "#A8A29E",
};

interface FieldRow {
  label: string;
  value: string;
}

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function fieldBox(row: FieldRow) {
  return {
    type: "box",
    layout: "vertical",
    spacing: "xs",
    margin: "md",
    contents: [
      {
        type: "text",
        text: row.label,
        size: "xs",
        color: COLORS.muted,
        weight: "bold",
      },
      {
        type: "text",
        text: truncate(row.value || "-", 400),
        size: "sm",
        color: COLORS.ink,
        wrap: true,
      },
    ],
  };
}

function buildConfirmCard(params: {
  pendingId: string;
  badge: string;
  title: string;
  fields: FieldRow[];
  heroUrl?: string;
  isPhoto?: boolean;
}): LineMessage {
  const footerContents: Record<string, unknown>[] = params.isPhoto
    ? [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label: "เผยแพร่ลง Gallery",
            data: `action=confirm&id=${params.pendingId}`,
            displayText: "ยืนยันเผยแพร่ลง Gallery",
          },
        },
        {
          type: "button",
          style: "primary",
          color: COLORS.confirmAlt,
          height: "sm",
          action: {
            type: "postback",
            label: "เผยแพร่ + ใส่ Slideshow",
            data: `action=confirm_slideshow&id=${params.pendingId}`,
            displayText: "ยืนยันเผยแพร่ + ใส่ Slideshow",
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "postback",
            label: "ยกเลิก",
            data: `action=cancel&id=${params.pendingId}`,
            displayText: "ยกเลิกรายการนี้",
          },
        },
      ]
    : [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label: "ยืนยันเผยแพร่ขึ้นเว็บ",
            data: `action=confirm&id=${params.pendingId}`,
            displayText: "ยืนยันเผยแพร่",
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "postback",
            label: "ยกเลิก",
            data: `action=cancel&id=${params.pendingId}`,
            displayText: "ยกเลิกรายการนี้",
          },
        },
      ];

  const bubble: Record<string, unknown> = {
    type: "bubble",
    size: "mega",
    styles: {
      header: { backgroundColor: COLORS.bg },
      body: { backgroundColor: "#FFFFFF" },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: params.badge,
          size: "xxs",
          weight: "bold",
          color: COLORS.muted,
        },
        {
          type: "text",
          text: truncate(params.title, 120),
          size: "lg",
          weight: "bold",
          color: COLORS.ink,
          wrap: true,
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      contents: [
        ...params.fields.map(fieldBox),
        {
          type: "separator",
          margin: "lg",
          color: COLORS.border,
        },
        {
          type: "text",
          text: "พิมพ์แก้ไขเพิ่มเติมได้ทันที หรือกดยืนยันภายใน 30 นาที",
          size: "xxs",
          color: COLORS.muted,
          margin: "md",
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: footerContents,
    },
  };

  if (params.heroUrl) {
    bubble.hero = {
      type: "image",
      url: params.heroUrl,
      size: "full",
      aspectRatio: "4:3",
      aspectMode: "cover",
    };
  }

  return {
    type: "flex",
    altText: `${params.badge}: ${truncate(params.title, 80)}`,
    contents: bubble,
  };
}

export function buildPendingFlexMessage(
  pendingId: string,
  actionType: LineActionType,
  payload:
    | BlockDraftPayload
    | ProjectDraftPayload
    | ProjectUpdatePayload
    | PhotoDraftPayload
): LineMessage {
  if (actionType === "create_block") {
    const p = payload as BlockDraftPayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · NEW BLOCK",
      title: p.title,
      fields: [
        { label: "Tag / Date", value: `${p.tag} · ${p.date}` },
        { label: "เนื้อหา", value: p.body },
      ],
    });
  }

  if (actionType === "create_project") {
    const p = payload as ProjectDraftPayload;
    const fields: FieldRow[] = [
      { label: "คำอธิบาย", value: p.description },
      {
        label: "Status / Featured",
        value: `${p.status} · ${p.featured ? "Featured" : "Normal"} · เริ่ม ${p.startDate}`,
      },
      { label: "Tech Stack", value: p.tags.join(", ") || "-" },
    ];
    if (p.longDescription) {
      fields.push({ label: "รายละเอียดเพิ่มเติม", value: p.longDescription });
    }
    const links = [
      p.githubUrl ? `GitHub: ${p.githubUrl}` : null,
      p.liveUrl ? `Live: ${p.liveUrl}` : null,
      p.demoUrl ? `Demo: ${p.demoUrl}` : null,
    ].filter(Boolean);
    if (links.length > 0) {
      fields.push({ label: "Links", value: links.join("\n") });
    }

    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · NEW PROJECT",
      title: p.title,
      fields,
    });
  }

  if (actionType === "update_project") {
    const p = payload as ProjectUpdatePayload;
    const changes: FieldRow[] = [];
    if (p.title) changes.push({ label: "ชื่อใหม่", value: p.title });
    if (p.status) changes.push({ label: "Status ใหม่", value: p.status });
    if (p.description) changes.push({ label: "คำอธิบายใหม่", value: p.description });
    if (p.longDescription)
      changes.push({ label: "รายละเอียดเพิ่มเติม", value: p.longDescription });
    if (p.tags && p.tags.length > 0)
      changes.push({ label: "Tech Stack", value: p.tags.join(", ") });
    if (typeof p.featured === "boolean")
      changes.push({ label: "Featured", value: p.featured ? "Yes" : "No" });
    if (p.endDate) changes.push({ label: "End Date", value: p.endDate });
    if (p.githubUrl) changes.push({ label: "GitHub URL", value: p.githubUrl });
    if (p.liveUrl) changes.push({ label: "Live URL", value: p.liveUrl });
    if (p.demoUrl) changes.push({ label: "Demo URL", value: p.demoUrl });

    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE PROJECT",
      title: p.projectTitle,
      fields:
        changes.length > 0
          ? changes
          : [{ label: "การเปลี่ยนแปลง", value: "อัปเดตข้อมูลโปรเจกต์" }],
    });
  }

  const p = payload as PhotoDraftPayload;
  return buildConfirmCard({
    pendingId,
    badge: "DRAFT · NEW PHOTO",
    title: p.caption || "New Gallery Photo",
    heroUrl: p.src,
    isPhoto: true,
    fields: [
      { label: "Caption", value: p.caption || "-" },
      { label: "Alt Text", value: p.alt || "-" },
      {
        label: "Slideshow",
        value: p.inSlideshow ? "แสดงบนหน้าแรก" : "Gallery หน้า About เท่านั้น",
      },
    ],
  });
}

export function buildProjectsListMessage(projects: Project[]): LineMessage {
  if (projects.length === 0) {
    return { type: "text", text: "ยังไม่มีโปรเจกต์ในฐานข้อมูลครับ" };
  }

  const statusIcon: Record<string, string> = {
    completed: "✅",
    "in-progress": "🚧",
    planning: "📝",
  };

  const lines = projects.map((p, idx) => {
    const icon = statusIcon[p.status] ?? "•";
    const star = p.featured ? " ⭐" : "";
    const tags = p.tags.slice(0, 4).join(", ");
    return `${idx + 1}. ${icon} ${p.title}${star}\n   status: ${p.status}${tags ? ` · ${tags}` : ""}`;
  });

  return {
    type: "text",
    text: `📁 Projects ทั้งหมด (${projects.length})\n\n${lines.join("\n\n")}`,
  };
}

export function buildBlocksListMessage(blocks: Block[]): LineMessage {
  if (blocks.length === 0) {
    return { type: "text", text: "ยังไม่มี Block/Note ในฐานข้อมูลครับ" };
  }

  const lines = blocks.slice(0, 10).map((b, idx) => {
    return `${idx + 1}. [${b.tag}] ${b.title} (${b.date})\n   ${truncate(b.body, 90)}`;
  });

  return {
    type: "text",
    text: `🗒️ Blocks ล่าสุด (${blocks.length} รายการ)\n\n${lines.join("\n\n")}`,
  };
}

export function buildHelpMessage(): LineMessage {
  return {
    type: "text",
    text: [
      "🤖 Promptfolio LINE Admin",
      "",
      "สั่งงานเป็นภาษาคนได้เลย (ทุกรายการจะมีปุ่มให้ตรวจและยืนยันก่อนขึ้นเว็บจริง):",
      "",
      "1) เขียน Note / Block ใหม่",
      '   เช่น "จดโน้ต วันนี้ทำ LINE webhook เชื่อม Gemini เสร็จแล้ว ใช้ Flex card ยืนยันก่อนเผยแพร่"',
      "",
      "2) เพิ่มโปรเจกต์ใหม่",
      '   เช่น "เพิ่มโปรเจกต์ AI Expense Tracker ใช้ Next.js, Supabase สถานะ planning"',
      "",
      "3) อัปเดตโปรเจกต์ที่มีอยู่",
      '   เช่น "เปลี่ยนสถานะ Line Admin Bot เป็น in-progress แล้วใส่ลิงก์ https://..."',
      "",
      "4) ส่งรูปภาพเข้า Gallery",
      "   ส่งรูปมาในแชตได้เลย AI จะช่วยตั้ง Caption & Alt ให้ แล้วพิมพ์แก้แคปชันก่อนกดยืนยันได้",
      "",
      "5) ดูรายการข้อมูล",
      '   พิมพ์ "ดูโปรเจกต์ทั้งหมด" หรือ "ดูโน้ตล่าสุด"',
      "",
      "6) แก้ Draft ล่าสุดก่อนกดยืนยัน",
      '   พิมพ์เช่น "เปลี่ยนหัวข้อเป็น ..." หรือ "เปลี่ยนแคปชันเป็น Shibuya, Japan"',
    ].join("\n"),
  };
}
