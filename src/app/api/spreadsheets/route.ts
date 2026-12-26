import { analyzeWorkbook } from "@/lib/sheets/analyze";
import { base64, decodeFiles, jsonResponse, UploadError, clientInputError } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("spreadsheets"));
  if (limited) return limited;

  let body: { files?: { name: string; data: string }[] };
  try {
    body = (await request.json()) as { files?: { name: string; data: string }[] };
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    const analyses = await Promise.all(files.map((file) => analyzeWorkbook(file.name, file.data)));

    return jsonResponse({
      ok: true,
      op: "analyzeSpreadsheet",
      result: { workbooks: analyses },
      files: [
        {
          name: "docnyx-analysis.json",
          mime: "application/json",
          data: base64(new TextEncoder().encode(JSON.stringify(analyses, null, 2))),
        },
      ],
      warnings: analyses.some((analysis) => analysis.sheets.length === 0)
        ? ["At least one file contained no readable rows."]
        : [],
      meta: {
        files: analyses.length,
        rows: analyses.reduce((acc, analysis) => acc + analysis.totals.rows, 0),
        sheets: analyses.reduce((acc, analysis) => acc + analysis.sheets.length, 0),
      },
      timingMs: Date.now() - started,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const client = clientInputError(error);
    if (client) {
      return jsonResponse({ ok: false, error: client.message, timingMs: Date.now() - started }, client.status);
    }
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
