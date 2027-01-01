import { createGoogle } from "@ai-sdk/google";
import type { GoogleLanguageModelOptions } from "@ai-sdk/google";

/**
 * Optimal fallback ladder for Promptfolio's workload (structured JSON CRUD,
 * GitHub README case studies, Thai/EN Q&A, and 512px gallery photo captions):
 *
 * Ordered from highest Free Tier stability + lowest token burn -> stepping across
 * independent model pools so 429 quota or 503 "high demand" spikes recover seamlessly.
 */
const FALLBACK_MODELS = [
  "gemini-2.5-flash-lite", // #1 GA stable, cheapest, highest free quota, thinkingBudget=0
  "gemini-3.5-flash-lite", // #2 Next-gen lite pool (thinkingLevel=minimal)
  "gemini-3.1-flash-lite-preview", // #3 Separate lite preview pool
  "gemini-2.5-flash", // #4 GA full Flash pool (thinkingBudget=0)
  "gemini-3.5-flash", // #5 Next-gen full Flash pool
  "gemini-3-flash-preview", // #6 Gemini 3 Flash preview pool
  "gemini-3.6-flash", // #7 Final high-capacity fallback pool
] as const;

const BUDGET_ZERO_MODELS = new Set<string>([
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
]);

const LEVEL_MINIMAL_MODELS = new Set<string>([
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite-preview",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
  "gemini-3.6-flash",
]);

export type GeminiProviderOptions = {
  google: GoogleLanguageModelOptions;
};

export function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

export function getGeminiApiKey(): string {
  return cleanEnv(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

export function getGeminiModelCandidates(): string[] {
  const configured = cleanEnv(process.env.GEMINI_MODEL);
  const list = configured
    ? [configured, ...FALLBACK_MODELS]
    : [...FALLBACK_MODELS];
  return Array.from(new Set(list));
}

/**
 * Turns off or minimizes hidden thinking tokens per model so output quota and
 * latency are spent exclusively on actual JSON/Markdown responses.
 */
export function getLowTokenProviderOptions(
  modelId: string
): GeminiProviderOptions | undefined {
  if (BUDGET_ZERO_MODELS.has(modelId)) {
    return {
      google: {
        thinkingConfig: { thinkingBudget: 0 },
      },
    };
  }
  if (LEVEL_MINIMAL_MODELS.has(modelId)) {
    return {
      google: {
        thinkingConfig: { thinkingLevel: "minimal" },
      },
    };
  }
  return undefined;
}

function extractStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const rec = err as Record<string, unknown>;
  if (typeof rec.statusCode === "number") return rec.statusCode;
  if (typeof rec.status === "number") return rec.status;
  if (rec.cause && typeof rec.cause === "object") {
    const cause = rec.cause as Record<string, unknown>;
    if (typeof cause.statusCode === "number") return cause.statusCode;
    if (typeof cause.status === "number") return cause.status;
  }
  return undefined;
}

function extractErrorText(err: unknown): string {
  if (!err) return "";
  if (err instanceof Error) {
    const parts = [err.message];
    const rec = err as unknown as Record<string, unknown>;
    if (typeof rec.responseBody === "string") parts.push(rec.responseBody);
    if (rec.cause instanceof Error) parts.push(rec.cause.message);
    return parts.join(" ").toLowerCase();
  }
  return String(err).toLowerCase();
}

export function isQuotaError(err: unknown): boolean {
  const status = extractStatusCode(err);
  if (status === 429) return true;
  const msg = extractErrorText(err);
  return (
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("429") ||
    msg.includes("too many requests")
  );
}

export function isHighDemandError(err: unknown): boolean {
  const status = extractStatusCode(err);
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = extractErrorText(err);
  return (
    msg.includes("high demand") ||
    msg.includes("spikes in demand") ||
    msg.includes("try again later") ||
    msg.includes("temporarily") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("capacity") ||
    msg.includes("busy") ||
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("504") ||
    msg.includes("deadline") ||
    msg.includes("timed out") ||
    msg.includes("timeout")
  );
}

export function isQuotaOrModelError(err: unknown): boolean {
  if (!err) return false;
  if (isQuotaError(err) || isHighDemandError(err)) return true;

  const status = extractStatusCode(err);
  if (status === 404 || status === 408) return true;

  if (typeof err === "object" && (err as Record<string, unknown>).isRetryable === true) {
    return true;
  }

  const msg = extractErrorText(err);
  return (
    msg.includes("not found") ||
    msg.includes("404") ||
    msg.includes("deprecated") ||
    msg.includes("not supported") ||
    msg.includes("does not exist") ||
    msg.includes("internal")
  );
}

/**
 * Runs a Gemini operation across fallback Flash/Flash-Lite pools automatically
 * when a single model hits quota (429), high demand (503), or is unavailable.
 */
export async function withGeminiFallback<T>(
  run: (
    model: ReturnType<ReturnType<typeof createGoogle>>,
    modelId: string,
    providerOptions: GeminiProviderOptions | undefined
  ) => Promise<T>
): Promise<{ result: T; modelId: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not configured");
  }

  const provider = createGoogle({ apiKey });
  const candidates = getGeminiModelCandidates();
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const modelId = candidates[i];
    const providerOptions = getLowTokenProviderOptions(modelId);
    try {
      const result = await run(provider(modelId), modelId, providerOptions);
      return { result, modelId };
    } catch (err) {
      lastError = err;
      const hasNext = i < candidates.length - 1;
      if (hasNext && isQuotaOrModelError(err)) {
        console.warn(
          `[gemini] model "${modelId}" failed (${err instanceof Error ? err.message.slice(0, 140) : "error"}), trying next fallback...`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("All Gemini fallback models failed");
}
