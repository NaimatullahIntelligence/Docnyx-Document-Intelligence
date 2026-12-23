import { jsonResponse } from "@/lib/server/files";
import { cvJobSchema } from "@/lib/cv/schema";
import { matchJob } from "@/lib/cv/job-match";
import { atsAudit } from "@/lib/cv/ats";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Compares a CV against a job description. Everything reported here is derived
 * from the CV text itself — no scores are invented.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-match"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvJobSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { ok: false, error: "Paste the job description and include your CV before comparing." },
      400,
    );
  }

  const match = matchJob(parsed.data.cv, {
    title: parsed.data.jobTitle,
    company: parsed.data.company,
    text: parsed.data.jobDescription,
  });
  const ats = atsAudit(parsed.data.cv, { jobDescription: parsed.data.jobDescription });

  return jsonResponse({ ok: true, ...match, ats });
}
