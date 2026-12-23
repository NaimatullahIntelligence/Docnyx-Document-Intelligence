import { jsonResponse } from "@/lib/server/files";
import { cvOutreachSchema } from "@/lib/cv/schema";
import { buildApplicationEmail, buildFollowUpEmail } from "@/lib/cv/outreach";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Deterministic application-email and follow-up-letter drafts. */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-outreach"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvOutreachSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Include your CV and choose a letter type." }, 400);
  }

  const { mode, cv, ...input } = parsed.data;
  const result = mode === "follow-up" ? buildFollowUpEmail(cv, input) : buildApplicationEmail(cv, input);
  return jsonResponse({ ok: true, result });
}
