import { operationWeight, runOperation } from "@/lib/server/operations";
import { decodeFiles, jsonResponse, UploadError } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import { BusyError, withProcessingSlot } from "@/lib/server/limits";
import { PdfError } from "@/lib/pdf/ops";
import { enforcePlanLimit } from "@/lib/server/plan-limits";
import { PlanLimitError } from "@/lib/billing/enforcement";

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
    await enforcePlanLimit("conversions", 1);
    const { outputs, warnings, meta, cached } = await withProcessingSlot(
      operationWeight(body.op),
      body.op,
      () => runOperation(body.op, files, body.options ?? {}),
    );

    return jsonResponse({
      ok: true,
      op: body.op,
      files: outputs,
      warnings,
      meta,
      cached: Boolean(cached),
      timingMs: Date.now() - started,
    });
  } catch (error) {
    if (error instanceof BusyError) {
      return jsonResponse(
        { ok: false, error: error.message, retryAfterSeconds: error.retryAfterSeconds, timingMs: Date.now() - started },
        503,
        { "retry-after": String(error.retryAfterSeconds) },
      );
    }
    if (error instanceof PlanLimitError) {
      return jsonResponse({ ok: false, error: error.message, code: error.code, limit: error.decision.limit, used: error.decision.used, planId: error.decision.planId, timingMs: Date.now() - started }, 429);
    }
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const message = error instanceof Error ? error.message : "Processing failed.";
    const status = error instanceof PdfError ? 422 : 500;
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, status);
  }
}
