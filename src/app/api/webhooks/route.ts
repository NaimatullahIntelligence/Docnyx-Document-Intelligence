import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { webhookEndpoints } from "@/lib/schema/automation";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const endpointSchema = z.object({
  url: z.string().url().max(500),
  event: z
    .enum(["workflow.completed", "workflow.failed", "document.processed", "document.failed"])
    .default("workflow.completed"),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your webhooks." }, 401);
  }

  try {
    const rows = await db
      .select({
        id: webhookEndpoints.id,
        url: webhookEndpoints.url,
        event: webhookEndpoints.event,
        enabled: webhookEndpoints.enabled,
        createdAt: webhookEndpoints.createdAt,
      })
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.userId, user.id))
      .orderBy(desc(webhookEndpoints.createdAt))
      .limit(50);

    return jsonResponse({ ok: true, endpoints: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your webhooks.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to add webhooks." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = endpointSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Enter a valid https:// webhook URL." }, 400);
  }

  if (!parsed.data.url.startsWith("https://")) {
    return jsonResponse({ ok: false, error: "Webhook URLs must use https." }, 400);
  }

  const secret = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");

  try {
    const [row] = await db
      .insert(webhookEndpoints)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        url: parsed.data.url,
        event: parsed.data.event,
        secret,
      })
      .returning({
        id: webhookEndpoints.id,
        url: webhookEndpoints.url,
        event: webhookEndpoints.event,
        enabled: webhookEndpoints.enabled,
        createdAt: webhookEndpoints.createdAt,
      });

    return jsonResponse({ ok: true, endpoint: row, secret }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add the webhook.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to remove webhooks." }, 401);
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return jsonResponse({ ok: false, error: "Choose a webhook to remove." }, 400);
  }

  try {
    const rows = await db
      .delete(webhookEndpoints)
      .where(and(eq(webhookEndpoints.id, id), eq(webhookEndpoints.userId, user.id)))
      .returning({ id: webhookEndpoints.id });

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That webhook was not found." }, 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove the webhook.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
