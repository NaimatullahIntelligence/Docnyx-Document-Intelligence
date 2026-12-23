import { jsonResponse } from "@/lib/server/files";
import { cvDocumentSchema } from "@/lib/cv/schema";
import { analyseCv } from "@/lib/cv/analysis";
import { atsAudit } from "@/lib/cv/ats";
import { countWords } from "@/lib/cv/model";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Deterministic CV quality review: structure, clarity, evidence and consistency. */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-analyze"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvDocumentSchema.safeParse((body as { cv?: unknown })?.cv ?? body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The CV data is incomplete." }, 400);
  }

  const analysis = analyseCv(parsed.data);
  const ats = atsAudit(parsed.data);

  return jsonResponse({
    ok: true,
    findings: analysis.findings,
    score: analysis.score,
    checklist: analysis.checklist,
    words: countWords(parsed.data),
    sections: parsed.data.sections.filter((section) => section.visible).length,
    ats,
  });
}
