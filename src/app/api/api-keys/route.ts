import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiKeys } from "@/lib/schema/automation";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { generateApiKey } from "@/lib/server/api-keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your API keys." }, 401);
  }

  try {
    const rows = await db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.userId, user.id))
      .orderBy(desc(apiKeys.createdAt))
      .limit(50);

    return jsonResponse({ ok: true, keys: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your API keys.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to create API keys." }, 401);
  }

  let name = "";
  try {
    const body = (await request.json()) as { name?: string };
    name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  } catch {
    name = "";
  }

  try {
    const key = generateApiKey();
    const [row] = await db
      .insert(apiKeys)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        name: name || key.name,
        prefix: key.prefix,
        hash: key.hash,
      })
      .returning({
        id: apiKeys.id,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        createdAt: apiKeys.createdAt,
      });

    return jsonResponse({ ok: true, key: row, secret: key.secret }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create the API key.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to revoke API keys." }, 401);
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return jsonResponse({ ok: false, error: "Choose a key to revoke." }, 400);
  }

  try {
    const rows = await db
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, user.id), isNull(apiKeys.revokedAt)))
      .returning({ id: apiKeys.id });

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That key was not found." }, 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not revoke the API key.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
