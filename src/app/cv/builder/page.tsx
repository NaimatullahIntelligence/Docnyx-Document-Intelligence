import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { CvBuilder } from "@/components/cv/cv-builder";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_TEMPLATES_BY_ID } from "@/lib/cv/templates";
import { cvDocumentSchema } from "@/lib/cv/schema";
import type { CvDocument } from "@/lib/cv/model";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { cvs } from "@/lib/schema/cv";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CV Builder — Create a Professional CV Online",
  description:
    "Build a professional CV in your browser. Choose a template, write your content, review it for clarity and evidence, then download as PDF or Word.",
  keywords: ["cv builder", "resume builder", "create cv online", "free cv maker"],
};

export default async function CvBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; cv?: string }>;
}) {
  const { template, cv: cvId } = await searchParams;
  const templateId = template && CV_TEMPLATES_BY_ID.has(template) ? template : undefined;

  let initial: CvDocument | undefined;
  if (cvId) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(`/cv/builder?cv=${cvId}`)}`);
    }
    const [row] = await db
      .select()
      .from(cvs)
      .where(and(eq(cvs.id, cvId), eq(cvs.userId, session.user.id)))
      .limit(1);
    if (row) {
      const parsed = cvDocumentSchema.safeParse(row.content);
      if (parsed.success) initial = parsed.data;
    }
  }

  return (
    <PageShell width="wide">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
          { label: "Builder" },
        ]}
        title="CV builder"
        description="Write your CV once, keep every version, and export it as PDF or Word. Nothing is sent to an AI provider unless you explicitly ask for it."
        actions={
          <Link
            href="/cv/versions"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            My saved CVs
          </Link>
        }
      />

      <div className="mt-10">
        <CvBuilder initial={initial} initialTemplateId={initial ? undefined : templateId} />
      </div>
    </PageShell>
  );
}
