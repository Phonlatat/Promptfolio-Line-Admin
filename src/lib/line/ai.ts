import { generateText, Output } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";
import type { LinePendingAction } from "@prisma/client";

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

export async function probeGemini(): Promise<{
  ok: boolean;
  model: string;
  error?: string;
}> {
  const model = cleanEnv(process.env.GEMINI_MODEL) || DEFAULT_MODEL;
  try {
    const { text } = await generateText({
      model: getGeminiModel(),
      prompt: "Reply with OK",
    });
    return { ok: Boolean(text), model };
  } catch (err) {
    return {
      ok: false,
      model,
      error: err instanceof Error ? err.message.slice(0, 300) : "unknown error",
    };
  }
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

export const LineIntentSchema = z.object({
  intent: z
    .enum([
      "create_block",
      "create_project",
      "update_project",
      "edit_pending_draft",
      "list_projects",
      "list_blocks",
      "help",
      "chat",
    ])
    .describe(
      "Choose the user's primary intent. Use edit_pending_draft if there is an active pending draft and the user asks to tweak/change/edit its fields (e.g. title, body, tag, caption, alt, status, url)."
    ),
  replyText: z
    .string()
    .describe(
      "Short, helpful reply in Thai. Used directly for chat/help or when clarifying missing details."
    ),
  blockDraft: z
    .object({
      tag: z
        .string()
        .describe(
          "Short category tag such as Note, DevLog, Idea, Prompt, Learning, or Architecture."
        ),
      date: z
        .string()
        .describe("Display date like 'May 2026' or 'Dec 2026'."),
      title: z.string().describe("Concise, polished title (Thai or English matching user)."),
      body: z
        .string()
        .describe("Clean, well-structured paragraph(s) expanding or polishing the user's raw note."),
    })
    .nullable()
    .describe("Populated when intent is create_block or when editing a pending create_block draft."),
  projectDraft: z
    .object({
      title: z.string(),
      description: z.string().describe("Concise 1-2 sentence summary."),
      longDescription: z.string().nullable(),
      status: z.enum(["planning", "in-progress", "completed"]),
      tags: z.array(z.string()).describe("Tech stack tags, e.g. Next.js, Supabase, TypeScript."),
      startDate: z.string().describe("YYYY-MM-DD"),
      endDate: z.string().nullable(),
      featured: z.boolean(),
      githubUrl: z.string().nullable(),
      liveUrl: z.string().nullable(),
      demoUrl: z.string().nullable(),
    })
    .nullable()
    .describe("Populated when intent is create_project or when editing a pending create_project draft."),
  projectUpdate: z
    .object({
      projectId: z
        .string()
        .describe("Exact id from the existing projects list provided in context."),
      projectTitle: z.string().describe("Current title of the matched project."),
      title: z.string().nullable(),
      description: z.string().nullable(),
      longDescription: z.string().nullable(),
      status: z.enum(["planning", "in-progress", "completed"]).nullable(),
      tags: z.array(z.string()).nullable(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      featured: z.boolean().nullable(),
      githubUrl: z.string().nullable(),
      liveUrl: z.string().nullable(),
      demoUrl: z.string().nullable(),
    })
    .nullable()
    .describe("Populated when intent is update_project or when editing a pending update_project draft."),
  photoDraftUpdate: z
    .object({
      caption: z.string().nullable(),
      alt: z.string().nullable(),
      inSlideshow: z.boolean().nullable(),
    })
    .nullable()
    .describe("Populated when intent is edit_pending_draft and the active pending draft is create_photo."),
});

export type LineIntentResult = z.infer<typeof LineIntentSchema>;

export interface ProjectSummaryForAI {
  id: string;
  title: string;
  status: string;
  tags: string[];
  featured: boolean;
}

export interface BlockSummaryForAI {
  id: string;
  tag: string;
  title: string;
  date: string;
}

export async function parseLineCommandWithGemini(params: {
  userText: string;
  projects: ProjectSummaryForAI[];
  recentBlocks: BlockSummaryForAI[];
  activePending: LinePendingAction | null;
}): Promise<LineIntentResult> {
  const { isoDate, monthYear } = getBangkokDateInfo();

  const projectsContext =
    params.projects.length > 0
      ? params.projects
          .map(
            (p) =>
              `- id="${p.id}" | title="${p.title}" | status=${p.status} | featured=${p.featured} | tags=[${p.tags.join(", ")}]`
          )
          .join("\n")
      : "(no projects yet)";

  const blocksContext =
    params.recentBlocks.length > 0
      ? params.recentBlocks
          .map((b) => `- [${b.tag}] "${b.title}" (${b.date})`)
          .join("\n")
      : "(no blocks yet)";

  const pendingContext = params.activePending
    ? `Active pending draft (id="${params.activePending.id}", type="${params.activePending.actionType}"):\n${JSON.stringify(params.activePending.payload, null, 2)}`
    : "No active pending draft.";

  const system = `You are the AI remote admin assistant for "Promptfolio", a personal software engineer portfolio & CMS controlled via LINE.

Current date (Bangkok): ${isoDate} (display month: ${monthYear}).

Existing Projects in DB:
${projectsContext}

Recent Blocks in DB:
${blocksContext}

${pendingContext}

Rules:
1. Understand natural Thai and English commands from the site owner.
2. When the user wants to jot down a note, thought, devlog, or prompt insight -> choose intent="create_block" and polish it into a clean, natural Block (keep the user's voice and language; use date="${monthYear}" unless specified).
3. When the user wants to add a new project -> choose intent="create_project", default startDate="${isoDate}", status="planning" unless stated, featured=false unless stated.
4. When the user wants to update an existing project (e.g. mark completed, change tags, add liveUrl/githubUrl, toggle featured) -> match the project from the Existing Projects list by exact projectId and choose intent="update_project". Only populate fields that are being changed (set unchanged fields to null). If no project clearly matches, use intent="chat" and ask which project they mean.
5. If there IS an active pending draft and the user says something like "แก้หัวข้อเป็น...", "เปลี่ยน tag เป็น...", "เปลี่ยนแคปชันเป็น...", "ใส่ slideshow ด้วย", "เพิ่มแท็ก Tailwind" -> choose intent="edit_pending_draft" and return the updated full draft in the matching draft field (blockDraft / projectDraft / projectUpdate / photoDraftUpdate).
6. If the user asks to see/list projects -> intent="list_projects".
7. If the user asks to see/list blocks/notes -> intent="list_blocks".
8. If the user asks what commands exist / help -> intent="help".
9. Never invent URLs that the user did not provide. Leave unspecified optional fields as null.`;

  const { output } = await generateText({
    model: getGeminiModel(),
    output: Output.object({ schema: LineIntentSchema }),
    system,
    prompt: params.userText,
  });

  return output;
}

const PhotoMetaSchema = z.object({
  caption: z
    .string()
    .describe(
      "Short aesthetic editorial caption (2-6 words), e.g. 'Shibuya · Japan' or 'Coffee Break · Bangkok'. Use EXIF location/year hint if available."
    ),
  alt: z
    .string()
    .describe("Concise descriptive alt text in English (5-15 words) describing the photo."),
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
