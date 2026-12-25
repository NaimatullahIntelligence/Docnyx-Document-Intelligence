import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CountryTemplateGallery } from "@/components/cv/country-template-gallery";
import { CV_TEMPLATES, CV_TEMPLATE_CATEGORIES } from "@/lib/cv/templates";
import { COUNTRY_TEMPLATES } from "@/lib/cv/country-templates";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";
import { CV_GUIDES, cvGuidePath } from "@/lib/guides/cv-guides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata(CV_PAGES.templates);

export default async function CvTemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const { country } = await searchParams;
  const initialCountry = country?.toUpperCase();

  return (
    <PageShell width="wide">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Templates" },
        ]}
        title="CV and resume templates"
        description={`${CV_TEMPLATES.length} general layouts and ${COUNTRY_TEMPLATES.length} country templates built for real hiring situations. Each one is a plain, single-purpose design — no stock photos, no skill bars, no icons in the margin. Pick one and open the builder.`}
      />

      <CountryTemplateGallery initialCountry={initialCountry} />

      <div className="mt-16 space-y-12">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">General templates</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Country-agnostic layouts you can combine with any country&apos;s paper size and conventions.
          </p>
        </div>
        {CV_TEMPLATE_CATEGORIES.map((category) => {
          const templates = CV_TEMPLATES.filter((template) => template.category === category.id);
          if (templates.length === 0) return null;
          return (
            <section key={category.id}>
              <h3 className="text-xl font-semibold tracking-tight">{category.label}</h3>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {templates.map((template) => (
                  <div key={template.id} className="flex flex-col rounded-xl border bg-card p-5">
                    <p className="font-medium">{template.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
                    <p className="mt-3 text-sm text-muted-foreground">{template.description}</p>
                    <div className="mt-4 flex flex-wrap gap-1">
                      {template.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-2xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <Link
                      href={`/cv/builder?template=${template.id}`}
                      className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      Use this template <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Writing for a specific market?</h2>
          <Link href="/guides" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            All CV guides <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {CV_GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={cvGuidePath(guide.slug)}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            >
              {guide.name} guide
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 max-w-3xl rounded-xl border bg-muted/30 p-6">
        <h2 className="text-lg font-semibold tracking-tight">What to leave out</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Many conventions are regional rather than legal. A photo, date of birth, nationality, marital status or full
          street address is common in some countries and discouraged — or unlawful to discriminate against — in others.
          Country templates on DOCNYX set a sensible default and let you switch any detail off. Until you know the
          market you are applying in, leaving these details out is the safer choice, and it never weakens your CV.
        </p>
      </section>
    </PageShell>
  );
}
