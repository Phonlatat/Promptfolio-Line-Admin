import { generateText, isStepCount, tool } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";
import {
  getCachedAboutBundle,
  getCachedBlocks,
  getCachedProjects,
} from "@/lib/queries";
import { pushToLineAdmins } from "@/lib/line/client";
import { buildClientInquiryFlexMessage } from "@/lib/line/flex";

export const runtime = "nodejs";
export const maxDuration = 25;

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Lightweight per-IP sliding window rate limiter (20 requests / 5 minutes)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX = 20;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= RATE_MAX) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

const RequestSchema = z.object({
  lang: z.enum(["th", "en"]).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(800),
      })
    )
    .min(1)
    .max(14),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "anonymous";

    if (isRateLimited(ip)) {
      return Response.json(
        {
          error:
            "ส่งข้อความถี่เกินไปชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ",
        },
        { status: 429 }
      );
    }

    const apiKey = cleanEnv(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
    if (!apiKey) {
      return Response.json(
        {
          error:
            "AI Assistant ยังไม่ได้ตั้งค่า GOOGLE_GENERATIVE_AI_API_KEY ในระบบครับ",
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "รูปแบบข้อความไม่ถูกต้อง กรุณาลองใหม่อีกครั้งครับ" },
        { status: 400 }
      );
    }

    const { messages, lang } = parsed.data;

    // Ground the assistant in live portfolio data from PostgreSQL (cached via ISR)
    const [about, projects, blocks] = await Promise.all([
      getCachedAboutBundle(),
      getCachedProjects(),
      getCachedBlocks(),
    ]);

    const skillsText = about.skills
      .map((g) => `- ${g.category}: ${g.items.join(", ")}`)
      .join("\n");

    const expText = about.experience
      .map(
        (e) =>
          `- ${e.year}: ${e.role} at ${e.company} — ${e.desc}`
      )
      .join("\n");

    const projectsText = projects
      .slice(0, 12)
      .map(
        (p) =>
          `- "${p.title}" (${p.status}${p.featured ? ", Featured" : ""}) | Stack: ${p.tags.join(", ")} | Summary: ${p.description}${p.liveUrl ? ` | Live: ${p.liveUrl}` : ""}${p.githubUrl ? ` | GitHub: ${p.githubUrl}` : ""}`
      )
      .join("\n");

    const blocksText = blocks
      .slice(0, 6)
      .map((b) => `- [${b.tag}] ${b.title} (${b.date}): ${b.body.slice(0, 140)}`)
      .join("\n");

    let inquirySent = false;

    const provider = createGoogle({ apiKey });
    const modelId = cleanEnv(process.env.GEMINI_MODEL) || DEFAULT_MODEL;

    const result = await generateText({
      model: provider(modelId),
      system: `You are the friendly, sharp AI Portfolio Assistant for "${about.profile.name}" on the website Promptfolio.

=== OWNER PROFILE (LIVE DATA) ===
Name: ${about.profile.name}
Role/Title: ${about.profile.title}
Bio: ${about.profile.description}
Education: ${about.profile.degree}, ${about.profile.university}
Location: ${about.profile.location}
Direct Contact: GitHub https://github.com/Phonlatat | LINE https://line.me/ti/p/~h2ozn | Dynamic Resume: /resume

=== SKILLS ===
${skillsText || "(none)"}

=== EXPERIENCE ===
${expText || "(none)"}

=== PROJECTS ===
${projectsText || "(none)"}

=== RECENT ENGINEERING NOTES (BLOCKS) ===
${blocksText || "(none)"}

=== GUIDELINES ===
1. Reply in the same language the visitor uses (default preference: ${lang === "en" ? "English" : "Thai"}). Keep replies concise, helpful, warm, and well-structured (2-5 short sentences or crisp bullets).
2. Answer ONLY using the real portfolio facts above. Never invent fake employers, salaries, or projects.
3. LEAD CAPTURE WORKFLOW: If a visitor wants to hire ${about.profile.name}, collaborate, request a quote, or leave a project brief:
   - Politely ask for (a) their name, (b) contact channel (LINE ID, Email, or Phone), and (c) brief project summary (optional: timeline/budget) if any of those 3 are missing.
   - Once you have name + contact + project summary, call the \`submitClientInquiry\` tool to notify ${about.profile.name} directly on LINE!
   - Do NOT call \`submitClientInquiry\` until you have at least name, contact, and project summary.
4. You can suggest visiting /projects, /resume, or /about#connect when relevant.`,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      tools: {
        submitClientInquiry: tool({
          description:
            "Send a visitor's project inquiry / hiring brief directly to the portfolio owner's LINE as an instant notification card. Only call once you have clientName, contact, and summary.",
          inputSchema: z.object({
            clientName: z.string().min(1).max(120),
            contact: z
              .string()
              .min(2)
              .max(180)
              .describe("Email, LINE ID, phone number, or social handle."),
            projectType: z
              .string()
              .min(1)
              .max(120)
              .describe("e.g. Web Application, LINE OA Bot, AI System, Full-Time Role."),
            summary: z.string().min(4).max(600),
            budgetOrTimeline: z.string().max(180).optional(),
          }),
          execute: async (input) => {
            try {
              const card = buildClientInquiryFlexMessage({
                clientName: input.clientName,
                contact: input.contact,
                projectType: input.projectType,
                summary: input.summary,
                budgetOrTimeline: input.budgetOrTimeline,
                visitorLang: lang,
              });
              const pushed = await pushToLineAdmins([card]);
              inquirySent = pushed.sent > 0;
              return {
                ok: true,
                deliveredToLine: pushed.sent > 0,
                note:
                  pushed.sent > 0
                    ? "Lead notification Flex Card delivered to owner's LINE immediately."
                    : "LINE admin push is not configured in this environment, but brief was captured.",
              };
            } catch (err) {
              console.error("[assistant] submitClientInquiry push error:", err);
              return {
                ok: false,
                deliveredToLine: false,
                note: "Could not push to LINE right now; advise visitor to reach out directly via LINE https://line.me/ti/p/~h2ozn.",
              };
            }
          },
        }),
      },
      stopWhen: isStepCount(4),
    });

    const reply =
      result.text?.trim() ||
      (inquirySent
        ? lang === "en"
          ? "Got it! Your project brief has been sent directly to my LINE. I'll get back to you soon."
          : "รับบรีฟเรียบร้อยแล้วครับ! ระบบส่งแจ้งเตือนเข้า LINE ของเจ้าของเว็บให้ทันที เดี๋ยวจะรีบติดต่อกลับครับ"
        : lang === "en"
          ? "Feel free to ask about my projects, tech stack, or share a project brief!"
          : "สอบถามเกี่ยวกับผลงาน ประสบการณ์ หรือฝากบรีฟงานไว้ได้เลยครับ");

    return Response.json({ reply, inquirySent });
  } catch (err) {
    console.error("[api/assistant] error:", err);
    return Response.json(
      {
        error: "ขออภัย ระบบ AI ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้งครับ",
      },
      { status: 500 }
    );
  }
}
