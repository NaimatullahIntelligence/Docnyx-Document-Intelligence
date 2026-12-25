import { decodeFiles, jsonResponse, UploadError } from "@/lib/server/files";
import { runOperation } from "@/lib/server/operations";
import { resolveOwner } from "@/lib/server/owner";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import { enforcePlanLimit } from "@/lib/server/plan-limits";
import { PlanLimitError } from "@/lib/billing/enforcement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Public API v1 — document conversion.
 *
 * Authenticate with `Authorization: Bearer dnyx_…` or a browser session.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("v1-convert"));
  if (limited) return limited;

  const owner = await resolveOwner(request);
  if (!owner) {
    return jsonResponse(
      { ok: false, error: "Provide an API key as `Authorization: Bearer dnyx_…`." },
      401,
    );
  }

  let body: { op?: string; files?: { name: string; data: string }[]; options?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  if (!body.op) {
    return jsonResponse({ ok: false, error: "Set `op` to the operation to run." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    await enforcePlanLimit("conversions", 1, { userId: owner.userId });
    const result = await runOperation(body.op, files, body.options ?? {});

    return jsonResponse({
      ok: true,
      op: body.op,
      files: result.outputs,
      warnings: result.warnings,
      meta: result.meta,
    });
  } catch (error) {
    if (error instanceof PlanLimitError) {
      return jsonResponse(
        { ok: false, error: error.message, code: error.code, limit: error.decision.limit, used: error.decision.used, planId: error.decision.planId },
        429,
      );
    }
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message }, error.status);
    }
    const message = error instanceof Error ? error.message : "The operation failed.";
    return jsonResponse({ ok: false, error: message }, 422);
  }
}
