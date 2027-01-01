import type {
  Block,
  Experience,
  Photo,
  Profile,
  Project,
  SkillGroup,
} from "@prisma/client";
import type {
  BlockDeletePayload,
  BlockDraftPayload,
  BlockUpdatePayload,
  DiffEntry,
  ExperienceDeletePayload,
  ExperienceDraftPayload,
  ExperienceUpdatePayload,
  LineActionType,
  LineMessage,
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

// Warm Minimal Software Engineer Flex Palette (matches #f6f2ea / #fbf9f5 / #e2dacb / amber-800 / stone-900)
const COLORS = {
  bg: "#F6F2EA",
  surface: "#FBF9F5",
  recessed: "#EFE9DD",
  border: "#E2DACB",
  ink: "#1C1917",
  muted: "#78716C",
  accent: "#B45309",
  confirm: "#1C1917",
  confirmAlt: "#44403C",
  danger: "#DC2626",
  dangerBg: "#FEF2F2",
  dangerBorder: "#FECACA",
  diffAfterBg: "#F3EDE1",
};

interface FieldRow {
  label: string;
  value: string;
}

function safeText(
  text: string | null | undefined,
  max: number,
  fallback = "-"
): string {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return fallback;
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function isPublicHttpsUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://") || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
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
        text: safeText(row.label, 80, "Field"),
        size: "xs",
        color: COLORS.muted,
        weight: "bold",
      },
      {
        type: "text",
        text: safeText(row.value, 380, "-"),
        size: "sm",
        color: COLORS.ink,
        wrap: true,
      },
    ],
  };
}

function diffBox(diff: DiffEntry) {
  return {
    type: "box",
    layout: "vertical",
    spacing: "xs",
    margin: "md",
    paddingAll: "10px",
    backgroundColor: COLORS.diffAfterBg,
    cornerRadius: "8px",
    contents: [
      {
        type: "text",
        text: safeText(diff.label, 80, "เปลี่ยนแปลง"),
        size: "xs",
        color: COLORS.accent,
        weight: "bold",
      },
      {
        type: "text",
        text: `เดิม: ${safeText(diff.before, 180, "(ว่าง)")}`,
        size: "xs",
        color: COLORS.muted,
        wrap: true,
      },
      {
        type: "text",
        text: `ใหม่: ${safeText(diff.after, 260, "(ลบออก)")}`,
        size: "sm",
        color: COLORS.ink,
        weight: "bold",
        wrap: true,
      },
    ],
  };
}

function buildConfirmCard(params: {
  pendingId: string;
  badge: string;
  title: string;
  fields?: FieldRow[];
  diffs?: DiffEntry[];
  heroUrl?: string;
  isPhoto?: boolean;
  isDanger?: boolean;
  confirmLabel?: string;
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
          color: params.isDanger ? COLORS.danger : COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label:
              params.confirmLabel ??
              (params.isDanger ? "ยืนยันการลบถาวร" : "ยืนยันเผยแพร่ขึ้นเว็บ"),
            data: `action=confirm&id=${params.pendingId}`,
            displayText: params.isDanger ? "ยืนยันการลบ" : "ยืนยันเผยแพร่",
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

  const bodyItems: Record<string, unknown>[] = [];
  if (params.diffs && params.diffs.length > 0) {
    bodyItems.push(...params.diffs.map(diffBox));
  }
  if (params.fields && params.fields.length > 0) {
    bodyItems.push(...params.fields.map(fieldBox));
  }
  bodyItems.push(
    {
      type: "separator",
      margin: "lg",
      color: COLORS.border,
    },
    {
      type: "text",
      text: params.isDanger
        ? "การลบจะไม่สามารถกู้คืนได้ กรุณาตรวจสอบให้แน่ใจก่อนกดยืนยัน"
        : "พิมพ์แก้ไขเพิ่มเติมได้ทันที หรือกดยืนยันภายใน 30 นาที",
      size: "xxs",
      color: params.isDanger ? COLORS.danger : COLORS.muted,
      margin: "md",
      wrap: true,
    }
  );

  const bubble: Record<string, unknown> = {
    type: "bubble",
    size: "mega",
    styles: {
      header: {
        backgroundColor: params.isDanger ? COLORS.dangerBg : COLORS.bg,
      },
      body: { backgroundColor: COLORS.surface },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: safeText(params.badge, 60, "DRAFT"),
          size: "xxs",
          weight: "bold",
          color: params.isDanger ? COLORS.danger : COLORS.accent,
        },
        {
          type: "text",
          text: safeText(params.title, 120, "Untitled"),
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
      contents: bodyItems,
    },
    footer: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: footerContents,
    },
  };

  if (isPublicHttpsUrl(params.heroUrl)) {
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
    altText: `${safeText(params.badge, 40, "DRAFT")}: ${safeText(params.title, 80, "Item")}`,
    contents: bubble,
  };
}

