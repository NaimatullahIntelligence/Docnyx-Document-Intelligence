import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { documents } from "@/lib/schema/documents";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import { copyName } from "@/lib/documents/duplicate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Duplicate a document (Stage 6I). Server copy action over the existing
 * documents table — no schema change. Only the owner's own document can
 * be copied; the original is never modified.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(request, processingRule("documents-save"));
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to copy documents." }, 401);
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

    const original = rows[0];
    const mine = await db
      .select({ name: documents.name })
      .from(documents)
      .where(eq(documents.userId, user.id));

    const [row] = await db
      .insert(documents)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        name: copyName(original.name, mine.map((entry) => entry.name)),
        tool: original.tool,
        toolLabel: original.toolLabel,
        size: original.size,
        pages: original.pages,
        status: original.status,
        note: original.note,
        preview: original.preview,
      })
      .returning();

    return jsonResponse({ ok: true, document: row }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not copy the document.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
