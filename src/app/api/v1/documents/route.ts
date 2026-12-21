import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { documents } from "@/lib/schema/documents";
import { jsonResponse } from "@/lib/server/files";
import { resolveOwner } from "@/lib/server/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public API v1 — the caller's document history. */
export async function GET(request: Request) {
  const owner = await resolveOwner(request);
  if (!owner) {
    return jsonResponse(
      { ok: false, error: "Provide an API key as `Authorization: Bearer dnyx_…`." },
      401,
    );
  }

  const limitParam = Number(new URL(request.url).searchParams.get("limit") ?? 50);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 50;

  try {
    const rows = await db
      .select({
        id: documents.id,
        name: documents.name,
        tool: documents.tool,
        toolLabel: documents.toolLabel,
        size: documents.size,
        pages: documents.pages,
        status: documents.status,
        note: documents.note,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .where(eq(documents.userId, owner.userId))
      .orderBy(desc(documents.createdAt))
      .limit(limit);

    return jsonResponse({ ok: true, documents: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your documents.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