export function buildPendingFlexMessage(
  pendingId: string,
  actionType: LineActionType,
  payload: PendingPayload
): LineMessage {
  /* ── Blocks ── */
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

  if (actionType === "update_block") {
    const p = payload as BlockUpdatePayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE BLOCK",
      title: p.blockTitle,
      diffs: p.diffs,
      fields:
        !p.diffs || p.diffs.length === 0
          ? [{ label: "การเปลี่ยนแปลง", value: "อัปเดตเนื้อหา Block" }]
          : undefined,
      confirmLabel: "ยืนยันการแก้ไข Block",
    });
  }

  if (actionType === "delete_block") {
    const p = payload as BlockDeletePayload;
    return buildConfirmCard({
      pendingId,
      badge: "CONFIRM · DELETE BLOCK",
      title: p.title,
      isDanger: true,
      fields: [
        { label: "Tag / Date", value: `${p.tag} · ${p.date}` },
        { label: "ตัวอย่างเนื้อหา", value: p.bodyPreview },
      ],
    });
  }

  /* ── Projects ── */
  if (actionType === "create_project") {
    const p = payload as ProjectDraftPayload;
    const fields: FieldRow[] = [
      { label: "คำอธิบาย", value: p.description },
      {
        label: "Status / Featured",
        value: `${p.status} · ${p.featured ? "Featured ⭐" : "Normal"} · เริ่ม ${p.startDate}`,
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
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE PROJECT",
      title: p.projectTitle,
      diffs: p.diffs,
      fields:
        !p.diffs || p.diffs.length === 0
          ? [{ label: "การเปลี่ยนแปลง", value: "อัปเดตข้อมูลโปรเจกต์" }]
          : undefined,
      confirmLabel: "ยืนยันการแก้ไขโปรเจกต์",
    });
  }

  if (actionType === "delete_project") {
    const p = payload as ProjectDeletePayload;
    return buildConfirmCard({
      pendingId,
      badge: "CONFIRM · DELETE PROJECT",
      title: p.title,
      isDanger: true,
      fields: [
        { label: "Status", value: p.status },
        { label: "Tech Stack", value: p.tags.join(", ") || "-" },
        { label: "คำอธิบาย", value: p.descriptionPreview },
      ],
    });
  }

  /* ── Profile ── */
  if (actionType === "update_profile") {
    const p = payload as ProfileUpdatePayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE PROFILE",
      title: "ข้อมูลโปรไฟล์หน้า About",
      diffs: p.diffs,
      confirmLabel: "ยืนยันอัปเดต Profile",
    });
  }

  /* ── Skills ── */
  if (actionType === "update_skills") {
    const p = payload as SkillUpdatePayload;
    const isDeleteCat = p.mode === "delete_category";
    return buildConfirmCard({
      pendingId,
      badge: isDeleteCat
        ? "CONFIRM · DELETE SKILL GROUP"
        : "DRAFT · UPDATE SKILLS",
      title: `หมวด: ${p.category}`,
      isDanger: isDeleteCat,
      diffs: p.diffs,
      fields:
        !p.diffs || p.diffs.length === 0
          ? [{ label: "Skills", value: p.items.join(", ") || "(ว่าง)" }]
          : undefined,
      confirmLabel: isDeleteCat ? "ยืนยันลบหมวดหมู่" : "ยืนยันอัปเดต Skills",
    });
  }

  /* ── Experience ── */
  if (actionType === "create_experience") {
    const p = payload as ExperienceDraftPayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · NEW EXPERIENCE",
      title: `${p.role} (${p.year})`,
      fields: [
        { label: "บริษัท / สถาบัน", value: p.company || "-" },
        { label: "คำอธิบาย", value: p.desc || "-" },
      ],
    });
  }

  if (actionType === "update_experience") {
    const p = payload as ExperienceUpdatePayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE EXPERIENCE",
      title: p.experienceLabel,
      diffs: p.diffs,
      confirmLabel: "ยืนยันแก้ไขประสบการณ์",
    });
  }

  if (actionType === "delete_experience") {
    const p = payload as ExperienceDeletePayload;
    return buildConfirmCard({
      pendingId,
      badge: "CONFIRM · DELETE EXPERIENCE",
      title: `${p.role} (${p.year})`,
      isDanger: true,
      fields: [{ label: "บริษัท / สถาบัน", value: p.company || "-" }],
    });
  }

  /* ── Photos ── */
  if (actionType === "update_photo") {
    const p = payload as PhotoUpdatePayload;
    return buildConfirmCard({
      pendingId,
      badge: "DRAFT · UPDATE PHOTO",
      title: p.currentCaption || "Gallery Photo",
      heroUrl: p.src,
      diffs: p.diffs,
      confirmLabel: "ยืนยันแก้ไขรูปภาพ",
    });
  }

  if (actionType === "delete_photo") {
    const p = payload as PhotoDeletePayload;
    return buildConfirmCard({
      pendingId,
      badge: "CONFIRM · DELETE PHOTO",
      title: p.caption || "Gallery Photo",
      heroUrl: p.src,
      isDanger: true,
      fields: [
        { label: "Alt Text", value: p.alt || "-" },
        {
          label: "Slideshow",
          value: p.inSlideshow ? "กำลังแสดงบนหน้าแรก" : "Gallery เท่านั้น",
        },
      ],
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

/* ── Interactive Flex Carousels (Browse & Tap to Edit / Delete) ─────── */

export function buildProjectsCarouselMessage(projects: Project[]): LineMessage {
  if (projects.length === 0) {
    return { type: "text", text: "ยังไม่มีโปรเจกต์ในฐานข้อมูลครับ" };
  }

  const statusLabel: Record<string, string> = {
    completed: "✅ เสร็จแล้ว",
    "in-progress": "🚧 กำลังพัฒนา",
    planning: "📝 วางแผน",
  };

  const bubbles = projects.slice(0, 10).map((p) => ({
    type: "bubble",
    size: "kilo",
    styles: {
      header: { backgroundColor: COLORS.bg },
      body: { backgroundColor: COLORS.surface },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: `${statusLabel[p.status] ?? p.status}${p.featured ? " · ⭐ Featured" : ""}`,
          size: "xxs",
          weight: "bold",
          color: COLORS.accent,
        },
        {
          type: "text",
          text: safeText(p.title, 60, "Untitled Project"),
          size: "md",
          weight: "bold",
          color: COLORS.ink,
          wrap: true,
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: safeText(p.description, 120, "(ไม่มีคำอธิบาย)"),
          size: "xs",
          color: COLORS.ink,
          wrap: true,
        },
        {
          type: "text",
          text: p.tags.length > 0 ? p.tags.slice(0, 5).join(" · ") : "No tags",
          size: "xxs",
          color: COLORS.muted,
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label: "✏️ แก้ไขรายการนี้",
            data: `action=focus&entity=project&id=${p.id}`,
            displayText: `เลือกแก้ไขโปรเจกต์: ${safeText(p.title, 40, "Project")}`,
          },
        },
        {
          type: "box",
          layout: "horizontal",
          spacing: "xs",
          contents: [
            {
              type: "button",
              style: "secondary",
              height: "sm",
              flex: 3,
              action: {
                type: "postback",
                label: p.featured ? "ถอด ⭐" : "⭐ Featured",
                data: `action=toggle_featured&id=${p.id}`,
                displayText: `สลับ Featured: ${safeText(p.title, 30, "Project")}`,
              },
            },
            {
              type: "button",
              style: "secondary",
              height: "sm",
              flex: 2,
              action: {
                type: "postback",
                label: "🗑️ ลบ",
                data: `action=ask_delete&entity=project&id=${p.id}`,
                displayText: `ขอลบโปรเจกต์: ${safeText(p.title, 30, "Project")}`,
              },
            },
          ],
        },
      ],
    },
  }));

  return {
    type: "flex",
    altText: `📁 Projects ทั้งหมด (${projects.length} รายการ) — กดเลือกเพื่อแก้ไขหรือลบ`,
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}

export function buildBlocksCarouselMessage(blocks: Block[]): LineMessage {
  if (blocks.length === 0) {
    return { type: "text", text: "ยังไม่มี Block/Note ในฐานข้อมูลครับ" };
  }

  const bubbles = blocks.slice(0, 10).map((b) => ({
    type: "bubble",
    size: "kilo",
    styles: {
      header: { backgroundColor: COLORS.bg },
      body: { backgroundColor: COLORS.surface },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: `[${b.tag}] · ${b.date || "-"}`,
          size: "xxs",
          weight: "bold",
          color: COLORS.accent,
        },
        {
          type: "text",
          text: safeText(b.title, 60, "Untitled Block"),
          size: "md",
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
        {
          type: "text",
          text: safeText(b.body, 150, "(ไม่มีเนื้อหา)"),
          size: "xs",
          color: COLORS.ink,
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "horizontal",
      spacing: "xs",
      contents: [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          flex: 3,
          action: {
            type: "postback",
            label: "✏️ แก้ไข",
            data: `action=focus&entity=block&id=${b.id}`,
            displayText: `เลือกแก้ไข Block: ${safeText(b.title, 40, "Block")}`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          flex: 2,
          action: {
            type: "postback",
            label: "🗑️ ลบ",
            data: `action=ask_delete&entity=block&id=${b.id}`,
            displayText: `ขอลบ Block: ${safeText(b.title, 30, "Block")}`,
          },
        },
      ],
    },
  }));

  return {
    type: "flex",
    altText: `🗒️ Blocks ล่าสุด (${blocks.length} รายการ) — กดเลือกเพื่อแก้ไขหรือลบ`,
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}

export function buildPhotosCarouselMessage(photos: Photo[]): LineMessage {
  if (photos.length === 0) {
    return { type: "text", text: "ยังไม่มีรูปภาพใน Gallery ครับ" };
  }

  const bubbles = photos.slice(0, 10).map((p) => {
    const bubble: Record<string, unknown> = {
      type: "bubble",
      size: "kilo",
      styles: {
        body: { backgroundColor: COLORS.surface },
        footer: { backgroundColor: COLORS.bg },
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        contents: [
          {
            type: "text",
            text: p.inSlideshow ? "🎞️ Slideshow ON" : "🖼️ Gallery Only",
            size: "xxs",
            weight: "bold",
            color: p.inSlideshow ? COLORS.accent : COLORS.muted,
          },
          {
            type: "text",
            text: safeText(p.caption, 60, "(ไม่มี Caption)"),
            size: "sm",
            weight: "bold",
            color: COLORS.ink,
            wrap: true,
          },
          {
            type: "text",
            text: safeText(p.alt, 80, "-"),
            size: "xxs",
            color: COLORS.muted,
            wrap: true,
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        contents: [
          {
            type: "button",
            style: "primary",
            color: COLORS.confirm,
            height: "sm",
            action: {
              type: "postback",
              label: "✏️ แก้ Caption / Alt",
              data: `action=focus&entity=photo&id=${p.id}`,
              displayText: `เลือกแก้ไขรูป: ${safeText(p.caption, 35, "Photo")}`,
            },
          },
          {
            type: "box",
            layout: "horizontal",
            spacing: "xs",
            contents: [
              {
                type: "button",
                style: "secondary",
                height: "sm",
                flex: 3,
                action: {
                  type: "postback",
                  label: p.inSlideshow ? "ปิด Slide" : "🎞️ ใส่ Slide",
                  data: `action=toggle_slideshow&id=${p.id}`,
                  displayText: `สลับ Slideshow: ${safeText(p.caption, 30, "Photo")}`,
                },
              },
              {
                type: "button",
                style: "secondary",
                height: "sm",
                flex: 2,
                action: {
                  type: "postback",
                  label: "🗑️ ลบ",
                  data: `action=ask_delete&entity=photo&id=${p.id}`,
                  displayText: `ขอลบรูป: ${safeText(p.caption, 30, "Photo")}`,
                },
              },
            ],
          },
        ],
      },
    };

    if (isPublicHttpsUrl(p.src)) {
      bubble.hero = {
        type: "image",
        url: p.src,
        size: "full",
        aspectRatio: "4:3",
        aspectMode: "cover",
      };
    }

    return bubble;
  });

  return {
    type: "flex",
    altText: `🖼️ Gallery Photos (${photos.length} รูป) — กดเลือกเพื่อแก้ไขหรือลบ`,
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}

export function buildAboutOverviewMessage(params: {
  profile: Omit<Profile, "id" | "createdAt" | "updatedAt">;
  skills: SkillGroup[];
  experience: Experience[];
}): LineMessage {
  const { profile, skills, experience } = params;
  const bubbles: Record<string, unknown>[] = [];

  // Bubble 1: Profile
  bubbles.push({
    type: "bubble",
    size: "kilo",
    styles: {
      header: { backgroundColor: COLORS.bg },
      body: { backgroundColor: COLORS.surface },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: "ABOUT · PROFILE",
          size: "xxs",
          weight: "bold",
          color: COLORS.accent,
        },
        {
          type: "text",
          text: safeText(profile.name, 50, "Admin"),
          size: "md",
          weight: "bold",
          color: COLORS.ink,
        },
        {
          type: "text",
          text: safeText(profile.title, 60, "-"),
          size: "xs",
          color: COLORS.muted,
          wrap: true,
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: safeText(profile.description, 160, "-"),
          size: "xs",
          color: COLORS.ink,
          wrap: true,
        },
        {
          type: "text",
          text: `🎓 ${safeText(profile.university, 60, "-")}\n📍 ${safeText(profile.location, 60, "-")}`,
          size: "xxs",
          color: COLORS.muted,
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label: "✏️ แก้ไข Profile",
            data: "action=focus&entity=profile&id=singleton",
            displayText: "เลือกแก้ไขข้อมูล Profile",
          },
        },
      ],
    },
  });

  // Bubble 2: Skills summary
  const skillsSummary =
    skills.length > 0
      ? skills
          .slice(0, 6)
          .map((g) => `• ${g.category}: ${g.items.slice(0, 6).join(", ")}`)
          .join("\n")
      : "ยังไม่มีหมวดหมู่ Skills";

  bubbles.push({
    type: "bubble",
    size: "kilo",
    styles: {
      header: { backgroundColor: COLORS.bg },
      body: { backgroundColor: COLORS.surface },
      footer: { backgroundColor: COLORS.bg },
    },
    header: {
      type: "box",
      layout: "vertical",
      spacing: "xs",
      contents: [
        {
          type: "text",
          text: "ABOUT · SKILLS",
          size: "xxs",
          weight: "bold",
          color: COLORS.accent,
        },
        {
          type: "text",
          text: `${skills.length} หมวดหมู่`,
          size: "md",
          weight: "bold",
          color: COLORS.ink,
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "text",
          text: safeText(skillsSummary, 300, "ยังไม่มีหมวดหมู่ Skills"),
          size: "xs",
          color: COLORS.ink,
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "button",
          style: "primary",
          color: COLORS.confirm,
          height: "sm",
          action: {
            type: "postback",
            label: "✏️ แก้ไข Skills",
            data: "action=focus&entity=skill_group&id=all",
            displayText: "เลือกแก้ไข Skills",
          },
        },
      ],
    },
  });

  // Bubbles 3..N: Experiences
  for (const exp of experience.slice(0, 7)) {
    bubbles.push({
      type: "bubble",
      size: "kilo",
      styles: {
        header: { backgroundColor: COLORS.bg },
        body: { backgroundColor: COLORS.surface },
        footer: { backgroundColor: COLORS.bg },
      },
      header: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        contents: [
          {
            type: "text",
            text: `EXPERIENCE · ${exp.year}`,
            size: "xxs",
            weight: "bold",
            color: COLORS.accent,
          },
          {
            type: "text",
            text: safeText(exp.role, 55, "Role"),
            size: "md",
            weight: "bold",
            color: COLORS.ink,
            wrap: true,
          },
          {
            type: "text",
            text: safeText(exp.company, 55, "-"),
            size: "xs",
            color: COLORS.muted,
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: safeText(exp.desc, 160, "-"),
            size: "xs",
            color: COLORS.ink,
            wrap: true,
          },
        ],
      },
      footer: {
        type: "box",
        layout: "horizontal",
        spacing: "xs",
        contents: [
          {
            type: "button",
            style: "primary",
            color: COLORS.confirm,
            height: "sm",
            flex: 3,
            action: {
              type: "postback",
              label: "✏️ แก้ไข",
              data: `action=focus&entity=experience&id=${exp.id}`,
              displayText: `เลือกแก้ไข Experience: ${safeText(exp.role, 35, "Experience")}`,
            },
          },
          {
            type: "button",
            style: "secondary",
            height: "sm",
            flex: 2,
            action: {
              type: "postback",
              label: "🗑️ ลบ",
              data: `action=ask_delete&entity=experience&id=${exp.id}`,
              displayText: `ขอลบ Experience: ${safeText(exp.role, 30, "Experience")}`,
            },
          },
        ],
      },
    });
  }

  return {
    type: "flex",
    altText: "👤 ข้อมูล About (Profile, Skills, Experience) — กดเลือกเพื่อแก้ไข",
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}

export function buildClientInquiryFlexMessage(params: {
  clientName: string;
  contact: string;
  projectType: string;
  summary: string;
  budgetOrTimeline?: string;
  visitorLang?: string;
}): LineMessage {
  const fields: FieldRow[] = [
    { label: "ผู้ติดต่อ", value: params.clientName },
    { label: "ช่องทางติดต่อกลับ", value: params.contact },
    { label: "ประเภทงาน", value: params.projectType },
    { label: "รายละเอียด / บรีฟ", value: params.summary },
  ];
  if (params.budgetOrTimeline) {
    fields.push({
      label: "งบประมาณ / ระยะเวลา",
      value: params.budgetOrTimeline,
    });
  }

  const nowStr = new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());

  return {
    type: "flex",
    altText: `📩 บรีฟงานใหม่จากเว็บ: ${params.clientName} (${params.projectType})`,
    contents: {
      type: "bubble",
      size: "mega",
      styles: {
        header: { backgroundColor: COLORS.bg },
        body: { backgroundColor: COLORS.surface },
        footer: { backgroundColor: COLORS.bg },
      },
      header: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        contents: [
          {
            type: "text",
            text: "📩 NEW LEAD · PORTFOLIO AI ASSISTANT",
            size: "xxs",
            weight: "bold",
            color: COLORS.accent,
          },
          {
            type: "text",
            text: safeText(`${params.clientName} — ${params.projectType}`, 90, "New Inquiry"),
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
          ...fields.map(fieldBox),
          {
            type: "separator",
            margin: "lg",
            color: COLORS.border,
          },
          {
            type: "text",
            text: `รับบรีฟผ่าน AI หน้าเว็บ · ${nowStr}`,
            size: "xxs",
            color: COLORS.muted,
            margin: "md",
          },
        ],
      },
    },
  };
}

export function buildHelpMessage(): LineMessage {
  return {
    type: "text",
    text: [
      "🤖 Promptfolio LINE Admin (Full CMS v2)",
      "",
      "สั่งเพิ่ม แก้ไขจากของเดิม หรือลบข้อมูลได้ทุกส่วนของเว็บ พร้อมการ์ดเปรียบเทียบ เดิม → ใหม่ ก่อนยืนยันครับ:",
      "",
      "📂 1) ดูรายการแบบการ์ด (กดปุ่ม แก้ไข/ลบ ได้เลย)",
      '   • "ดูโปรเจกต์ทั้งหมด" (/projects)',
      '   • "ดูโน้ตล่าสุด" (/blocks)',
      '   • "ดูรูปในแกลเลอรี" (/photos)',
      '   • "ดูข้อมูลหน้า About" (/about)',
      "",
      "🐙 2) นำเข้าโปรเจกต์ / Case Study จาก GitHub อัตโนมัติ",
      '   • "เพิ่มโปรเจกต์จาก https://github.com/owner/repo"',
      '   • "อัปเดต Case Study โปรเจกต์ X จาก https://github.com/..."',
      "",
      "✏️ 3) แก้ไขจากข้อมูลเดิม (AI ดึงของเดิมมาปรับให้)",
      '   • "แก้โปรเจกต์ Promptfolio เพิ่มแท็ก Redis แล้วเกลาคำอธิบายให้กระชับขึ้น"',
      '   • "แก้โน้ตล่าสุด เติมต่อท้ายว่าอัปเกรดเป็น Tool Calling แล้ว"',
      '   • "แก้ bio หน้า About เพิ่มว่าเชี่ยวชาญ AI Agent"',
      '   • "เพิ่ม Docker กับ K8s ในหมวด DevOps"',
      "",
      "➕ 4) เพิ่มข้อมูลใหม่ / อัปโหลดรูป / ลบข้อมูล",
      '   • "จดโน้ต ..." / "เพิ่มโปรเจกต์ ..." / ส่งรูปเข้าแชต / "ลบ..."',
    ].join("\n"),
  };
}
