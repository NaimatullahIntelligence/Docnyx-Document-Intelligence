import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ToolWorkspace } from "@/components/tool-workspace";
import { DocumentGenerator } from "@/components/document-generator";
import { AiStatus } from "@/components/ai-status";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, PageShell } from "@/components/page-header";
import { T } from "@/components/i18n/text";
import { TOOLS, TOOLS_BY_SLUG, CATEGORY_LABELS } from "@/lib/tools/catalog";
import { buildMetadata, toolSeoEntry } from "@/lib/seo";
import { breadcrumbSchema, webApplicationSchema } from "@/lib/structured-data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = TOOLS_BY_SLUG.get(slug);
  if (!tool) return { title: "Tool not found", robots: { index: false, follow: false } };

  return buildMetadata(toolSeoEntry(tool));
}

export default async function ToolPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = TOOLS_BY_SLUG.get(slug);
  if (!tool) notFound();

  const related = TOOLS.filter((candidate) => candidate.category === tool.category && candidate.slug !== tool.slug).slice(0, 4);

  return (
    <PageShell width="wide">
      <JsonLd
        data={[
          webApplicationSchema({
            name: tool.name,
            description: tool.description,
            path: `/tools/${tool.slug}`,
            features: [tool.tagline, ...tool.seo.keywords].slice(0, 6),
          }),
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
            { label: tool.name, href: `/tools/${tool.slug}` },
          ]),
        ]}
      />
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: tool.name },
        ]}
        eyebrow={CATEGORY_LABELS[tool.category]}
        title={tool.name}
        description={tool.description}
      />

      {tool.slug === "pdf-to-word" ? (
        <section className="mt-8 rounded-xl border border-border bg-muted/30 p-5">
          <h2 className="font-medium"><T k="converter.guidanceHeading" /></h2>
          <p className="mt-1 text-sm text-muted-foreground"><T k="converter.guidanceBody" /></p>
        </section>
      ) : null}

      <div className="mt-8">
        <AiStatus required={tool.requiresAi} />
        {tool.custom === "generate" ? <DocumentGenerator /> : <ToolWorkspace tool={tool} />}
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="text-lg font-semibold tracking-tight">Related tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((candidate) => (
              <Link
                key={candidate.slug}
                href={`/tools/${candidate.slug}`}
                className="rounded-xl border border-border bg-card p-4 text-sm font-medium shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {candidate.name}
                <p className="mt-1 text-xs font-normal text-muted-foreground">{candidate.tagline}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-16 max-w-3xl space-y-4 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">How {tool.name} works</h2>
        {tool.client ? (
          <p>
            This tool runs entirely in your browser. Your file and password never leave this device and are never
            uploaded, logged or stored. Only the encryption engine is downloaded.
          </p>
        ) : (
          <p>
            Your file is uploaded once, processed in memory, and released as soon as the result is ready. The output is
            generated from the original document structure, so text order, page boundaries and table alignment are preserved
            wherever the format allows it.
          </p>
        )}
        <p>
          If a document is scanned rather than digital, the tool reports that no text layer was found and points you to the
          OCR workflow instead of returning an empty result.
        </p>
      </section>

      <section className="mt-16 max-w-3xl">
        <h2 className="text-lg font-semibold tracking-tight">Frequently asked questions</h2>
        <dl className="mt-4 space-y-4">
          {(
            [
              ["faq.whatIsQ", "faq.whatIsA"],
              ["faq.ocrQ", "faq.ocrA"],
              ["faq.convertHowQ", "faq.convertHowA"],
              ["faq.formatsQ", "faq.formatsA"],
              ["faq.helpQ", "faq.helpA"],
            ] as const
          ).map(([q, a]) => (
            <div key={q}>
              <dt className="text-sm font-medium text-foreground"><T k={q} /></dt>
              <dd className="mt-1 text-sm text-muted-foreground"><T k={a} /></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10 max-w-3xl rounded-xl border bg-muted/30 p-5">
        <h2 className="text-base font-semibold tracking-tight text-foreground">Working on a CV?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          If you are converting or scanning a CV, finish it in the builder instead of retyping it. Start from a free
          country template, or read the guide for your target market first.
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link href="/cv/templates" className="font-medium text-primary hover:underline">
            CV templates
          </Link>
          <Link href="/cv/builder" className="font-medium text-primary hover:underline">
            CV builder
          </Link>
          <Link href="/guides" className="font-medium text-primary hover:underline">
            CV guides by country
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
