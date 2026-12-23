import { jsonResponse } from "@/lib/server/files";
import { cvJobSchema } from "@/lib/cv/schema";
import { buildInterviewPrep } from "@/lib/cv/interview";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Returns practice interview prompts derived from the CV and job description.
 * Deterministic and available without an AI provider.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-interview"));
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
      { ok: false, error: "Paste the job description and include your CV before preparing questions." },
      400,
    );
  }

  const prep = buildInterviewPrep(parsed.data.cv, {
    title: parsed.data.jobTitle,
    company: parsed.data.company,
    text: parsed.data.jobDescription,
  });

  return jsonResponse({ ok: true, ...prep });
}
