import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, PageShell } from "@/components/page-header";
import { DocumentOs } from "@/components/document-os/document-os";
import { breadcrumbSchema, faqPageSchema, webApplicationSchema } from "@/lib/structured-data";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(PAGE_SEO.os);

const FAQS = [
  {
    q: "Does the document workspace upload my file before I choose an action?",
    a: "Analysis reads the file you drop to extract text and classify it. Nothing is written to your library, converted or sent to an AI provider until you pick an action. Every suggested step is a button you press.",
  },
  {
    q: "Does it work with scanned documents?",
    a: "Yes. When a PDF or image has no text layer, the workspace suggests OCR first. Once OCR finishes, the searchable PDF becomes the working file, so the following steps do not require another upload.",
  },
  {
    q: "Is an AI provider required?",
    a: "No. Classification, text extraction, field matching, summarization fallback, table detection and conversion run deterministically. AI-backed options, such as translation, are only used when you choose them and a provider is connected.",
  },
];

export default function DocumentOsPage() {
  return (
    <PageShell width="wide">
      <JsonLd
        data={[
          webApplicationSchema({
            name: "DOCNYX Document Workspace",
            description:
              "A single workspace that intakes a document, extracts its text, classifies it, pulls out fields and suggests the next action.",
            path: "/os",
            features: [
              "Multi-file intake",
              "Native text extraction and OCR",
              "Deterministic document classification",
              "Field extraction",
              "Convert, summarize and table extraction actions",
              "CV import into the builder",
            ],
          }),
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "Document workspace", href: "/os" },
          ]),
          faqPageSchema(FAQS),
        ]}
      />
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Document workspace" },
        ]}
        eyebrow="Document OS"
        title="One workspace, every document"
        description="Drop a file once. The workspace extracts the text, works out what the document is, pulls out fields and suggests what to do next. You approve each step, and results stay in one place — no re-uploading between tools."
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/tools">
                Browse all tools <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/guides">CV guides</Link>
            </Button>
          </>
        }
      />

      <div className="mt-8">
        <DocumentOs />
      </div>

      <section className="mt-16 max-w-3xl space-y-4 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">How the pipeline works</h2>
        <p>
          Each file passes through the same deterministic stages: intake, text extraction, classification, field
          extraction and a set of suggested actions. Classification scores the text and filename against known document
          types; it does not send your file anywhere. If a PDF has no text layer, the workspace stops and offers OCR
          rather than guessing.
        </p>
        <p>
          Actions are deliberately explicit. Converting, summarizing, extracting tables or turning a CV into an editable
          draft only happens when you choose it, and each result can be downloaded or saved to your library.
        </p>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-lg font-semibold tracking-tight">Frequently asked questions</h2>
        <dl className="mt-4 space-y-5">
          {FAQS.map((faq) => (
            <div key={faq.q}>
              <dt className="text-sm font-medium text-foreground">{faq.q}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{faq.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </PageShell>
  );
}
