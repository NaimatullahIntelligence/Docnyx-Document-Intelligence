import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { documents } from "@/lib/schema/documents";
import { jsonResponse } from "@/lib/server/files";
import { insertDocumentSchema } from "@/lib/server/document-schema";
import { getSessionUser } from "@/lib/server/session";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your documents." }, 401);
  }

  try {
    const rows = await db
      .select()
      .from(documents)
      .where(eq(documents.userId, user.id))
      .orderBy(desc(documents.createdAt))
      .limit(200);

    return jsonResponse({ ok: true, documents: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your documents.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, processingRule("documents-save"));
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to save documents." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = insertDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The document details are incomplete." }, 400);
  }

  try {
    const [row] = await db
      .insert(documents)
      .values({ ...parsed.data, id: crypto.randomUUID(), userId: user.id })
      .returning();

    return jsonResponse({ ok: true, document: row }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the document.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to delete documents." }, 401);
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return jsonResponse({ ok: false, error: "Choose a document to delete." }, 400);
  }

  try {
    const deleted = await db
      .delete(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, user.id)))
      .returning({ id: documents.id });

    if (deleted.length === 0) {
      return jsonResponse({ ok: false, error: "That document was not found." }, 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the document.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
