import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { CvBuilder } from "@/components/cv/cv-builder";
import { PageHeader, PageShell } from "@/components/page-header";
import { T } from "@/components/i18n/text";
import { CV_TEMPLATES_BY_ID } from "@/lib/cv/templates";
import { hasCountryTemplate, isCountryTemplateId, resolveTemplate } from "@/lib/cv/country-templates";
import { cvDocumentSchema } from "@/lib/cv/schema";
import { ensureAllSections, type CvDocument } from "@/lib/cv/model";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { cvs } from "@/lib/schema/cv";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata(CV_PAGES.builder);

export default async function CvBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; cv?: string; country?: string }>;
}) {
  const { template, cv: cvId, country } = await searchParams;
  const templateId =
    template && (CV_TEMPLATES_BY_ID.has(template) || isCountryTemplateId(template)) ? template : undefined;
  const templateCountry = templateId && isCountryTemplateId(templateId) ? resolveTemplate(templateId).countryCode : undefined;
  const initialCountry = hasCountryTemplate(country)
    ? country!.toUpperCase()
    : templateCountry;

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
      if (parsed.success) initial = ensureAllSections(parsed.data as CvDocument);
    }
  }

  return (
    <PageShell width="wide">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Builder" },
        ]}
        title={<T k="builder.title" />}
        description={<T k="builder.description" />}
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
        <CvBuilder
          initial={initial}
          initialTemplateId={initial ? undefined : templateId}
          initialCountry={initial ? undefined : initialCountry}
        />
      </div>
    </PageShell>
  );
}
