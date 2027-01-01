import { createGoogle } from "@ai-sdk/google";

const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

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

export function isQuotaOrModelError(err: unknown): boolean {
  if (!err) return false;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("429") ||
    msg.includes("too many requests") ||
    msg.includes("not found") ||
    msg.includes("404") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded")
  );
}

export function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("429") ||
    msg.includes("too many requests")
  );
}

/**
 * Runs a Gemini operation across fallback Flash models automatically when a
 * single model hits its Free Tier RPM/RPD quota or is unavailable.
 */
export async function withGeminiFallback<T>(
  run: (
    model: ReturnType<ReturnType<typeof createGoogle>>,
    modelId: string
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
    try {
      const result = await run(provider(modelId), modelId);
      return { result, modelId };
    } catch (err) {
      lastError = err;
      const hasNext = i < candidates.length - 1;
      if (hasNext && isQuotaOrModelError(err)) {
        console.warn(
          `[gemini] model "${modelId}" failed (${err instanceof Error ? err.message.slice(0, 120) : "error"}), trying next fallback...`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("All Gemini fallback models failed");
}
