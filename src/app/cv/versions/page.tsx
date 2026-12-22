import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { cvs } from "@/lib/schema/cv";
import { CvVersions } from "@/components/cv/cv-versions";

export const metadata: Metadata = {
  title: "My CV Versions — DOCNYX",
  description: "Open, duplicate or delete the CV versions saved to your DOCNYX account.",
};

export const dynamic = "force-dynamic";

export default async function CvVersionsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/auth/sign-in?redirectTo=/cv/versions");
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
    .where(eq(cvs.userId, session.user.id))
    .orderBy(desc(cvs.updatedAt))
    .limit(100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>My CVs</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My CV versions</h1>
        <p className="mt-3 text-muted-foreground">
          Keep one CV per role you are applying for. Duplicate a version before tailoring it, so the original stays
          intact. Saved CVs are private to your account and can be deleted at any time.
        </p>
      </div>

      <div className="mt-10">
        <CvVersions
          initial={rows.map((row) => ({
            id: row.id,
            name: row.name,
            templateId: row.templateId,
            targetRole: row.targetRole,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          }))}
        />
      </div>
    </div>
  );
}
