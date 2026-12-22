import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { cvs } from "@/lib/schema/cv";
import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { cvSaveSchema } from "@/lib/cv/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view your CVs." }, 401);
  }

  const id = new URL(request.url).searchParams.get("id");

  try {
    if (id) {
      const [row] = await db
        .select()
        .from(cvs)
        .where(and(eq(cvs.id, id), eq(cvs.userId, user.id)))
        .limit(1);

      if (!row) return jsonResponse({ ok: false, error: "That CV was not found." }, 404);
      return jsonResponse({ ok: true, cv: row });
    }

    const rows = await db
      .select({
        id: cvs.id,
        name: cvs.name,
        templateId: cvs.templateId,
        targetRole: cvs.targetRole,
        createdAt: cvs.createdAt,
        updatedAt: cvs.updatedAt,
      })
      .from(cvs)
      .where(eq(cvs.userId, user.id))
      .orderBy(desc(cvs.updatedAt))
      .limit(100);

    return jsonResponse({ ok: true, cvs: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load your CVs.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to save a CV." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const parsed = cvSaveSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ ok: false, error: "The CV is missing a name or template." }, 400);
  }

  try {
    const payload = {
      name: parsed.data.name,
      templateId: parsed.data.templateId,
      targetRole: parsed.data.cv.targetRole?.trim() || null,
      content: parsed.data.cv,
    };

    if (parsed.data.id) {
      const updated = await db
        .update(cvs)
        .set({ ...payload, updatedAt: new Date() })
        .where(and(eq(cvs.id, parsed.data.id), eq(cvs.userId, user.id)))
        .returning({ id: cvs.id });

      if (updated.length === 0) {
        return jsonResponse({ ok: false, error: "That CV was not found." }, 404);
      }

      return jsonResponse({ ok: true, id: updated[0].id });
    }

    const [row] = await db
      .insert(cvs)
      .values({ ...payload, id: crypto.randomUUID(), userId: user.id })
      .returning({ id: cvs.id });

    return jsonResponse({ ok: true, id: row.id }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save that CV.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to delete CVs." }, 401);
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonResponse({ ok: false, error: "Choose a CV to delete." }, 400);

  try {
    const deleted = await db
      .delete(cvs)
      .where(and(eq(cvs.id, id), eq(cvs.userId, user.id)))
      .returning({ id: cvs.id });

    if (deleted.length === 0) {
      return jsonResponse({ ok: false, error: "That CV was not found." }, 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete that CV.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
