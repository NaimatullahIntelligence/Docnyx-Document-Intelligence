import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { cvs } from "@/lib/schema/cv";
import { CvVersions } from "@/components/cv/cv-versions";
import { PageHeader, PageShell } from "@/components/page-header";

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
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
          { label: "My CVs" },
        ]}
        title="My CV versions"
        description="Keep one CV per role you are applying for. Duplicate a version before tailoring it, so the original stays intact. Saved CVs are private to your account and can be deleted at any time."
      />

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
    </PageShell>
  );
}
