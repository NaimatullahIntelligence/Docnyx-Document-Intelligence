import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { workflows } from "@/lib/schema/automation";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { workflowSchema } from "@/lib/server/workflow-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your workflows." }, 401);
  }

  try {
    const rows = await db
      .select()
      .from(workflows)
      .where(eq(workflows.userId, user.id))
      .orderBy(desc(workflows.createdAt))
      .limit(100);

    return jsonResponse({ ok: true, workflows: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your workflows.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to create workflows." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = workflowSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Give the workflow a name and at least one step." }, 400);
  }

  try {
    const [row] = await db
      .insert(workflows)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        trigger: parsed.data.trigger,
        steps: parsed.data.steps,
        enabled: parsed.data.enabled,
      })
      .returning();

    return jsonResponse({ ok: true, workflow: row }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create the workflow.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
