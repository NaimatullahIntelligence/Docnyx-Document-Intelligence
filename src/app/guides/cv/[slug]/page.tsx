import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, PageShell } from "@/components/page-header";
import { articleSchema, breadcrumbSchema, faqPageSchema } from "@/lib/structured-data";
import { buildMetadata, cvGuideSeoEntry } from "@/lib/seo";
import { CV_GUIDES, cvGuidePath, getCvGuide, relatedGuides } from "@/lib/guides/cv-guides";
import { countryTemplatePath, hasCountryTemplate } from "@/lib/cv/country-templates";
import { TOOLS_BY_SLUG } from "@/lib/tools/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return CV_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getCvGuide(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: false } };
  return buildMetadata(cvGuideSeoEntry(guide));
}

export default async function CvGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getCvGuide(slug);
  if (!guide) notFound();

  const path = cvGuidePath(guide.slug);
  const related = relatedGuides(guide.slug, 4);
  const tools = guide.toolSlugs.map((toolSlug) => TOOLS_BY_SLUG.get(toolSlug)).filter((tool) => tool !== undefined);
  const templatePath = hasCountryTemplate(guide.code) ? countryTemplatePath(guide.code) : null;
  const faqs = guide.faqs.map((item) => ({ q: item.q, a: item.a }));

  return (
    <PageShell width="default">
      <JsonLd
        data={[
          articleSchema({
            headline: guide.title,
            description: guide.description,
            path,
            dateModified: guide.updated,
            about: [`${guide.name} CV`, `${guide.region} job market`],
          }),
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "CV guides", href: "/guides" },
            { label: `${guide.name} CV guide`, href: path },
          ]),
          faqPageSchema(faqs),
        ]}
      />

      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.guides", href: "/guides" },
          { label: `${guide.name} CV guide` },
        ]}
        eyebrow={`${guide.region} · CV guide`}
        title={guide.title}
        description={guide.intro}
        actions={
          <>
            <Button asChild size="lg">
              <Link href={`/cv/builder?country=${guide.code}`}>
                Build this CV <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            {templatePath ? (
              <Button asChild size="lg" variant="outline">
                <Link href={templatePath}>See the {guide.name} template</Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        <Badge variant="outline" className="text-2xs">
          Updated {guide.updated}
        </Badge>
        <Badge variant="outline" className="text-2xs">
          Guidance, not legal advice
        </Badge>
      </div>

      <div className="mt-10 space-y-10">
        {guide.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-semibold tracking-tight">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 ? (
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight">Frequently asked questions</h2>
        <Accordion type="single" collapsible className="mt-4">
          {faqs.map((faq, index) => (
            <AccordionItem key={faq.q} value={`faq-${index}`}>
              <AccordionTrigger className="text-base">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {guide.arabic ? (
        <section dir="rtl" lang="ar" className="mt-12 rounded-2xl border bg-card p-6 text-right">
          <h2 className="text-xl font-semibold tracking-tight">{guide.arabic.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{guide.arabic.intro}</p>
          <div className="mt-6 space-y-6">
            {guide.arabic.sections.map((section) => (
              <div key={section.heading}>
                <h3 className="text-base font-semibold">{section.heading}</h3>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.bullets && section.bullets.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-muted-foreground">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {tools.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold tracking-tight">Tools to finish the job</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="rounded-xl border border-border bg-card p-4 text-sm font-medium shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {tool.name}
                <p className="mt-1 text-xs font-normal text-muted-foreground">{tool.tagline}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold tracking-tight">More CV guides</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {related.map((candidate) => (
              <Link
                key={candidate.slug}
                href={cvGuidePath(candidate.slug)}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
              >
                {candidate.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <p className="mt-12 text-xs text-muted-foreground">
        These are common local conventions, not legal or immigration advice. Choose what you are comfortable sharing.
      </p>
    </PageShell>
  );
}
