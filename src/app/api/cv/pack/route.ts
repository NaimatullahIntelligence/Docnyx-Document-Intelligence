import { base64, jsonResponse } from "@/lib/server/files";
import { cvPackSchema } from "@/lib/cv/schema";
import { buildApplicationPack } from "@/lib/cv/pack";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bundles a tailored CV and its cover letter into a single ZIP download. */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-pack"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvPackSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The CV or cover letter data is incomplete." }, 400);
  }

  try {
    const pack = await buildApplicationPack(parsed.data.cv, parsed.data.letter, parsed.data.format);
    return jsonResponse({
      ok: true,
      files: [{ name: pack.name, mime: pack.mime, data: base64(pack.data) }],
      meta: { contents: pack.contents, format: parsed.data.format },
      warnings: pack.warnings.length ? pack.warnings : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not build the application pack.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
