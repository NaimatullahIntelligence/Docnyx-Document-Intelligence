import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { documents } from "@/lib/schema/documents";
import { jsonResponse } from "@/lib/server/files";
import { updateDocumentSchema } from "@/lib/server/document-schema";
import { getSessionUser } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your documents." }, 401);
  }

  const { id } = await params;

  try {
    const rows = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, user.id)))
      .limit(1);

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That document was not found." }, 404);
    }

    return jsonResponse({ ok: true, document: rows[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the document.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to edit documents." }, 401);
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = updateDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "Those changes are not valid." }, 400);
  }

  try {
    const rows = await db
      .update(documents)
      .set(parsed.data)
      .where(and(eq(documents.id, id), eq(documents.userId, user.id)))
      .returning();

    if (rows.length === 0) {
      return jsonResponse({ ok: false, error: "That document was not found." }, 404);
    }

    return jsonResponse({ ok: true, document: rows[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the document.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
