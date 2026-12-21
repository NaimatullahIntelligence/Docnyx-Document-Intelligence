import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { workflows, workflowRuns } from "@/lib/schema/automation";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { workflowUpdateSchema } from "@/lib/server/workflow-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your workflows." }, 401);
  }

  const { id } = await params;

  try {
    const rows = await db
      .select()
      .from(workflows)
      .where(and(eq(workflows.id, id), eq(workflows.userId, user.id)))
      .limit(1);

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That workflow was not found." }, 404);
    }

    const runs = await db
      .select()
      .from(workflowRuns)
      .where(and(eq(workflowRuns.workflowId, id), eq(workflowRuns.userId, user.id)))
      .orderBy(eq(workflowRuns.createdAt, workflowRuns.createdAt))
      .limit(20);

    return jsonResponse({ ok: true, workflow: rows[0], runs });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the workflow.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to edit workflows." }, 401);
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = workflowUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Those workflow changes are not valid." }, 400);
  }

  try {
    const rows = await db
      .update(workflows)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(workflows.id, id), eq(workflows.userId, user.id)))
      .returning();

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That workflow was not found." }, 404);
    }

    return jsonResponse({ ok: true, workflow: rows[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the workflow.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to delete workflows." }, 401);
  }

  const { id } = await params;

  try {
    const rows = await db
      .delete(workflows)
      .where(and(eq(workflows.id, id), eq(workflows.userId, user.id)))
      .returning({ id: workflows.id });

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That workflow was not found." }, 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the workflow.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
