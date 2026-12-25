import { generateDocument, type GenerationSpec } from "@/lib/generate/studio";
import { base64, jsonResponse, clientInputError } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("generate"));
  if (limited) return limited;

  let spec: GenerationSpec;
  try {
    spec = (await request.json()) as GenerationSpec;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    if (!spec.title?.trim()) {
      return jsonResponse({ ok: false, error: "Give the document a title." }, 400);
    }
    if (!spec.format || !["docx", "xlsx", "pptx", "pdf"].includes(spec.format)) {
      return jsonResponse({ ok: false, error: "Choose an output format." }, 400);
    }

    const output = await generateDocument({
      ...spec,
      sections: Array.isArray(spec.sections) ? spec.sections : [],
    });

    return jsonResponse({
      ok: true,
      op: "generateDocument",
      files: [{ name: output.name, mime: output.mime, data: base64(output.data) }],
      warnings: [
        "Generated documents use the selected theme. Import the result into Word, Excel or PowerPoint for further branding.",
      ],
      meta: {
        format: spec.format,
        theme: spec.theme ?? "corporate",
        tableOfContents: Boolean(spec.tableOfContents),
        charts: spec.charts?.length ?? 0,
        sections: spec.sections?.length ?? 0,
        hasTable: Boolean(spec.table?.rows?.length),
      },
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const client = clientInputError(error);
    if (client) {
      return jsonResponse({ ok: false, error: client.message, timingMs: Date.now() - started }, client.status);
    }
    const message = error instanceof Error ? error.message : "Generation failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
