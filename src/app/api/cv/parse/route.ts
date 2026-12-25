import { decodeFiles, jsonResponse, UploadError } from "@/lib/server/files";
import { cvParseSchema } from "@/lib/cv/schema";
import { parseCvText } from "@/lib/cv/analysis";
import { extractCvText } from "@/lib/cv/extract";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Imports an existing CV (PDF, DOCX or TXT) and converts it into the
 * structured CV model used by the builder. The parser is deterministic — it
 * never invents content — and reports how much it could read.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("cv-parse"));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvParseSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Upload a PDF, DOCX or TXT CV to import." }, 400);
  }

  try {
    let text = parsed.data.text ?? "";

    if (!text.trim() && parsed.data.files?.length) {
      const files = decodeFiles(parsed.data.files);
      const parts: string[] = [];
      for (const file of files) {
        parts.push(await extractCvText(file.data, file.name, file.mime));
      }
      text = parts.join("\n\n");
    }

    if (!text.trim()) {
      return jsonResponse(
        { ok: false, error: "No readable text was found. If the PDF is scanned, run it through OCR first." },
        400,
      );
    }

    const result = parseCvText(text, parsed.data.name ?? "Imported CV");

    return jsonResponse({
      ok: true,
      cv: result.cv,
      confidence: result.confidence,
      notes: result.notes,
      characters: text.length,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message }, error.status);
    }
    const message = error instanceof Error ? error.message : "Could not import that CV.";
    return jsonResponse({ ok: false, error: message }, 400);
  }
}
