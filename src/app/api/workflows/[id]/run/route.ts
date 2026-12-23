import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { webhookEndpoints, workflows, workflowRuns } from "@/lib/schema/automation";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { runWorkflow, WorkflowError } from "@/lib/server/workflow";
import { deliverWebhook } from "@/lib/server/webhooks";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(request, processingRule("workflow-run"));
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to run workflows." }, 401);
  }

  const { id } = await params;

  let body: { files?: { name: string; data: string }[] };
  try {
    body = (await request.json()) as { files?: { name: string; data: string }[] };
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const rows = await db
    .select()
    .from(workflows)
    .where(and(eq(workflows.id, id), eq(workflows.userId, user.id)))
    .limit(1);

  if (rows.length === 0) {
    return jsonResponse({ ok: false, error: "That workflow was not found." }, 404);
  }

  const workflow = rows[0];
  if (!workflow.enabled) {
    return jsonResponse({ ok: false, error: "That workflow is disabled." }, 409);
  }

  const runId = crypto.randomUUID();
  const started = Date.now();

  try {
    const result = await runWorkflow(workflow.steps, body.files ?? []);

    await db.insert(workflowRuns).values({
      id: runId,
      workflowId: workflow.id,
      userId: user.id,
      status: result.status,
      steps: result.steps,
      error: result.error ?? null,
      startedAt: new Date(started),
      finishedAt: new Date(),
    });

    await notifyWebhooks(user.id, workflow.name, result.status === "completed" ? "workflow.completed" : "workflow.failed", {
      workflowId: workflow.id,
      workflowName: workflow.name,
      runId,
      status: result.status,
      steps: result.steps.map((step) => ({ op: step.op, status: step.status, timingMs: step.timingMs })),
      error: result.error ?? null,
    });

    if (result.status === "failed") {
      return jsonResponse(
        { ok: false, error: result.error, runId, steps: result.steps, warnings: result.warnings },
        422,
      );
    }

    return jsonResponse({
      ok: true,
      runId,
      steps: result.steps,
      warnings: result.warnings,
      files: result.outputs.map((output) => ({
        name: output.name,
        mime: output.mime,
        data: output.data,
      })),
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The workflow failed.";
    const status = error instanceof WorkflowError ? 400 : 500;

    await db.insert(workflowRuns).values({
      id: runId,
      workflowId: workflow.id,
      userId: user.id,
      status: "failed",
      error: message,
      startedAt: new Date(started),
      finishedAt: new Date(),
    });

    return jsonResponse({ ok: false, error: message, runId }, status);
  }
}

async function notifyWebhooks(
  userId: string,
  workflowName: string,
  event: "workflow.completed" | "workflow.failed",
  payload: Record<string, unknown>,
) {
  const endpoints = await db
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.userId, userId), eq(webhookEndpoints.enabled, true)));

  for (const endpoint of endpoints) {
    if (endpoint.event !== event) continue;
    await deliverWebhook(userId, endpoint.url, event, { workflowName, ...payload }, endpoint.secret);
  }
}
