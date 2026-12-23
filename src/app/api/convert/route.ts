import { runOperation } from "@/lib/server/operations";
import { decodeFiles, jsonResponse } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import { PdfError } from "@/lib/pdf/ops";

export const runtime = "nodejs";
export const maxDuration = 120;

type ConvertRequest = {
  op: string;
  files?: { name: string; data: string }[];
  options?: Record<string, unknown>;
};

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("convert"));
  if (limited) return limited;

  let body: ConvertRequest;
  try {
    body = (await request.json()) as ConvertRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    const { outputs, warnings, meta } = await runOperation(body.op, files, body.options ?? {});

    return jsonResponse({
      ok: true,
      op: body.op,
      files: outputs,
      warnings,
      meta,
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed.";
    const status = error instanceof PdfError ? 422 : 500;
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, status);
  }
}
