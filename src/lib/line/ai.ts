import { generateText, Output } from "ai";
import { z } from "zod";
import type {
  Block,
  Experience,
  LinePendingAction,
  Photo,
  Profile,
  Project,
  SkillGroup,
} from "@prisma/client";
import { db } from "@/lib/db";
import { withGeminiFallback } from "@/lib/gemini";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";
import { fetchGithubRepoContext, type GithubRepoContext } from "./github";
import {
  createPendingAction,
  updatePendingActionPayload,
} from "./executor";
import {
  buildAboutOverviewMessage,
  buildBlocksCarouselMessage,
  buildHelpMessage,
  buildPendingFlexMessage,
  buildPhotosCarouselMessage,
  buildProjectsCarouselMessage,
} from "./flex";
import type {
  BlockDeletePayload,
  BlockDraftPayload,
  BlockUpdatePayload,
  DiffEntry,
  EditFocusPayload,
  ExperienceDeletePayload,
  ExperienceDraftPayload,
  ExperienceUpdatePayload,
  LineActionType,
  LineMessage,
  PhotoDeletePayload,
  PhotoDraftPayload,
  PhotoUpdatePayload,
  ProfileUpdatePayload,
  ProjectDeletePayload,
  ProjectDraftPayload,
  ProjectUpdatePayload,
  SkillUpdatePayload,
} from "./types";

function getBangkokDateInfo() {
  const now = new Date();
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const monthYear = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok",
    month: "short",
    year: "numeric",
  }).format(now);
  return { isoDate, monthYear };
}

function extractFirstGithubUrl(text: string): string | null {
  const match = text.match(/https?:\/\/(?:www\.)?github\.com\/[^\s)\]]+/i);
  return match ? match[0].replace(/[.,;!?]+$/, "") : null;
}

function cleanReadmeForTokens(raw: string): string {
  // Strip noisy badge markdown images & HTML tags to save hundreds of input tokens
  return raw
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 2200);
}

function mergeStringArray(
  current: string[],
  opts: {
    add?: string[] | null;
    remove?: string[] | null;
    replace?: string[] | null;
  }
): string[] {
  if (opts.replace && opts.replace.length > 0) {
    return Array.from(
      new Set(opts.replace.map((s) => s.trim()).filter(Boolean))
    );
  }
  const removeSet = new Set(
    (opts.remove ?? []).map((s) => s.trim().toLowerCase())
  );
  const next = current.filter((item) => !removeSet.has(item.toLowerCase()));
  const existingLower = new Set(next.map((s) => s.toLowerCase()));
  for (const raw of opts.add ?? []) {
    const clean = raw.trim();
    if (clean && !existingLower.has(clean.toLowerCase())) {
      next.push(clean);
      existingLower.add(clean.toLowerCase());
    }
  }
  return next;
}

/* ── Optimization #2: Zero-LLM Deterministic Fast-Path for Simple Skill Edits ── */

