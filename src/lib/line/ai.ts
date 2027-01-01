import { generateText, isStepCount, Output, tool } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";
import type { LinePendingAction } from "@prisma/client";
import { db } from "@/lib/db";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";
import { fetchGithubRepoContext } from "./github";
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

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

function getGeminiModel() {
  const apiKey = cleanEnv(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  const modelId = cleanEnv(process.env.GEMINI_MODEL) || DEFAULT_MODEL;
  const provider = createGoogle({ apiKey });
  return provider(modelId);
}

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

function mergeStringArray(
  current: string[],
  opts: {
    add?: string[];
    remove?: string[];
    replace?: string[];
  }
): string[] {
  if (opts.replace && opts.replace.length > 0) {
    return Array.from(new Set(opts.replace.map((s) => s.trim()).filter(Boolean)));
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

async function loadFocusedEntityDetails(
  focus: EditFocusPayload
): Promise<string> {
  try {
    if (focus.entity === "project") {
      const p = await db.project.findUnique({ where: { id: focus.entityId } });
      if (p) return JSON.stringify(p, null, 2);
    } else if (focus.entity === "block") {
      const b = await db.block.findUnique({ where: { id: focus.entityId } });
      if (b) return JSON.stringify(b, null, 2);
    } else if (focus.entity === "profile") {
      const prof =
        (await db.profile.findUnique({ where: { id: "singleton" } })) ?? {
          id: "singleton",
          ...PROFILE_DEFAULTS,
        };
      return JSON.stringify(prof, null, 2);
    } else if (focus.entity === "skill_group") {
      const groups = await db.skillGroup.findMany({
        orderBy: { createdAt: "asc" },
      });
      return JSON.stringify(groups, null, 2);
    } else if (focus.entity === "experience") {
      const exp = await db.experience.findUnique({
        where: { id: focus.entityId },
      });
      if (exp) return JSON.stringify(exp, null, 2);
    } else if (focus.entity === "photo") {
      const ph = await db.photo.findUnique({ where: { id: focus.entityId } });
      if (ph) return JSON.stringify(ph, null, 2);
    }
  } catch (err) {
    console.warn("[line/ai] loadFocusedEntityDetails failed:", err);
  }
  return "(record no longer exists)";
}

export async function runLineAdminAgent(params: {
  userId: string;
  userText: string;
  activePending: LinePendingAction | null;
}): Promise<LineMessage[]> {
  const { userId, userText, activePending } = params;
  const { isoDate, monthYear } = getBangkokDateInfo();

  // Lightweight index across all tables so Gemini immediately knows IDs
  const [projects, blocks, skillGroups, experiences, photos] =
    await Promise.all([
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
        take: 15,
        select: { id: true, tag: true, title: true, date: true },
      }),
      db.skillGroup.findMany({
        orderBy: { createdAt: "asc" },
        select: { id: true, category: true, items: true },
      }),
      db.experience.findMany({
        orderBy: { order: "asc" },
        select: { id: true, year: true, role: true, company: true },
      }),
      db.photo.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        select: { id: true, caption: true, alt: true, inSlideshow: true },
      }),
    ]);

  let activeContextStr = "No active pending draft or focused item.";
  if (activePending) {
    if (activePending.actionType === "edit_focus") {
      const focus = activePending.payload as unknown as EditFocusPayload;
      const fullRecord = await loadFocusedEntityDetails(focus);
      activeContextStr = [
        `ACTIVE EDIT FOCUS — The user just tapped "Edit" on ${focus.entity} (id="${focus.entityId}", label="${focus.label}").`,
        `Unless the user clearly starts an unrelated request, apply their edit directly to this focused item!`,
        `Current FULL database record for this focused item:`,
        fullRecord,
      ].join("\n");
    } else {
      activeContextStr = [
        `ACTIVE PENDING DRAFT (id="${activePending.id}", actionType="${activePending.actionType}"):`,
        JSON.stringify(activePending.payload, null, 2),
        `If the user asks to tweak/adjust this draft (e.g. "แก้หัวข้อเป็น...", "เปลี่ยนแคปชันเป็น...", "เพิ่มแท็ก...", "ใส่ slideshow ด้วย"), call tweakActivePendingDraft.`,
      ].join("\n");
    }
  }

  const capturedMessages: LineMessage[] = [];

  const tools = {
    /* ── READ TOOLS (Ground AI in full existing DB content before editing) ── */
    readProject: tool({
      description:
        "Fetch the FULL existing Project record from DB (including description, longDescription, tags, URLs, dates) BEFORE editing or rewriting it.",
      inputSchema: z.object({
        projectId: z.string().describe("Exact project id from the index."),
      }),
      execute: async ({ projectId }) => {
        const project = await db.project.findUnique({
          where: { id: projectId },
        });
        return project ?? { error: "Project not found" };
      },
    }),

    readBlock: tool({
      description:
        "Fetch the FULL existing Block/Note record from DB (including full body text) BEFORE editing, appending to, or rewriting it.",
      inputSchema: z.object({
        blockId: z.string().describe("Exact block id from the index."),
      }),
      execute: async ({ blockId }) => {
        const block = await db.block.findUnique({ where: { id: blockId } });
        return block ?? { error: "Block not found" };
      },
    }),

    readAboutProfile: tool({
      description:
        "Fetch the FULL current About Profile (name, title, description/bio, university, degree, location, photoCaption), SkillGroups, and Experiences BEFORE editing them.",
      inputSchema: z.object({}),
      execute: async () => {
        const [profile, skills, experience] = await Promise.all([
          db.profile.findUnique({ where: { id: "singleton" } }),
          db.skillGroup.findMany({ orderBy: { createdAt: "asc" } }),
          db.experience.findMany({ orderBy: { order: "asc" } }),
        ]);
        return {
          profile: profile ?? { id: "singleton", ...PROFILE_DEFAULTS },
          skills,
          experience,
        };
      },
    }),

    readPhoto: tool({
      description:
        "Fetch the FULL existing Photo record from DB (src, caption, alt, inSlideshow) BEFORE editing or deleting it.",
      inputSchema: z.object({
        photoId: z.string().describe("Exact photo id from the index."),
      }),
      execute: async ({ photoId }) => {
        const photo = await db.photo.findUnique({ where: { id: photoId } });
        return photo ?? { error: "Photo not found" };
      },
    }),

    fetchGithubRepo: tool({
      description:
        "Fetch live metadata, languages, topics, homepage URL, and README.md from a GitHub repository URL so you can auto-generate a rich Case Study (description + structured Markdown longDescription + tags + links) for proposeCreateProject or proposeUpdateProject.",
      inputSchema: z.object({
        url: z
          .string()
          .describe("GitHub repository URL, e.g. https://github.com/owner/repo"),
      }),
      execute: async ({ url }) => {
        return fetchGithubRepoContext(url);
      },
    }),

    /* ── INTERACTIVE CAROUSEL / LIST TOOLS ── */
    showProjectsCarousel: tool({
      description:
        "Show the interactive Projects Flex Carousel (with Edit, Toggle Featured, and Delete buttons).",
      inputSchema: z.object({}),
      execute: async () => {
        const full = await db.project.findMany({
          orderBy: { createdAt: "desc" },
        });
        capturedMessages.push(buildProjectsCarouselMessage(full));
        return { ok: true, count: full.length };
      },
    }),

    showBlocksCarousel: tool({
      description:
        "Show the interactive Blocks/Notes Flex Carousel (with Edit and Delete buttons).",
      inputSchema: z.object({}),
      execute: async () => {
        const full = await db.block.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
        });
        capturedMessages.push(buildBlocksCarouselMessage(full));
        return { ok: true, count: full.length };
      },
    }),

    showPhotosCarousel: tool({
      description:
        "Show the interactive Gallery Photos Flex Carousel (with image preview, Edit, Toggle Slideshow, and Delete buttons).",
      inputSchema: z.object({}),
      execute: async () => {
        const full = await db.photo.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
        });
        capturedMessages.push(buildPhotosCarouselMessage(full));
        return { ok: true, count: full.length };
      },
    }),

    showAboutCarousel: tool({
      description:
        "Show the interactive About Overview Flex Carousel (Profile, Skills, and Experiences with Edit/Delete buttons).",
      inputSchema: z.object({}),
      execute: async () => {
        const [profile, skills, experience] = await Promise.all([
          db.profile.findUnique({ where: { id: "singleton" } }),
          db.skillGroup.findMany({ orderBy: { createdAt: "asc" } }),
          db.experience.findMany({ orderBy: { order: "asc" } }),
        ]);
        capturedMessages.push(
          buildAboutOverviewMessage({
            profile: profile ?? PROFILE_DEFAULTS,
            skills,
            experience,
          })
        );
        return { ok: true };
      },
    }),

    showHelp: tool({
      description: "Show the LINE Admin Bot command guide / help message.",
      inputSchema: z.object({}),
      execute: async () => {
        capturedMessages.push(buildHelpMessage());
        return { ok: true };
      },
    }),

    /* ── BLOCKS CRUD PROPOSAL TOOLS ── */
    proposeCreateBlock: tool({
      description: "Create a pending Draft for a brand-new Block/Note.",
      inputSchema: z.object({
        tag: z
          .string()
          .describe("Short category e.g. Note, Tutorial, Tip, Idea, Update, Reflection."),
        date: z
          .string()
          .optional()
          .describe(`Display date like '${monthYear}'.`),
        title: z.string(),
        body: z.string(),
      }),
      execute: async (input) => {
        const payload: BlockDraftPayload = {
          tag: input.tag || "Note",
          date: input.date || monthYear,
          title: input.title,
          body: input.body,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "create_block",
          summary: `Block: ${payload.title}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "create_block", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeUpdateBlock: tool({
      description:
        "Propose an update to an EXISTING Block/Note. Always call readBlock first if modifying/appending/rewriting its body! Only pass fields being changed.",
      inputSchema: z.object({
        blockId: z.string(),
        tag: z.string().optional(),
        date: z.string().optional(),
        title: z.string().optional(),
        body: z
          .string()
          .optional()
          .describe("Full updated body text (preserving existing text when user asked to append/tweak)."),
      }),
      execute: async (input) => {
        const existing = await db.block.findUnique({
          where: { id: input.blockId },
        });
        if (!existing) return { error: "Block not found" };

        const diffs: DiffEntry[] = [];
        if (input.title && input.title !== existing.title) {
          diffs.push({ label: "หัวข้อ", before: existing.title, after: input.title });
        }
        if (input.tag && input.tag !== existing.tag) {
          diffs.push({ label: "Tag", before: existing.tag, after: input.tag });
        }
        if (input.date && input.date !== existing.date) {
          diffs.push({ label: "วันที่", before: existing.date, after: input.date });
        }
        if (input.body && input.body !== existing.body) {
          diffs.push({ label: "เนื้อหา", before: existing.body, after: input.body });
        }
        if (diffs.length === 0) {
          return { error: "No fields changed compared to existing block." };
        }

        const payload: BlockUpdatePayload = {
          blockId: existing.id,
          blockTitle: input.title ?? existing.title,
          tag: input.tag ?? null,
          date: input.date ?? null,
          title: input.title ?? null,
          body: input.body ?? null,
          diffs,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "update_block",
          summary: `Update Block: ${payload.blockTitle}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_block", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeDeleteBlock: tool({
      description:
        "Create a confirmation card to permanently delete an existing Block/Note.",
      inputSchema: z.object({ blockId: z.string() }),
      execute: async ({ blockId }) => {
        const existing = await db.block.findUnique({ where: { id: blockId } });
        if (!existing) return { error: "Block not found" };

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
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "delete_block", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    /* ── PROJECTS CRUD PROPOSAL TOOLS ── */
    proposeCreateProject: tool({
      description: "Create a pending Draft for a brand-new Project.",
      inputSchema: z.object({
        title: z.string(),
        description: z.string(),
        longDescription: z.string().optional(),
        status: z.enum(["planning", "in-progress", "completed"]).optional(),
        tags: z.array(z.string()).optional(),
        startDate: z.string().optional().describe(`YYYY-MM-DD (default ${isoDate})`),
        endDate: z.string().optional(),
        featured: z.boolean().optional(),
        githubUrl: z.string().optional(),
        liveUrl: z.string().optional(),
        demoUrl: z.string().optional(),
      }),
      execute: async (input) => {
        const payload: ProjectDraftPayload = {
          title: input.title,
          description: input.description,
          longDescription: input.longDescription ?? null,
          status: input.status ?? "planning",
          tags: input.tags ?? [],
          startDate: input.startDate || isoDate,
          endDate: input.endDate ?? null,
          featured: input.featured ?? false,
          githubUrl: input.githubUrl ?? null,
          liveUrl: input.liveUrl ?? null,
          demoUrl: input.demoUrl ?? null,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "create_project",
          summary: `Project: ${payload.title}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "create_project", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeUpdateProject: tool({
      description:
        "Propose a Smart Patch update to an EXISTING Project. Call readProject first if modifying/rewriting description or longDescription! Use addTags/removeTags to add or remove individual tags safely without wiping existing tags.",
      inputSchema: z.object({
        projectId: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        longDescription: z.string().optional(),
        status: z.enum(["planning", "in-progress", "completed"]).optional(),
        addTags: z.array(z.string()).optional().describe("Tags to ADD while preserving existing tags."),
        removeTags: z.array(z.string()).optional().describe("Tags to REMOVE from existing tags."),
        replaceTags: z.array(z.string()).optional().describe("Only use when replacing ALL tags."),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        clearEndDate: z.boolean().optional(),
        featured: z.boolean().optional(),
        githubUrl: z.string().optional(),
        clearGithubUrl: z.boolean().optional(),
        liveUrl: z.string().optional(),
        clearLiveUrl: z.boolean().optional(),
        demoUrl: z.string().optional(),
        clearDemoUrl: z.boolean().optional(),
      }),
      execute: async (input) => {
        const existing = await db.project.findUnique({
          where: { id: input.projectId },
        });
        if (!existing) return { error: "Project not found" };

        const diffs: DiffEntry[] = [];
        let nextTags: string[] | null = null;

        if (
          (input.addTags && input.addTags.length > 0) ||
          (input.removeTags && input.removeTags.length > 0) ||
          (input.replaceTags && input.replaceTags.length > 0)
        ) {
          nextTags = mergeStringArray(existing.tags, {
            add: input.addTags,
            remove: input.removeTags,
            replace: input.replaceTags,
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

        if (input.title && input.title !== existing.title) {
          diffs.push({ label: "ชื่อโปรเจกต์", before: existing.title, after: input.title });
        }
        if (input.status && input.status !== existing.status) {
          diffs.push({ label: "Status", before: existing.status, after: input.status });
        }
        if (input.description && input.description !== existing.description) {
          diffs.push({
            label: "คำอธิบาย",
            before: existing.description,
            after: input.description,
          });
        }
        if (
          input.longDescription &&
          input.longDescription !== (existing.longDescription ?? "")
        ) {
          diffs.push({
            label: "รายละเอียดเพิ่มเติม",
            before: existing.longDescription ?? "(ว่าง)",
            after: input.longDescription,
          });
        }
        if (
          typeof input.featured === "boolean" &&
          input.featured !== existing.featured
        ) {
          diffs.push({
            label: "Featured",
            before: existing.featured ? "Yes ⭐" : "No",
            after: input.featured ? "Yes ⭐" : "No",
          });
        }
        if (input.startDate && input.startDate !== existing.startDate) {
          diffs.push({
            label: "วันที่เริ่ม",
            before: existing.startDate,
            after: input.startDate,
          });
        }
        if (input.clearEndDate && existing.endDate) {
          diffs.push({ label: "วันที่เสร็จ", before: existing.endDate, after: "(ลบออก)" });
        } else if (input.endDate && input.endDate !== existing.endDate) {
          diffs.push({
            label: "วันที่เสร็จ",
            before: existing.endDate ?? "(ว่าง)",
            after: input.endDate,
          });
        }
        if (input.clearGithubUrl && existing.githubUrl) {
          diffs.push({ label: "GitHub URL", before: existing.githubUrl, after: "(ลบออก)" });
        } else if (input.githubUrl && input.githubUrl !== existing.githubUrl) {
          diffs.push({
            label: "GitHub URL",
            before: existing.githubUrl ?? "(ว่าง)",
            after: input.githubUrl,
          });
        }
        if (input.clearLiveUrl && existing.liveUrl) {
          diffs.push({ label: "Live URL", before: existing.liveUrl, after: "(ลบออก)" });
        } else if (input.liveUrl && input.liveUrl !== existing.liveUrl) {
          diffs.push({
            label: "Live URL",
            before: existing.liveUrl ?? "(ว่าง)",
            after: input.liveUrl,
          });
        }
        if (input.clearDemoUrl && existing.demoUrl) {
          diffs.push({ label: "Demo URL", before: existing.demoUrl, after: "(ลบออก)" });
        } else if (input.demoUrl && input.demoUrl !== existing.demoUrl) {
          diffs.push({
            label: "Demo URL",
            before: existing.demoUrl ?? "(ว่าง)",
            after: input.demoUrl,
          });
        }

        if (diffs.length === 0) {
          return { error: "No changes detected against existing project." };
        }

        const payload: ProjectUpdatePayload = {
          projectId: existing.id,
          projectTitle: input.title ?? existing.title,
          title: input.title ?? null,
          description: input.description ?? null,
          longDescription: input.longDescription ?? null,
          status: input.status ?? null,
          tags: nextTags,
          startDate: input.startDate ?? null,
          endDate: input.endDate ?? null,
          featured: typeof input.featured === "boolean" ? input.featured : null,
          githubUrl: input.githubUrl ?? null,
          liveUrl: input.liveUrl ?? null,
          demoUrl: input.demoUrl ?? null,
          clearGithubUrl: input.clearGithubUrl,
          clearLiveUrl: input.clearLiveUrl,
          clearDemoUrl: input.clearDemoUrl,
          clearEndDate: input.clearEndDate,
          diffs,
        };

        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "update_project",
          summary: `Update Project: ${payload.projectTitle}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_project", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeDeleteProject: tool({
      description:
        "Create a confirmation card to permanently delete an existing Project.",
      inputSchema: z.object({ projectId: z.string() }),
      execute: async ({ projectId }) => {
        const existing = await db.project.findUnique({
          where: { id: projectId },
        });
        if (!existing) return { error: "Project not found" };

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
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "delete_project", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    /* ── ABOUT: PROFILE / SKILLS / EXPERIENCE TOOLS ── */
    proposeUpdateProfile: tool({
      description:
        "Propose updates to the About Profile (name, title, bio/description, university, degree, location, photoCaption). Call readAboutProfile first when tweaking existing bio/text!",
      inputSchema: z.object({
        name: z.string().optional(),
        title: z.string().optional(),
        description: z.string().optional().describe("Bio paragraph."),
        university: z.string().optional(),
        degree: z.string().optional(),
        location: z.string().optional(),
        photoCaption: z.string().optional(),
      }),
      execute: async (input) => {
        const current =
          (await db.profile.findUnique({ where: { id: "singleton" } })) ??
          PROFILE_DEFAULTS;

        const diffs: DiffEntry[] = [];
        const checkField = (
          label: string,
          before: string,
          after: string | undefined
        ) => {
          if (after !== undefined && after !== before) {
            diffs.push({ label, before, after });
          }
        };
        checkField("ชื่อ (Name)", current.name, input.name);
        checkField("Subtitle / Title", current.title, input.title);
        checkField("Bio", current.description, input.description);
        checkField("University", current.university, input.university);
        checkField("Degree", current.degree, input.degree);
        checkField("Location", current.location, input.location);
        checkField("Photo Caption", current.photoCaption, input.photoCaption);

        if (diffs.length === 0) {
          return { error: "No profile fields changed." };
        }

        const payload: ProfileUpdatePayload = {
          name: input.name ?? null,
          title: input.title ?? null,
          description: input.description ?? null,
          university: input.university ?? null,
          degree: input.degree ?? null,
          location: input.location ?? null,
          photoCaption: input.photoCaption ?? null,
          diffs,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "update_profile",
          summary: "Update Profile",
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_profile", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeUpdateSkills: tool({
      description:
        "Add/remove skills in an existing SkillGroup (safely preserving other skills), create a new skill category, or delete a category.",
      inputSchema: z.object({
        mode: z.enum([
          "add_items",
          "remove_items",
          "replace_items",
          "create_category",
          "delete_category",
        ]),
        category: z
          .string()
          .describe("Category name (matches existing category case-insensitively or creates new)."),
        items: z
          .array(z.string())
          .optional()
          .describe("Skill names to add, remove, or set."),
      }),
      execute: async (input) => {
        const allGroups = await db.skillGroup.findMany({
          orderBy: { createdAt: "asc" },
        });
        const matched = allGroups.find(
          (g) => g.category.toLowerCase() === input.category.trim().toLowerCase()
        );

        let payload: SkillUpdatePayload;

        if (input.mode === "create_category" || (!matched && input.mode === "add_items")) {
          const cleanItems = Array.from(
            new Set((input.items ?? []).map((s) => s.trim()).filter(Boolean))
          );
          payload = {
            mode: "create_category",
            skillGroupId: null,
            category: input.category.trim(),
            items: cleanItems,
            diffs: [
              {
                label: `สร้างหมวดหมู่ใหม่: ${input.category.trim()}`,
                before: "(ยังไม่มีหมวดนี้)",
                after: cleanItems.join(", ") || "(ว่าง)",
              },
            ],
          };
        } else if (!matched) {
          return {
            error: `ไม่พบหมวดหมู่ Skills ชื่อ "${input.category}" (หมวดที่มี: ${allGroups.map((g) => g.category).join(", ")})`,
          };
        } else if (input.mode === "delete_category") {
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
            add: input.mode === "add_items" ? input.items : undefined,
            remove: input.mode === "remove_items" ? input.items : undefined,
            replace: input.mode === "replace_items" ? input.items : undefined,
          });
          payload = {
            mode: input.mode,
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
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_skills", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeCreateExperience: tool({
      description: "Create a pending Draft for a new Experience entry.",
      inputSchema: z.object({
        year: z.string().describe("e.g. '2025' or '2025 - Present'"),
        role: z.string(),
        company: z.string().optional(),
        desc: z.string().optional(),
      }),
      execute: async (input) => {
        const payload: ExperienceDraftPayload = {
          year: input.year,
          role: input.role,
          company: input.company ?? "",
          desc: input.desc ?? "",
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "create_experience",
          summary: `Experience: ${payload.role}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "create_experience", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeUpdateExperience: tool({
      description: "Propose an update to an EXISTING Experience entry.",
      inputSchema: z.object({
        experienceId: z.string(),
        year: z.string().optional(),
        role: z.string().optional(),
        company: z.string().optional(),
        desc: z.string().optional(),
      }),
      execute: async (input) => {
        const existing = await db.experience.findUnique({
          where: { id: input.experienceId },
        });
        if (!existing) return { error: "Experience not found" };

        const diffs: DiffEntry[] = [];
        if (input.year && input.year !== existing.year) {
          diffs.push({ label: "ปี", before: existing.year, after: input.year });
        }
        if (input.role && input.role !== existing.role) {
          diffs.push({ label: "ตำแหน่ง", before: existing.role, after: input.role });
        }
        if (input.company !== undefined && input.company !== existing.company) {
          diffs.push({
            label: "บริษัท / สถาบัน",
            before: existing.company,
            after: input.company,
          });
        }
        if (input.desc !== undefined && input.desc !== existing.desc) {
          diffs.push({ label: "คำอธิบาย", before: existing.desc, after: input.desc });
        }
        if (diffs.length === 0) return { error: "No fields changed." };

        const payload: ExperienceUpdatePayload = {
          experienceId: existing.id,
          experienceLabel: `${input.role ?? existing.role} (${input.year ?? existing.year})`,
          year: input.year ?? null,
          role: input.role ?? null,
          company: input.company ?? null,
          desc: input.desc ?? null,
          diffs,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "update_experience",
          summary: `Update Experience: ${payload.experienceLabel}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_experience", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeDeleteExperience: tool({
      description:
        "Create a confirmation card to permanently delete an existing Experience entry.",
      inputSchema: z.object({ experienceId: z.string() }),
      execute: async ({ experienceId }) => {
        const existing = await db.experience.findUnique({
          where: { id: experienceId },
        });
        if (!existing) return { error: "Experience not found" };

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
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "delete_experience", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    /* ── PHOTOS UPDATE & DELETE TOOLS ── */
    proposeUpdatePhoto: tool({
      description:
        "Propose an update to an EXISTING Gallery Photo (caption, alt text, or inSlideshow toggle).",
      inputSchema: z.object({
        photoId: z.string(),
        caption: z.string().optional(),
        alt: z.string().optional(),
        inSlideshow: z.boolean().optional(),
      }),
      execute: async (input) => {
        const existing = await db.photo.findUnique({
          where: { id: input.photoId },
        });
        if (!existing) return { error: "Photo not found" };

        const diffs: DiffEntry[] = [];
        if (input.caption !== undefined && input.caption !== existing.caption) {
          diffs.push({
            label: "Caption",
            before: existing.caption || "(ว่าง)",
            after: input.caption,
          });
        }
        if (input.alt !== undefined && input.alt !== existing.alt) {
          diffs.push({
            label: "Alt Text",
            before: existing.alt || "(ว่าง)",
            after: input.alt,
          });
        }
        if (
          typeof input.inSlideshow === "boolean" &&
          input.inSlideshow !== existing.inSlideshow
        ) {
          diffs.push({
            label: "Slideshow หน้าแรก",
            before: existing.inSlideshow ? "เปิดอยู่" : "ปิดอยู่",
            after: input.inSlideshow ? "เปิดแสดงหน้าแรก" : "ปิด (Gallery เท่านั้น)",
          });
        }
        if (diffs.length === 0) return { error: "No photo fields changed." };

        const payload: PhotoUpdatePayload = {
          photoId: existing.id,
          src: existing.src,
          currentCaption: existing.caption || "Gallery Photo",
          caption: input.caption ?? null,
          alt: input.alt ?? null,
          inSlideshow:
            typeof input.inSlideshow === "boolean" ? input.inSlideshow : null,
          diffs,
        };
        const pending = await createPendingAction({
          lineUserId: userId,
          actionType: "update_photo",
          summary: `Update Photo: ${input.caption ?? existing.caption}`,
          payload,
        });
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "update_photo", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    proposeDeletePhoto: tool({
      description:
        "Create a confirmation card to permanently delete an existing Gallery Photo (from both DB and Supabase Storage).",
      inputSchema: z.object({ photoId: z.string() }),
      execute: async ({ photoId }) => {
        const existing = await db.photo.findUnique({ where: { id: photoId } });
        if (!existing) return { error: "Photo not found" };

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
        capturedMessages.push(
          buildPendingFlexMessage(pending.id, "delete_photo", payload)
        );
        return { ok: true, pendingId: pending.id };
      },
    }),

    /* ── TWEAK ACTIVE PENDING DRAFT IN-PLACE ── */
    tweakActivePendingDraft: tool({
      description:
        "Modify fields of the currently active pending Draft (before the user clicks Confirm) and re-send the updated confirmation Flex Card.",
      inputSchema: z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        longDescription: z.string().optional(),
        body: z.string().optional(),
        tag: z.string().optional(),
        date: z.string().optional(),
        status: z.enum(["planning", "in-progress", "completed"]).optional(),
        addTags: z.array(z.string()).optional(),
        removeTags: z.array(z.string()).optional(),
        featured: z.boolean().optional(),
        githubUrl: z.string().optional(),
        liveUrl: z.string().optional(),
        caption: z.string().optional(),
        alt: z.string().optional(),
        inSlideshow: z.boolean().optional(),
      }),
      execute: async (input) => {
        if (!activePending || activePending.actionType === "edit_focus") {
          return { error: "No active pending draft to tweak." };
        }
        const actionType = activePending.actionType as LineActionType;

        if (actionType === "create_photo") {
          const cur = activePending.payload as unknown as PhotoDraftPayload;
          const merged: PhotoDraftPayload = {
            ...cur,
            caption: input.caption ?? cur.caption,
            alt: input.alt ?? cur.alt,
            inSlideshow:
              typeof input.inSlideshow === "boolean"
                ? input.inSlideshow
                : cur.inSlideshow,
          };
          const updated = await updatePendingActionPayload({
            id: activePending.id,
            summary: `Photo: ${merged.caption}`,
            payload: merged,
          });
          capturedMessages.push(
            buildPendingFlexMessage(updated.id, "create_photo", merged)
          );
          return { ok: true };
        }

        if (actionType === "create_block") {
          const cur = activePending.payload as unknown as BlockDraftPayload;
          const merged: BlockDraftPayload = {
            tag: input.tag ?? cur.tag,
            date: input.date ?? cur.date,
            title: input.title ?? cur.title,
            body: input.body ?? cur.body,
          };
          const updated = await updatePendingActionPayload({
            id: activePending.id,
            summary: `Block: ${merged.title}`,
            payload: merged,
          });
          capturedMessages.push(
            buildPendingFlexMessage(updated.id, "create_block", merged)
          );
          return { ok: true };
        }

        if (actionType === "create_project") {
          const cur = activePending.payload as unknown as ProjectDraftPayload;
          const mergedTags =
            input.addTags || input.removeTags
              ? mergeStringArray(cur.tags, {
                  add: input.addTags,
                  remove: input.removeTags,
                })
              : cur.tags;
          const merged: ProjectDraftPayload = {
            ...cur,
            title: input.title ?? cur.title,
            description: input.description ?? cur.description,
            longDescription: input.longDescription ?? cur.longDescription,
            status: input.status ?? cur.status,
            tags: mergedTags,
            featured:
              typeof input.featured === "boolean"
                ? input.featured
                : cur.featured,
            githubUrl: input.githubUrl ?? cur.githubUrl,
            liveUrl: input.liveUrl ?? cur.liveUrl,
          };
          const updated = await updatePendingActionPayload({
            id: activePending.id,
            summary: `Project: ${merged.title}`,
            payload: merged,
          });
          capturedMessages.push(
            buildPendingFlexMessage(updated.id, "create_project", merged)
          );
          return { ok: true };
        }

        // For update_* drafts, re-run clean update against the DB record so diffs stay 100% accurate
        if (actionType === "update_block") {
          const cur = activePending.payload as unknown as BlockUpdatePayload;
          const existing = await db.block.findUnique({
            where: { id: cur.blockId },
          });
          if (!existing) return { error: "Block no longer exists." };
          const nextTitle = input.title ?? cur.title ?? undefined;
          const nextTag = input.tag ?? cur.tag ?? undefined;
          const nextDate = input.date ?? cur.date ?? undefined;
          const nextBody = input.body ?? cur.body ?? undefined;
          const diffs: DiffEntry[] = [];
          if (nextTitle && nextTitle !== existing.title)
            diffs.push({ label: "หัวข้อ", before: existing.title, after: nextTitle });
          if (nextTag && nextTag !== existing.tag)
            diffs.push({ label: "Tag", before: existing.tag, after: nextTag });
          if (nextDate && nextDate !== existing.date)
            diffs.push({ label: "วันที่", before: existing.date, after: nextDate });
          if (nextBody && nextBody !== existing.body)
            diffs.push({ label: "เนื้อหา", before: existing.body, after: nextBody });
          const merged: BlockUpdatePayload = {
            blockId: existing.id,
            blockTitle: nextTitle ?? existing.title,
            title: nextTitle ?? null,
            tag: nextTag ?? null,
            date: nextDate ?? null,
            body: nextBody ?? null,
            diffs,
          };
          const updated = await updatePendingActionPayload({
            id: activePending.id,
            summary: `Update Block: ${merged.blockTitle}`,
            payload: merged,
          });
          capturedMessages.push(
            buildPendingFlexMessage(updated.id, "update_block", merged)
          );
          return { ok: true };
        }

        if (actionType === "update_project") {
          const cur = activePending.payload as unknown as ProjectUpdatePayload;
          const existing = await db.project.findUnique({
            where: { id: cur.projectId },
          });
          if (!existing) return { error: "Project no longer exists." };
          const baseTags = cur.tags ?? existing.tags;
          const nextTags =
            input.addTags || input.removeTags
              ? mergeStringArray(baseTags, {
                  add: input.addTags,
                  remove: input.removeTags,
                })
              : cur.tags;
          const nextTitle = input.title ?? cur.title ?? undefined;
          const nextDesc = input.description ?? cur.description ?? undefined;
          const nextStatus = input.status ?? cur.status ?? undefined;
          const nextFeatured =
            typeof input.featured === "boolean"
              ? input.featured
              : cur.featured ?? undefined;
          const nextGithub = input.githubUrl ?? cur.githubUrl ?? undefined;
          const nextLive = input.liveUrl ?? cur.liveUrl ?? undefined;

          const diffs: DiffEntry[] = [];
          if (nextTitle && nextTitle !== existing.title)
            diffs.push({ label: "ชื่อโปรเจกต์", before: existing.title, after: nextTitle });
          if (nextStatus && nextStatus !== existing.status)
            diffs.push({ label: "Status", before: existing.status, after: nextStatus });
          if (nextDesc && nextDesc !== existing.description)
            diffs.push({ label: "คำอธิบาย", before: existing.description, after: nextDesc });
          if (nextTags && nextTags.join(",") !== existing.tags.join(","))
            diffs.push({
              label: "Tech Stack",
              before: existing.tags.join(", ") || "(ว่าง)",
              after: nextTags.join(", ") || "(ว่าง)",
            });
          if (
            typeof nextFeatured === "boolean" &&
            nextFeatured !== existing.featured
          )
            diffs.push({
              label: "Featured",
              before: existing.featured ? "Yes ⭐" : "No",
              after: nextFeatured ? "Yes ⭐" : "No",
            });
          if (nextGithub && nextGithub !== existing.githubUrl)
            diffs.push({
              label: "GitHub URL",
              before: existing.githubUrl ?? "(ว่าง)",
              after: nextGithub,
            });
          if (nextLive && nextLive !== existing.liveUrl)
            diffs.push({
              label: "Live URL",
              before: existing.liveUrl ?? "(ว่าง)",
              after: nextLive,
            });

          const merged: ProjectUpdatePayload = {
            ...cur,
            projectTitle: nextTitle ?? existing.title,
            title: nextTitle ?? null,
            description: nextDesc ?? null,
            status: nextStatus ?? null,
            tags: nextTags ?? null,
            featured: typeof nextFeatured === "boolean" ? nextFeatured : null,
            githubUrl: nextGithub ?? null,
            liveUrl: nextLive ?? null,
            diffs,
          };
          const updated = await updatePendingActionPayload({
            id: activePending.id,
            summary: `Update Project: ${merged.projectTitle}`,
            payload: merged,
          });
          capturedMessages.push(
            buildPendingFlexMessage(updated.id, "update_project", merged)
          );
          return { ok: true };
        }

        return {
          error:
            "Draft type cannot be tweaked via shortcut; call the specific proposeUpdate* tool instead.",
        };
      },
    }),
  };

  const projectsIdx =
    projects.length > 0
      ? projects
          .map(
            (p, i) =>
              `${i + 1}. id="${p.id}" | "${p.title}" | status=${p.status} | featured=${p.featured} | tags=[${p.tags.join(", ")}]`
          )
          .join("\n")
      : "(none)";

  const blocksIdx =
    blocks.length > 0
      ? blocks
          .map(
            (b, i) =>
              `${i + 1}. id="${b.id}" | [${b.tag}] "${b.title}" (${b.date})`
          )
          .join("\n")
      : "(none)";

  const skillsIdx =
    skillGroups.length > 0
      ? skillGroups
          .map((g) => `- id="${g.id}" | "${g.category}": [${g.items.join(", ")}]`)
          .join("\n")
      : "(none)";

  const expIdx =
    experiences.length > 0
      ? experiences
          .map(
            (e, i) =>
              `${i + 1}. id="${e.id}" | ${e.year} — ${e.role} @ ${e.company}`
          )
          .join("\n")
      : "(none)";

  const photosIdx =
    photos.length > 0
      ? photos
          .map(
            (ph, i) =>
              `${i + 1}. id="${ph.id}" | "${ph.caption || "(no caption)"}" | slideshow=${ph.inSlideshow}`
          )
          .join("\n")
      : "(none)";

  const system = `You are the AI Remote CMS Agent for "Promptfolio", controlled by the site owner via LINE.
Current date (Bangkok): ${isoDate} (display month: ${monthYear}).

=== DATABASE INDEX ===
Projects (newest first):
${projectsIdx}

Recent Blocks (newest first):
${blocksIdx}

Skill Groups:
${skillsIdx}

Experiences:
${expIdx}

Recent Photos (newest first):
${photosIdx}

=== ACTIVE SESSION STATE ===
${activeContextStr}

=== CRITICAL OPERATING RULES ===
1. ALWAYS read existing data BEFORE rewriting/appending/polishing it!
   - If the user asks to edit, append to, polish, or rewrite an existing Project's description/longDescription -> call readProject(projectId) FIRST (unless already shown in ACTIVE EDIT FOCUS), then call proposeUpdateProject with the carefully merged text!
   - If the user asks to edit/append/rewrite an existing Block's body -> call readBlock(blockId) FIRST, then call proposeUpdateBlock!
   - If the user asks to edit their Bio/Profile -> call readAboutProfile() FIRST, then call proposeUpdateProfile!
   - If the user provides a GitHub repository URL to create a project or generate/update a Case Study -> call fetchGithubRepo({ url }) FIRST, then synthesize a crisp 1-2 sentence description AND a well-structured Markdown longDescription (using ## Overview, ## Key Features, ## Architecture & Tech Stack sections with bullet points) and call proposeCreateProject or proposeUpdateProject!
2. NEVER wipe existing tags or skills when the user asks to add or remove one!
   - For projects: use addTags / removeTags in proposeUpdateProject.
   - For skills: use mode="add_items" or mode="remove_items" in proposeUpdateSkills.
3. Understand Thai & English natural references seamlessly:
   - "โน้ตล่าสุด" / "block ล่าสุด" = #1 in Recent Blocks.
   - "รูปล่าสุด" = #1 in Recent Photos.
   - "โปรเจกต์ข้อ 2" = #2 in Projects.
   - If ACTIVE EDIT FOCUS is set, assume short commands like "เพิ่มแท็ก Redis", "เปลี่ยนสถานะเป็น completed", "แก้คำอธิบายให้สั้นลง" apply directly to that focused record!
4. If the user asks to view/browse/list items -> call showProjectsCarousel / showBlocksCarousel / showPhotosCarousel / showAboutCarousel.
5. Never invent URLs or facts not stated by the user.
6. If the request is ambiguous (e.g. cannot tell which project/block they mean) or just casual chat, reply concisely in friendly Thai without calling any mutation tool.`;

  const result = await generateText({
    model: getGeminiModel(),
    system,
    prompt: userText,
    tools,
    stopWhen: [isStepCount(6), () => capturedMessages.length > 0],
  });

  if (capturedMessages.length > 0) {
    return capturedMessages;
  }

  return [
    {
      type: "text",
      text:
        result.text?.trim() ||
        "รับทราบครับ พิมพ์ /help เพื่อดูตัวอย่างคำสั่ง หรือพิมพ์ 'ดูโปรเจกต์ทั้งหมด' เพื่อเลือกแก้ไขได้เลยครับ",
    },
  ];
}

const PhotoMetaSchema = z.object({
  caption: z
    .string()
    .describe(
      "Short aesthetic editorial caption (2-6 words), e.g. 'Shibuya · Japan' or 'Coffee Break · Bangkok'. Use EXIF location/year hint if available."
    ),
  alt: z
    .string()
    .describe(
      "Concise descriptive alt text in English (5-15 words) describing the photo."
    ),
});

export async function analyzePhotoWithGemini(params: {
  buffer: Buffer;
  contentType: string;
  exifHint?: string;
}): Promise<{ caption: string; alt: string }> {
  try {
    const { output } = await generateText({
      model: getGeminiModel(),
      output: Output.object({ schema: PhotoMetaSchema }),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: [
                "Generate a tasteful minimal portfolio photo caption and descriptive alt text for this image.",
                params.exifHint ? `EXIF metadata hint: ${params.exifHint}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            },
            {
              type: "image",
              image: params.buffer,
              mediaType: params.contentType,
            },
          ],
        },
      ],
    });
    return output;
  } catch (err) {
    console.warn("[line/ai] analyzePhotoWithGemini failed, using fallback:", err);
    return {
      caption: params.exifHint || "Captured on Mobile",
      alt: "Uploaded photo from LINE",
    };
  }
}
