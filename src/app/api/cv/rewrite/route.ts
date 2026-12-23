import { z } from "zod";
import { jsonResponse } from "@/lib/server/files";
import { cvDocumentSchema } from "@/lib/cv/schema";
import { localBulletReview, rewriteBullets } from "@/lib/cv/ai";
import { aiConfigured } from "@/lib/ai/provider";
import { aiRule, consumeAiBudget, enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  cv: cvDocumentSchema,
  bullets: z.array(z.string().max(800)).max(40).optional(),
});

/**
 * Rewrites bullet points for clarity. Falls back to a deterministic local
 * review when no AI provider is connected, so the feature always returns
 * something useful.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, aiRule("cv-rewrite"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The CV data is incomplete." }, 400);
  }

  const bullets =
    parsed.data.bullets ??
    parsed.data.cv.experience.flatMap((item) => item.bullets).filter(Boolean);

  if (bullets.length === 0) {
    return jsonResponse({ ok: false, error: "There are no bullet points to review yet." }, 400);
  }

  if (aiConfigured()) {
    const budgetLimited = consumeAiBudget();
    if (budgetLimited) return budgetLimited;
  }

  const result = await rewriteBullets(parsed.data.cv, bullets);

  if (result.ok) {
    return jsonResponse({ ok: true, suggestions: result.suggestions });
  }

  const local = localBulletReview(bullets);
  return jsonResponse({
    ok: true,
    suggestions: [],
    review: local.review,
    notice: result.error,
  });
}
