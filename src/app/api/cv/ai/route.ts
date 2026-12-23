import { jsonResponse } from "@/lib/server/files";
import { cvJobSchema } from "@/lib/cv/schema";
import { tailorCv, writeCoverLetter } from "@/lib/cv/ai";
import { aiConfigured } from "@/lib/ai/provider";
import { aiRule, consumeAiBudget, enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI-assisted tailoring and cover-letter drafting. The provider is instructed
 * never to invent experience; when no provider is connected the deterministic
 * keyword comparison is returned instead.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, aiRule("cv-ai"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvJobSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Paste the job description and include your CV." }, 400);
  }

  const mode = (body as { mode?: string })?.mode ?? "tailor";

  if (aiConfigured()) {
    const budgetLimited = consumeAiBudget();
    if (budgetLimited) return budgetLimited;
  }

  try {
    if (mode === "cover-letter") {
      const result = await writeCoverLetter(
        parsed.data.cv,
        parsed.data.jobDescription,
        parsed.data.jobTitle ?? "",
        parsed.data.company ?? "",
      );
      return jsonResponse(
        result.ok ? { ...result, ok: true } : { ok: false, error: result.error },
        result.ok ? 200 : 400,
      );
    }

    const result = await tailorCv(parsed.data.cv, parsed.data.jobDescription, parsed.data.jobTitle ?? "");
    return jsonResponse(
        result.ok ? { ...result, ok: true } : { ok: false, error: result.error },
        result.ok ? 200 : 400,
      );
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI request failed.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