async function tryZeroLlmFastPath(
  userId: string,
  userText: string
): Promise<LineMessage[] | null> {
  // Pattern: "เพิ่มสกิล Docker, K8s ในหมวด DevOps" or "ลบสกิล PHP ออกจากหมวด Backend"
  const addMatch = userText.match(
    /^(?:เพิ่ม)(?:สกิล|skill|ทักษะ)?\s+(.+?)\s+(?:ใน|เข้า)(?:หมวด(?:หมู่)?)?\s+([^\n]+)$/i
  );
  const removeMatch = userText.match(
    /^(?:ลบ|เอา)(?:สกิล|skill|ทักษะ)?\s+(.+?)\s+(?:ออก(?:จาก)?|จาก)(?:หมวด(?:หมู่)?)?\s+([^\n]+)$/i
  );

  const match = addMatch || removeMatch;
  if (!match) return null;

  const isAdd = Boolean(addMatch);
  const rawItems = match[1]
    .split(/,|และ|กับ|\//)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 40);
  const categoryInput = match[2].trim();

  if (rawItems.length === 0 || !categoryInput || categoryInput.length > 50) {
    return null;
  }

  const skillGroups = await db.skillGroup.findMany({
    orderBy: { createdAt: "asc" },
  });
  const matched = skillGroups.find(
    (g) => g.category.toLowerCase() === categoryInput.toLowerCase()
  );

  let payload: SkillUpdatePayload;
  if (isAdd && !matched) {
    const cleanItems = mergeStringArray([], { add: rawItems });
    payload = {
      mode: "create_category",
      skillGroupId: null,
      category: categoryInput,
      items: cleanItems,
      diffs: [
        {
          label: `สร้างหมวดหมู่ใหม่: ${categoryInput}`,
          before: "(ยังไม่มีหมวดนี้)",
          after: cleanItems.join(", "),
        },
      ],
    };
  } else if (!matched) {
    return [
      {
        type: "text",
        text: `ไม่พบหมวดหมู่ Skills "${categoryInput}" ครับ (หมวดที่มี: ${skillGroups.map((g) => g.category).join(", ") || "ยังไม่มี"})`,
      },
    ];
  } else {
    const nextItems = mergeStringArray(matched.items, {
      add: isAdd ? rawItems : null,
      remove: !isAdd ? rawItems : null,
    });
    if (nextItems.join(",") === matched.items.join(",")) {
      return [
        {
          type: "text",
          text: isAdd
            ? `สกิล "${rawItems.join(", ")}" มีอยู่ในหมวด ${matched.category} แล้วครับ`
            : `ไม่พบสกิล "${rawItems.join(", ")}" ในหมวด ${matched.category} ครับ`,
        },
      ];
    }
    payload = {
      mode: isAdd ? "add_items" : "remove_items",
      skillGroupId: matched.id,
      category: matched.category,
      items: nextItems,
      beforeItems: matched.items,
      diffs: [
        {
          label: `Skills (${matched.category})`,
          before: matched.items.join(", ") || "(ว่าง)",
          after: nextItems.join(", ") || "(ว่าง)",
        },
      ],
    };
  }

  const pending = await createPendingAction({
    lineUserId: userId,
    actionType: "update_skills",
    summary: `Skills: ${payload.category}`,
    payload,
  });
  return [buildPendingFlexMessage(pending.id, "update_skills", payload)];
}

/* ── Optimization #1: Dynamic Context Scoping (60-90% Input Token Reduction) ── */

type ContextScopes = {
  projects: boolean;
  blocks: boolean;
  profile: boolean;
  skills: boolean;
  experience: boolean;
  photos: boolean;
  focusedOnly?: EditFocusPayload;
};

function detectContextScopes(
  userText: string,
  activePending: LinePendingAction | null,
  hasGithubUrl: boolean
): ContextScopes {
  const lower = userText.toLowerCase();

  const wantsProjects =
    hasGithubUrl ||
    /(โปรเจกต์|โปรเจค|project|github|live url|demo|featured|แท็ก|tag|สถานะ|completed|in-progress|planning|case study)/.test(
      lower
    );
  const wantsBlocks =
    /(โน้ต|บันทึก|จด|block|note|devlog|tutorial|บทความ)/.test(lower);
  const wantsPhotos =
    /(รูป|ภาพ|photo|gallery|แกลเลอรี|แคปชัน|caption|alt|slideshow|สไลด์)/.test(
      lower
    );
  const wantsSkills = /(สกิล|ทักษะ|skill|หมวด)/.test(lower);
  const wantsExperience =
    /(ประสบการณ์|experience|ทำงาน|ฝึกงาน|บริษัท|ตำแหน่ง|role)/.test(lower);
  const wantsProfile =
    /(โปรไฟล์|profile|bio|about|เกี่ยวกับ|ประวัติ|มหาลัย|university|degree|location|ที่อยู่|ชื่อ)/.test(
      lower
    );

  const anyExplicit =
    wantsProjects ||
    wantsBlocks ||
    wantsPhotos ||
    wantsSkills ||
    wantsExperience ||
    wantsProfile;

  // If user is in Edit Focus mode and didn't explicitly jump to another entity -> send ONLY that 1 record!
  if (activePending?.actionType === "edit_focus" && !anyExplicit) {
    const focus = activePending.payload as unknown as EditFocusPayload;
    return {
      projects: focus.entity === "project",
      blocks: focus.entity === "block",
      profile: focus.entity === "profile",
      skills: focus.entity === "skill_group",
      experience: focus.entity === "experience",
      photos: focus.entity === "photo",
      focusedOnly: focus,
    };
  }

  // If user is tweaking an active pending draft and didn't ask for another table -> zero DB table dump!
  if (
    activePending &&
    activePending.actionType !== "edit_focus" &&
    /^(แก้|เปลี่ยน|เพิ่ม|ลบ|ใส่|ปรับ|เอา)/.test(lower) &&
    !hasGithubUrl
  ) {
    return {
      projects: false,
      blocks: false,
      profile: false,
      skills: false,
      experience: false,
      photos: false,
    };
  }

  if (anyExplicit) {
    return {
      projects: wantsProjects,
      blocks: wantsBlocks,
      profile: wantsProfile,
      skills: wantsSkills,
      experience: wantsExperience,
      photos: wantsPhotos,
    };
  }

  // General fallback: load compact summaries across tables
  return {
    projects: true,
    blocks: true,
    profile: true,
    skills: true,
    experience: true,
    photos: true,
  };
}

/* ── Compact, Gemini-safe Structured Output Schema ── */

const LineAgentDecisionSchema = z.object({
  action: z.enum([
    "create_block",
    "update_block",
    "delete_block",
    "create_project",
    "update_project",
    "delete_project",
    "update_profile",
    "update_skills",
    "create_experience",
    "update_experience",
    "delete_experience",
    "update_photo",
    "delete_photo",
    "tweak_pending_draft",
    "show_projects",
    "show_blocks",
    "show_photos",
    "show_about",
    "help",
    "chat",
  ]),
  replyText: z.string(),
  targetId: z.string().nullable(),
  block: z
    .object({
      tag: z.string().nullable(),
      date: z.string().nullable(),
      title: z.string().nullable(),
      body: z.string().nullable(),
    })
    .nullable(),
  project: z
    .object({
      title: z.string().nullable(),
      description: z.string().nullable(),
      longDescription: z.string().nullable(),
      status: z.enum(["planning", "in-progress", "completed"]).nullable(),
      addTags: z.array(z.string()).nullable(),
      removeTags: z.array(z.string()).nullable(),
      replaceTags: z.array(z.string()).nullable(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      featured: z.boolean().nullable(),
      githubUrl: z.string().nullable(),
      liveUrl: z.string().nullable(),
      demoUrl: z.string().nullable(),
      clearGithubUrl: z.boolean().nullable(),
      clearLiveUrl: z.boolean().nullable(),
      clearDemoUrl: z.boolean().nullable(),
      clearEndDate: z.boolean().nullable(),
    })
    .nullable(),
  profile: z
    .object({
      name: z.string().nullable(),
      title: z.string().nullable(),
      description: z.string().nullable(),
      university: z.string().nullable(),
      degree: z.string().nullable(),
      location: z.string().nullable(),
      photoCaption: z.string().nullable(),
    })
    .nullable(),
  skills: z
    .object({
      mode: z.enum([
        "add_items",
        "remove_items",
        "replace_items",
        "create_category",
        "delete_category",
      ]),
      category: z.string(),
      items: z.array(z.string()).nullable(),
    })
    .nullable(),
  experience: z
    .object({
      year: z.string().nullable(),
      role: z.string().nullable(),
      company: z.string().nullable(),
      desc: z.string().nullable(),
    })
    .nullable(),
  photo: z
    .object({
      caption: z.string().nullable(),
      alt: z.string().nullable(),
      inSlideshow: z.boolean().nullable(),
    })
    .nullable(),
});

// Static rule prefix placed FIRST so Gemini Implicit Prompt Caching kicks in!
const STATIC_SYSTEM_RULES = `You are the AI Remote CMS Assistant for "Promptfolio", controlled by the site owner via LINE.

RULES:
1. Understand natural Thai & English commands ("โน้ตล่าสุด" = Block #1, "รูปล่าสุด" = Photo #1, "โปรเจกต์ข้อ 2" = Project #2).
2. EDITING EXISTING DATA: Preserve existing content when asked to append/polish; return only changed fields (unchanged fields = null).
   - For Project tags: use project.addTags / project.removeTags so existing tags are never wiped.
   - For Skills: use skills.mode="add_items" or "remove_items" with matching category name.
3. GITHUB CASE STUDY: If FETCHED GITHUB REPOSITORY is provided, create concise description + Markdown longDescription (## Overview, ## Key Features, ## Architecture & Tech Stack) + tags + githubUrl + liveUrl (if homepage) + startDate=createdAt.
4. Set unused sub-objects to null. Use exact DB id in targetId for update_* and delete_*.
5. Never invent URLs or facts. If ambiguous, set action="chat" and ask briefly in Thai.`;

export async function runLineAdminAgent(params: {
  userId: string;
  userText: string;
  activePending: LinePendingAction | null;
}): Promise<LineMessage[]> {
  const { userId, userText, activePending } = params;

  // Optimization #2: Try zero-token deterministic fast-path first!
  const fastResult = await tryZeroLlmFastPath(userId, userText);
  if (fastResult) return fastResult;

  const { isoDate, monthYear } = getBangkokDateInfo();
  const githubUrl = extractFirstGithubUrl(userText);
  const scopes = detectContextScopes(userText, activePending, Boolean(githubUrl));

  // Optimization #1: Load ONLY scoped DB records (60-90% fewer tokens & DB reads!)
  let projects: Project[] = [];
  let blocks: Block[] = [];
  let profile: Omit<Profile, "id" | "createdAt" | "updatedAt"> = PROFILE_DEFAULTS;
  let skillGroups: SkillGroup[] = [];
  let experiences: Experience[] = [];
  let photos: Photo[] = [];
  let githubRepo: GithubRepoContext | { error: string } | null = null;

  if (scopes.focusedOnly) {
    const f = scopes.focusedOnly;
    if (f.entity === "project") {
      const one = await db.project.findUnique({ where: { id: f.entityId } });
      if (one) projects = [one];
    } else if (f.entity === "block") {
      const one = await db.block.findUnique({ where: { id: f.entityId } });
      if (one) blocks = [one];
    } else if (f.entity === "profile") {
      const row = await db.profile.findUnique({ where: { id: "singleton" } });
      if (row) profile = row;
    } else if (f.entity === "skill_group") {
      skillGroups = await db.skillGroup.findMany({ orderBy: { createdAt: "asc" } });
    } else if (f.entity === "experience") {
      const one = await db.experience.findUnique({ where: { id: f.entityId } });
      if (one) experiences = [one];
    } else if (f.entity === "photo") {
      const one = await db.photo.findUnique({ where: { id: f.entityId } });
      if (one) photos = [one];
    }
  } else {
    const [pRes, bRes, profRes, sRes, eRes, phRes, ghRes] = await Promise.all([
      scopes.projects
        ? db.project.findMany({ orderBy: { createdAt: "desc" }, take: 20 })
        : Promise.resolve([] as Project[]),
      scopes.blocks
        ? db.block.findMany({ orderBy: { createdAt: "desc" }, take: 12 })
        : Promise.resolve([] as Block[]),
      scopes.profile
        ? db.profile.findUnique({ where: { id: "singleton" } })
        : Promise.resolve(null),
      scopes.skills
        ? db.skillGroup.findMany({ orderBy: { createdAt: "asc" } })
        : Promise.resolve([] as SkillGroup[]),
      scopes.experience
        ? db.experience.findMany({ orderBy: { order: "asc" } })
        : Promise.resolve([] as Experience[]),
      scopes.photos
        ? db.photo.findMany({ orderBy: { createdAt: "desc" }, take: 10 })
        : Promise.resolve([] as Photo[]),
      githubUrl ? fetchGithubRepoContext(githubUrl) : Promise.resolve(null),
    ]);
    projects = pRes;
    blocks = bRes;
    if (profRes) profile = profRes;
    skillGroups = sRes;
    experiences = eRes;
    photos = phRes;
    githubRepo = ghRes;
  }

  // Build ultra-compact scoped context sections
  const sections: string[] = [];

  if (scopes.projects) {
    sections.push(
      `[PROJECTS]\n${
        projects.length > 0
          ? projects
              .map(
                (p, i) =>
                  `${i + 1}. id="${p.id}" | "${p.title}" | ${p.status}${p.featured ? " ⭐" : ""} | tags:[${p.tags.join(",")}] | desc: ${p.description.slice(0, 220)}${p.liveUrl ? ` | live:${p.liveUrl}` : ""}${p.githubUrl ? ` | gh:${p.githubUrl}` : ""}`
              )
              .join("\n")
          : "(none)"
      }`
    );
  }

  if (scopes.blocks) {
    sections.push(
      `[BLOCKS]\n${
        blocks.length > 0
          ? blocks
              .map(
                (b, i) =>
                  `${i + 1}. id="${b.id}" | [${b.tag}] "${b.title}" (${b.date}) | body: ${b.body.slice(0, 360)}`
              )
              .join("\n")
          : "(none)"
      }`
    );
  }

  if (scopes.profile) {
    sections.push(
      `[PROFILE]\nname:${profile.name} | title:${profile.title} | bio:${profile.description} | uni:${profile.university} | degree:${profile.degree} | loc:${profile.location} | photoCaption:${profile.photoCaption}`
    );
  }

  if (scopes.skills) {
    sections.push(
      `[SKILLS]\n${
        skillGroups.length > 0
          ? skillGroups
              .map((g) => `- "${g.category}": [${g.items.join(", ")}]`)
              .join("\n")
          : "(none)"
      }`
    );
  }

  if (scopes.experience) {
    sections.push(
      `[EXPERIENCE]\n${
        experiences.length > 0
          ? experiences
              .map(
                (e, i) =>
                  `${i + 1}. id="${e.id}" | ${e.year} | ${e.role} @ ${e.company} | ${e.desc.slice(0, 180)}`
              )
              .join("\n")
          : "(none)"
      }`
    );
  }

  if (scopes.photos) {
    sections.push(
      `[PHOTOS]\n${
        photos.length > 0
          ? photos
              .map(
                (ph, i) =>
                  `${i + 1}. id="${ph.id}" | caption:"${ph.caption}" | alt:"${ph.alt}" | slide:${ph.inSlideshow}`
              )
              .join("\n")
          : "(none)"
      }`
    );
  }

  if (activePending) {
    if (activePending.actionType === "edit_focus") {
      const focus = activePending.payload as unknown as EditFocusPayload;
      sections.push(
        `[ACTIVE EDIT FOCUS]\nApply edits directly to ${focus.entity} targetId="${focus.entityId}" ("${focus.label}").`
      );
    } else {
      sections.push(
        `[ACTIVE PENDING DRAFT]\nid="${activePending.id}" type="${activePending.actionType}"\n${JSON.stringify(activePending.payload)}\nUse action="tweak_pending_draft" if user is tweaking this draft.`
      );
    }
  }

  if (githubRepo) {
    if ("error" in githubRepo) {
      sections.push(`[GITHUB ERROR]\n${githubRepo.error}`);
    } else {
      sections.push(
        `[FETCHED GITHUB REPOSITORY]\nname:${githubRepo.name} | url:${githubRepo.htmlUrl} | homepage:${githubRepo.homepage ?? "none"} | desc:${githubRepo.description ?? "none"} | langs:[${githubRepo.languages.join(",")}] | topics:[${githubRepo.topics.join(",")}] | created:${githubRepo.createdAt}\nREADME:\n${cleanReadmeForTokens(githubRepo.readmeExcerpt)}`
      );
    }
  }

  const system = `${STATIC_SYSTEM_RULES}\n\nDate(BKK): ${isoDate} (${monthYear})\n\n${sections.join("\n\n")}`;
  const isGithubCaseStudy = Boolean(githubRepo && !("error" in githubRepo));

  const { result: genResult } = await withGeminiFallback(
    (model, _modelId, providerOptions) =>
      generateText({
        model,
        output: Output.object({ schema: LineAgentDecisionSchema }),
        system,
        prompt: userText,
        maxOutputTokens: isGithubCaseStudy ? 1300 : 900,
        maxRetries: 0,
        providerOptions,
      })
  );
  const decision = genResult.output;

  /* ── Route Structured Decision → Carousels or Pending Draft Cards ── */

  if (decision.action === "help") return [buildHelpMessage()];
  if (decision.action === "show_projects") {
    const all =
      projects.length > 0
        ? projects
        : await db.project.findMany({ orderBy: { createdAt: "desc" } });
    return [buildProjectsCarouselMessage(all)];
  }
  if (decision.action === "show_blocks") {
    const all =
      blocks.length > 0
        ? blocks
        : await db.block.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
    return [buildBlocksCarouselMessage(all)];
  }
  if (decision.action === "show_photos") {
    const all =
      photos.length > 0
        ? photos
        : await db.photo.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
    return [buildPhotosCarouselMessage(all)];
  }
  if (decision.action === "show_about") {
    const [profRow, sk, ex] = await Promise.all([
      db.profile.findUnique({ where: { id: "singleton" } }),
      db.skillGroup.findMany({ orderBy: { createdAt: "asc" } }),
      db.experience.findMany({ orderBy: { order: "asc" } }),
    ]);
    return [
      buildAboutOverviewMessage({
        profile: profRow ?? PROFILE_DEFAULTS,
        skills: sk,
        experience: ex,
      }),
    ];
  }

  /* ── CREATE BLOCK ── */
  if (decision.action === "create_block" && decision.block) {
    const payload: BlockDraftPayload = {
      tag: decision.block.tag || "Note",
      date: decision.block.date || monthYear,
      title: decision.block.title || "Untitled Note",
      body: decision.block.body || userText,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "create_block",
      summary: `Block: ${payload.title}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "create_block", payload)];
  }

  /* ── UPDATE BLOCK ── */
  if (decision.action === "update_block" && decision.targetId && decision.block) {
    const existing =
      blocks.find((b) => b.id === decision.targetId) ??
      (await db.block.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [
        {
          type: "text",
          text: "ไม่พบ Block ที่ต้องการแก้ไขครับ ลองพิมพ์ /blocks เพื่อเลือกจากการ์ดได้เลย",
        },
      ];
    }
    const diffs: DiffEntry[] = [];
    if (decision.block.title && decision.block.title !== existing.title)
      diffs.push({ label: "หัวข้อ", before: existing.title, after: decision.block.title });
    if (decision.block.tag && decision.block.tag !== existing.tag)
      diffs.push({ label: "Tag", before: existing.tag, after: decision.block.tag });
    if (decision.block.date && decision.block.date !== existing.date)
      diffs.push({ label: "วันที่", before: existing.date, after: decision.block.date });
    if (decision.block.body && decision.block.body !== existing.body)
      diffs.push({ label: "เนื้อหา", before: existing.body, after: decision.block.body });

    if (diffs.length === 0) {
      return [
        {
          type: "text",
          text: decision.replyText || "ไม่พบจุดที่เปลี่ยนแปลงจากข้อมูลเดิมครับ",
        },
      ];
    }
    const payload: BlockUpdatePayload = {
      blockId: existing.id,
      blockTitle: decision.block.title ?? existing.title,
      tag: decision.block.tag ?? null,
      date: decision.block.date ?? null,
      title: decision.block.title ?? null,
      body: decision.block.body ?? null,
      diffs,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_block",
      summary: `Update Block: ${payload.blockTitle}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_block", payload)];
  }

  /* ── DELETE BLOCK ── */
  if (decision.action === "delete_block" && decision.targetId) {
    const existing =
      blocks.find((b) => b.id === decision.targetId) ??
      (await db.block.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบ Block ที่ต้องการลบครับ" }];
    }
    const payload: BlockDeletePayload = {
      blockId: existing.id,
      title: existing.title,
      tag: existing.tag,
      date: existing.date,
      bodyPreview: existing.body.slice(0, 180),
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_block",
      summary: `Delete Block: ${existing.title}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "delete_block", payload)];
  }

  /* ── CREATE PROJECT ── */
  if (decision.action === "create_project" && decision.project) {
    const pr = decision.project;
    const tags = mergeStringArray([], {
      replace: pr.replaceTags,
      add: pr.addTags,
    });
    const payload: ProjectDraftPayload = {
      title: pr.title || "Untitled Project",
      description: pr.description || "",
      longDescription: pr.longDescription ?? null,
      status: pr.status ?? "planning",
      tags,
      startDate: pr.startDate || isoDate,
      endDate: pr.endDate ?? null,
      featured: pr.featured ?? false,
      githubUrl: pr.githubUrl ?? null,
      liveUrl: pr.liveUrl ?? null,
      demoUrl: pr.demoUrl ?? null,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "create_project",
      summary: `Project: ${payload.title}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "create_project", payload)];
  }

  /* ── UPDATE PROJECT ── */
  if (decision.action === "update_project" && decision.targetId && decision.project) {
    const existing =
      projects.find((p) => p.id === decision.targetId) ??
      (await db.project.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [
        {
          type: "text",
          text: "ไม่พบโปรเจกต์ที่ต้องการแก้ไขครับ ลองพิมพ์ /projects เพื่อเลือกจากการ์ดได้เลย",
        },
      ];
    }
    const pr = decision.project;
    const diffs: DiffEntry[] = [];
    let nextTags: string[] | null = null;

    if (
      (pr.addTags && pr.addTags.length > 0) ||
      (pr.removeTags && pr.removeTags.length > 0) ||
      (pr.replaceTags && pr.replaceTags.length > 0)
    ) {
      nextTags = mergeStringArray(existing.tags, {
        add: pr.addTags,
        remove: pr.removeTags,
        replace: pr.replaceTags,
      });
      if (nextTags.join(",") !== existing.tags.join(",")) {
        diffs.push({
          label: "Tech Stack",
          before: existing.tags.join(", ") || "(ว่าง)",
          after: nextTags.join(", ") || "(ว่าง)",
        });
      } else {
        nextTags = null;
      }
    }

    if (pr.title && pr.title !== existing.title)
      diffs.push({ label: "ชื่อโปรเจกต์", before: existing.title, after: pr.title });
    if (pr.status && pr.status !== existing.status)
      diffs.push({ label: "Status", before: existing.status, after: pr.status });
    if (pr.description && pr.description !== existing.description)
      diffs.push({ label: "คำอธิบาย", before: existing.description, after: pr.description });
    if (pr.longDescription && pr.longDescription !== (existing.longDescription ?? ""))
      diffs.push({
        label: "Case Study / รายละเอียดเพิ่มเติม",
        before: existing.longDescription ?? "(ว่าง)",
        after: pr.longDescription,
      });
    if (typeof pr.featured === "boolean" && pr.featured !== existing.featured)
      diffs.push({
        label: "Featured",
        before: existing.featured ? "Yes ⭐" : "No",
        after: pr.featured ? "Yes ⭐" : "No",
      });
    if (pr.startDate && pr.startDate !== existing.startDate)
      diffs.push({ label: "วันที่เริ่ม", before: existing.startDate, after: pr.startDate });
    if (pr.clearEndDate && existing.endDate)
      diffs.push({ label: "วันที่เสร็จ", before: existing.endDate, after: "(ลบออก)" });
    else if (pr.endDate && pr.endDate !== existing.endDate)
      diffs.push({ label: "วันที่เสร็จ", before: existing.endDate ?? "(ว่าง)", after: pr.endDate });
    if (pr.clearGithubUrl && existing.githubUrl)
      diffs.push({ label: "GitHub URL", before: existing.githubUrl, after: "(ลบออก)" });
    else if (pr.githubUrl && pr.githubUrl !== existing.githubUrl)
      diffs.push({ label: "GitHub URL", before: existing.githubUrl ?? "(ว่าง)", after: pr.githubUrl });
    if (pr.clearLiveUrl && existing.liveUrl)
      diffs.push({ label: "Live URL", before: existing.liveUrl, after: "(ลบออก)" });
    else if (pr.liveUrl && pr.liveUrl !== existing.liveUrl)
      diffs.push({ label: "Live URL", before: existing.liveUrl ?? "(ว่าง)", after: pr.liveUrl });
    if (pr.clearDemoUrl && existing.demoUrl)
      diffs.push({ label: "Demo URL", before: existing.demoUrl, after: "(ลบออก)" });
    else if (pr.demoUrl && pr.demoUrl !== existing.demoUrl)
      diffs.push({ label: "Demo URL", before: existing.demoUrl ?? "(ว่าง)", after: pr.demoUrl });

    if (diffs.length === 0) {
      return [
        {
          type: "text",
          text: decision.replyText || "ไม่พบจุดที่เปลี่ยนแปลงจากข้อมูลเดิมครับ",
        },
      ];
    }

    const payload: ProjectUpdatePayload = {
      projectId: existing.id,
      projectTitle: pr.title ?? existing.title,
      title: pr.title ?? null,
      description: pr.description ?? null,
      longDescription: pr.longDescription ?? null,
      status: pr.status ?? null,
      tags: nextTags,
      startDate: pr.startDate ?? null,
      endDate: pr.endDate ?? null,
      featured: typeof pr.featured === "boolean" ? pr.featured : null,
      githubUrl: pr.githubUrl ?? null,
      liveUrl: pr.liveUrl ?? null,
      demoUrl: pr.demoUrl ?? null,
      clearGithubUrl: Boolean(pr.clearGithubUrl),
      clearLiveUrl: Boolean(pr.clearLiveUrl),
      clearDemoUrl: Boolean(pr.clearDemoUrl),
      clearEndDate: Boolean(pr.clearEndDate),
      diffs,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_project",
      summary: `Update Project: ${payload.projectTitle}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_project", payload)];
  }

  /* ── DELETE PROJECT ── */
  if (decision.action === "delete_project" && decision.targetId) {
    const existing =
      projects.find((p) => p.id === decision.targetId) ??
      (await db.project.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบโปรเจกต์ที่ต้องการลบครับ" }];
    }
    const payload: ProjectDeletePayload = {
      projectId: existing.id,
      title: existing.title,
      status: existing.status,
      tags: existing.tags,
      descriptionPreview: existing.description.slice(0, 180),
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_project",
      summary: `Delete Project: ${existing.title}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "delete_project", payload)];
  }

  /* ── UPDATE PROFILE ── */
  if (decision.action === "update_profile" && decision.profile) {
    const current =
      (await db.profile.findUnique({ where: { id: "singleton" } })) ??
      PROFILE_DEFAULTS;
    const pr = decision.profile;
    const diffs: DiffEntry[] = [];
    const check = (label: string, before: string, after: string | null) => {
      if (after !== null && after !== before) {
        diffs.push({ label, before, after });
      }
    };
    check("ชื่อ (Name)", current.name, pr.name);
    check("Title", current.title, pr.title);
    check("Bio", current.description, pr.description);
    check("University", current.university, pr.university);
    check("Degree", current.degree, pr.degree);
    check("Location", current.location, pr.location);
    check("Photo Caption", current.photoCaption, pr.photoCaption);

    if (diffs.length === 0) {
      return [
        {
          type: "text",
          text: decision.replyText || "ไม่พบฟิลด์ที่เปลี่ยนใน Profile ครับ",
        },
      ];
    }
    const payload: ProfileUpdatePayload = { ...pr, diffs };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_profile",
      summary: "Update Profile",
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_profile", payload)];
  }

  /* ── UPDATE SKILLS ── */
  if (decision.action === "update_skills" && decision.skills) {
    const allGroups =
      skillGroups.length > 0
        ? skillGroups
        : await db.skillGroup.findMany({ orderBy: { createdAt: "asc" } });
    const sk = decision.skills;
    const matched = allGroups.find(
      (g) => g.category.toLowerCase() === sk.category.trim().toLowerCase()
    );
    let payload: SkillUpdatePayload;
    if (sk.mode === "create_category" || (!matched && sk.mode === "add_items")) {
      const cleanItems = mergeStringArray([], { add: sk.items });
      payload = {
        mode: "create_category",
        skillGroupId: null,
        category: sk.category.trim(),
        items: cleanItems,
        diffs: [
          {
            label: `สร้างหมวดหมู่ใหม่: ${sk.category.trim()}`,
            before: "(ยังไม่มีหมวดนี้)",
            after: cleanItems.join(", ") || "(ว่าง)",
          },
        ],
      };
    } else if (!matched) {
      return [
        {
          type: "text",
          text: `ไม่พบหมวดหมู่ Skills "${sk.category}" ครับ (หมวดที่มี: ${allGroups.map((g) => g.category).join(", ") || "ยังไม่มี"})`,
        },
      ];
    } else if (sk.mode === "delete_category") {
      payload = {
        mode: "delete_category",
        skillGroupId: matched.id,
        category: matched.category,
        items: [],
        beforeItems: matched.items,
        diffs: [
          {
            label: `ลบหมวดหมู่: ${matched.category}`,
            before: matched.items.join(", ") || "(ว่าง)",
            after: "(ลบทั้งหมวดหมู่)",
          },
        ],
      };
    } else {
      const nextItems = mergeStringArray(matched.items, {
        add: sk.mode === "add_items" ? sk.items : null,
        remove: sk.mode === "remove_items" ? sk.items : null,
        replace: sk.mode === "replace_items" ? sk.items : null,
      });
      payload = {
        mode: sk.mode,
        skillGroupId: matched.id,
        category: matched.category,
        items: nextItems,
        beforeItems: matched.items,
        diffs: [
          {
            label: `Skills (${matched.category})`,
            before: matched.items.join(", ") || "(ว่าง)",
            after: nextItems.join(", ") || "(ว่าง)",
          },
        ],
      };
    }
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_skills",
      summary: `Skills: ${payload.category}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_skills", payload)];
  }

  /* ── EXPERIENCE CRUD ── */
  if (decision.action === "create_experience" && decision.experience) {
    const payload: ExperienceDraftPayload = {
      year: decision.experience.year || String(new Date().getFullYear()),
      role: decision.experience.role || "Developer",
      company: decision.experience.company || "",
      desc: decision.experience.desc || "",
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "create_experience",
      summary: `Experience: ${payload.role}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "create_experience", payload)];
  }

  if (
    decision.action === "update_experience" &&
    decision.targetId &&
    decision.experience
  ) {
    const existing =
      experiences.find((e) => e.id === decision.targetId) ??
      (await db.experience.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบประสบการณ์ที่ต้องการแก้ไขครับ" }];
    }
    const ex = decision.experience;
    const diffs: DiffEntry[] = [];
    if (ex.year && ex.year !== existing.year)
      diffs.push({ label: "ปี", before: existing.year, after: ex.year });
    if (ex.role && ex.role !== existing.role)
      diffs.push({ label: "ตำแหน่ง", before: existing.role, after: ex.role });
    if (ex.company !== null && ex.company !== existing.company)
      diffs.push({ label: "บริษัท / สถาบัน", before: existing.company, after: ex.company });
    if (ex.desc !== null && ex.desc !== existing.desc)
      diffs.push({ label: "คำอธิบาย", before: existing.desc, after: ex.desc });
    if (diffs.length === 0) {
      return [
        {
          type: "text",
          text: decision.replyText || "ไม่พบจุดที่เปลี่ยนแปลงครับ",
        },
      ];
    }
    const payload: ExperienceUpdatePayload = {
      experienceId: existing.id,
      experienceLabel: `${ex.role ?? existing.role} (${ex.year ?? existing.year})`,
      year: ex.year ?? null,
      role: ex.role ?? null,
      company: ex.company ?? null,
      desc: ex.desc ?? null,
      diffs,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_experience",
      summary: `Update Experience: ${payload.experienceLabel}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_experience", payload)];
  }

  if (decision.action === "delete_experience" && decision.targetId) {
    const existing =
      experiences.find((e) => e.id === decision.targetId) ??
      (await db.experience.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบประสบการณ์ที่ต้องการลบครับ" }];
    }
    const payload: ExperienceDeletePayload = {
      experienceId: existing.id,
      year: existing.year,
      role: existing.role,
      company: existing.company,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_experience",
      summary: `Delete Experience: ${existing.role}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "delete_experience", payload)];
  }

  /* ── PHOTO UPDATE & DELETE ── */
  if (decision.action === "update_photo" && decision.targetId && decision.photo) {
    const existing =
      photos.find((p) => p.id === decision.targetId) ??
      (await db.photo.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบรูปภาพที่ต้องการแก้ไขครับ" }];
    }
    const ph = decision.photo;
    const diffs: DiffEntry[] = [];
    if (ph.caption !== null && ph.caption !== existing.caption)
      diffs.push({ label: "Caption", before: existing.caption || "(ว่าง)", after: ph.caption });
    if (ph.alt !== null && ph.alt !== existing.alt)
      diffs.push({ label: "Alt Text", before: existing.alt || "(ว่าง)", after: ph.alt });
    if (typeof ph.inSlideshow === "boolean" && ph.inSlideshow !== existing.inSlideshow)
      diffs.push({
        label: "Slideshow หน้าแรก",
        before: existing.inSlideshow ? "เปิดอยู่" : "ปิดอยู่",
        after: ph.inSlideshow ? "เปิดแสดงหน้าแรก" : "ปิด (Gallery เท่านั้น)",
      });
    if (diffs.length === 0) {
      return [
        {
          type: "text",
          text: decision.replyText || "ไม่พบจุดที่เปลี่ยนแปลงในรูปภาพครับ",
        },
      ];
    }
    const payload: PhotoUpdatePayload = {
      photoId: existing.id,
      src: existing.src,
      currentCaption: existing.caption || "Gallery Photo",
      caption: ph.caption ?? null,
      alt: ph.alt ?? null,
      inSlideshow: typeof ph.inSlideshow === "boolean" ? ph.inSlideshow : null,
      diffs,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "update_photo",
      summary: `Update Photo: ${ph.caption ?? existing.caption}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "update_photo", payload)];
  }

  if (decision.action === "delete_photo" && decision.targetId) {
    const existing =
      photos.find((p) => p.id === decision.targetId) ??
      (await db.photo.findUnique({ where: { id: decision.targetId } }));
    if (!existing) {
      return [{ type: "text", text: "ไม่พบรูปภาพที่ต้องการลบครับ" }];
    }
    const payload: PhotoDeletePayload = {
      photoId: existing.id,
      src: existing.src,
      caption: existing.caption,
      alt: existing.alt,
      inSlideshow: existing.inSlideshow,
    };
    const pending = await createPendingAction({
      lineUserId: userId,
      actionType: "delete_photo",
      summary: `Delete Photo: ${existing.caption || "Photo"}`,
      payload,
    });
    return [buildPendingFlexMessage(pending.id, "delete_photo", payload)];
  }

  /* ── TWEAK ACTIVE PENDING DRAFT IN-PLACE ── */
  if (
    decision.action === "tweak_pending_draft" &&
    activePending &&
    activePending.actionType !== "edit_focus"
  ) {
    const actionType = activePending.actionType as LineActionType;

    if (actionType === "create_photo" && decision.photo) {
      const cur = activePending.payload as unknown as PhotoDraftPayload;
      const merged: PhotoDraftPayload = {
        ...cur,
        caption: decision.photo.caption ?? cur.caption,
        alt: decision.photo.alt ?? cur.alt,
        inSlideshow:
          typeof decision.photo.inSlideshow === "boolean"
            ? decision.photo.inSlideshow
            : cur.inSlideshow,
      };
      const updated = await updatePendingActionPayload({
        id: activePending.id,
        summary: `Photo: ${merged.caption}`,
        payload: merged,
      });
      return [buildPendingFlexMessage(updated.id, "create_photo", merged)];
    }

    if (actionType === "create_block" && decision.block) {
      const cur = activePending.payload as unknown as BlockDraftPayload;
      const merged: BlockDraftPayload = {
        tag: decision.block.tag ?? cur.tag,
        date: decision.block.date ?? cur.date,
        title: decision.block.title ?? cur.title,
        body: decision.block.body ?? cur.body,
      };
      const updated = await updatePendingActionPayload({
        id: activePending.id,
        summary: `Block: ${merged.title}`,
        payload: merged,
      });
      return [buildPendingFlexMessage(updated.id, "create_block", merged)];
    }

    if (actionType === "create_project" && decision.project) {
      const cur = activePending.payload as unknown as ProjectDraftPayload;
      const pr = decision.project;
      const nextTags =
        pr.addTags || pr.removeTags || pr.replaceTags
          ? mergeStringArray(cur.tags, {
              add: pr.addTags,
              remove: pr.removeTags,
              replace: pr.replaceTags,
            })
          : cur.tags;
      const merged: ProjectDraftPayload = {
        ...cur,
        title: pr.title ?? cur.title,
        description: pr.description ?? cur.description,
        longDescription: pr.longDescription ?? cur.longDescription,
        status: pr.status ?? cur.status,
        tags: nextTags,
        featured: typeof pr.featured === "boolean" ? pr.featured : cur.featured,
        githubUrl: pr.githubUrl ?? cur.githubUrl,
        liveUrl: pr.liveUrl ?? cur.liveUrl,
        demoUrl: pr.demoUrl ?? cur.demoUrl,
      };
      const updated = await updatePendingActionPayload({
        id: activePending.id,
        summary: `Project: ${merged.title}`,
        payload: merged,
      });
      return [buildPendingFlexMessage(updated.id, "create_project", merged)];
    }
  }

  return [
    {
      type: "text",
      text:
        decision.replyText?.trim() ||
        "รับทราบครับ พิมพ์ /help เพื่อดูตัวอย่างคำสั่ง หรือพิมพ์ /projects เพื่อเลือกแก้ไขจากการ์ดได้เลยครับ",
    },
  ];
}

/* ── Optimization #4: Downscale image with sharp before sending to Gemini Vision ── */

async function downscaleForVision(
  buffer: Buffer,
  contentType: string
): Promise<{ buffer: Buffer; mediaType: string }> {
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const resized = await sharpFn(buffer)
      .rotate()
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 70 })
      .toBuffer();
    return { buffer: resized, mediaType: "image/jpeg" };
  } catch {
    return { buffer, mediaType: contentType };
  }
}

const PhotoMetaSchema = z.object({
  caption: z
    .string()
    .describe(
      "Short aesthetic editorial caption (2-6 words), e.g. 'Shibuya · Japan' or 'Coffee Break · Bangkok'."
    ),
  alt: z
    .string()
    .describe("Concise descriptive alt text in English (5-15 words)."),
});

export async function analyzePhotoWithGemini(params: {
  buffer: Buffer;
  contentType: string;
  exifHint?: string;
}): Promise<{ caption: string; alt: string }> {
  try {
    const compact = await downscaleForVision(params.buffer, params.contentType);
    const { result: genResult } = await withGeminiFallback(
      (model, _modelId, providerOptions) =>
        generateText({
          model,
          output: Output.object({ schema: PhotoMetaSchema }),
          maxOutputTokens: 160,
          maxRetries: 0,
          providerOptions,
          messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: [
                  "Generate a minimal portfolio photo caption and English alt text.",
                  params.exifHint ? `EXIF: ${params.exifHint}` : "",
                ]
                  .filter(Boolean)
                  .join("\n"),
              },
              {
                type: "image",
                image: compact.buffer,
                mediaType: compact.mediaType,
              },
            ],
          },
        ],
      })
    );
    return genResult.output;
  } catch (err) {
    console.warn("[line/ai] analyzePhotoWithGemini failed, using fallback:", err);
    return {
      caption: params.exifHint || "Captured on Mobile",
      alt: "Uploaded photo from LINE",
    };
  }
}
