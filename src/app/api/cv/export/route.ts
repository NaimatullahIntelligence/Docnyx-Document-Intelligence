import { jsonResponse } from "@/lib/server/files";
import { cvExportSchema } from "@/lib/cv/schema";
import { exportCv } from "@/lib/cv/export";
import { renderCvHtml } from "@/lib/cv/render";
import { resolveTemplate } from "@/lib/cv/country-templates";
import { base64 } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Exports the CV as DOCX, PDF or a standalone HTML preview. */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-export"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvExportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The CV data is incomplete." }, 400);
  }

  try {
    if (parsed.data.format === "html") {
      const html = renderCvHtml(parsed.data.cv, resolveTemplate(parsed.data.cv.templateId));
      return jsonResponse({ ok: true, files: [{ name: `${parsed.data.cv.name}.html`, mime: "text/html", data: base64(new TextEncoder().encode(html)) }] });
    }

    const output = await exportCv(parsed.data.cv, parsed.data.format);
    return jsonResponse({
      ok: true,
      files: [{ name: output.name, mime: output.mime, data: base64(output.data) }],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not export that CV.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
