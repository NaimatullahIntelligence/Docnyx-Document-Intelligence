import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ToolWorkspace } from "@/components/tool-workspace";
import { DocumentGenerator } from "@/components/document-generator";
import { AiStatus } from "@/components/ai-status";
import { TOOLS, TOOLS_BY_SLUG, CATEGORY_LABELS } from "@/lib/tools/catalog";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = TOOLS_BY_SLUG.get(slug);
  if (!tool) return { title: "Tool not found" };

  return {
    title: tool.seo.title,
    description: tool.seo.description,
    keywords: tool.seo.keywords,
    openGraph: {
      title: tool.seo.title,
      description: tool.seo.description,
      type: "website",
    },
  };
}

export default async function ToolPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = TOOLS_BY_SLUG.get(slug);
  if (!tool) notFound();

  const related = TOOLS.filter((candidate) => candidate.category === tool.category && candidate.slug !== tool.slug).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/tools" className="hover:text-foreground">Tools</Link>
        <ChevronRight className="h-3 w-3" />
        <span>{tool.name}</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-wide text-blue-600">{CATEGORY_LABELS[tool.category]}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{tool.name}</h1>
        <p className="mt-3 text-muted-foreground">{tool.description}</p>
      </div>

      <div className="mt-10">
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
                className="rounded-xl border bg-card p-4 text-sm font-medium transition-shadow hover:shadow-md"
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
        <p>
          Your file is uploaded once, processed in memory, and released as soon as the result is ready. The output is
          generated from the original document structure, so text order, page boundaries and table alignment are preserved
          wherever the format allows it.
        </p>
        <p>
          If a document is scanned rather than digital, the tool reports that no text layer was found and points you to the
          OCR workflow instead of returning an empty result.
        </p>
      </section>
    </div>
  );
}
