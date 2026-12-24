import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, PageShell } from "@/components/page-header";
import { breadcrumbSchema, itemListSchema } from "@/lib/structured-data";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";
import { CV_GUIDES, cvGuidePath } from "@/lib/guides/cv-guides";
import { hasCountryTemplate } from "@/lib/cv/country-templates";

export const metadata: Metadata = buildMetadata(PAGE_SEO.guides);

const REGION_ORDER = [
  "Gulf",
  "Middle East",
  "South Asia",
  "Europe",
  "Asia",
  "Southeast Asia",
  "Africa",
  "North America",
  "Anywhere",
];

export default function GuidesPage() {
  const regions = REGION_ORDER.filter((region) => CV_GUIDES.some((guide) => guide.region === region));

  return (
    <PageShell width="wide">
      <JsonLd
        data={[
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "CV guides", href: "/guides" },
          ]),
          itemListSchema(CV_GUIDES.map((guide) => ({ name: `${guide.name} CV guide`, path: cvGuidePath(guide.slug) }))),
        ]}
      />
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV guides" },
        ]}
        eyebrow="CV & career"
        title="CV guides by country"
        description="Practical guidance for writing a CV that fits a specific job market: structure, photo and personal-detail conventions, paper size, length, ATS tips and common mistakes. Every guide links to a free, editable template for that market."
        actions={
          <Link
            href="/cv/templates"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Browse all templates <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mt-10 space-y-12">
        {regions.map((region) => {
          const guides = CV_GUIDES.filter((guide) => guide.region === region);
          return (
            <section key={region}>
              <h2 className="text-xl font-semibold tracking-tight">{region}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {guides.map((guide) => (
                  <Link
                    key={guide.slug}
                    href={cvGuidePath(guide.slug)}
                    className="group flex flex-col rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium group-hover:text-primary">{guide.name} CV guide</p>
                      <ArrowRight
                        className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{guide.description}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {hasCountryTemplate(guide.code) ? (
                        <Badge variant="outline" className="text-2xs">
                          Template available
                        </Badge>
                      ) : null}
                      {guide.arabic ? (
                        <Badge variant="outline" className="text-2xs">
                          دليل عربي
                        </Badge>
                      ) : null}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-16 max-w-3xl rounded-xl border bg-muted/30 p-6">
        <h2 className="text-lg font-semibold tracking-tight">Not sure where to start?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Pick your target country and open the builder. The template sets the expected paper size, photo area and
          personal-detail fields, and you can switch any of them off. If you already have a CV, import it and improve
          what you have instead of starting again.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/cv/builder"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Open the CV builder <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
          <Link
            href="/cv/import"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Import an existing CV <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
