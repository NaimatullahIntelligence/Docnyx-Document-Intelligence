import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Brain,
  FileSearch,
  Languages,
  Lock,
  ScanText,
  ShieldCheck,
  Table,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { JsonLd } from "@/components/json-ld";
import { HeroUpload } from "@/components/hero-upload";
import { RecentTools } from "@/components/recent-tools";
import { TOOLS, TOOLS_BY_SLUG, CATEGORY_LABELS } from "@/lib/tools/catalog";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";
import { faqPageSchema, organizationSchema, webSiteSchema } from "@/lib/structured-data";

export const metadata: Metadata = buildMetadata(PAGE_SEO.home);

const FEATURES = [
  {
    icon: ScanText,
    title: "OCR that understands Arabic and English",
    body: "Run OCR on scans and photos with confidence scores, word coordinates and mixed Arabic-English support — the foundation for Arabic document workflows.",
  },
  {
    icon: Brain,
    title: "Answers with evidence",
    body: "Ask questions about one document or thirty. Every answer cites the pages it came from, and says plainly when the information is not in the document.",
  },
  {
    icon: Table,
    title: "Structured extraction",
    body: "Pull tables, invoice fields, dates, amounts and identifiers into JSON or CSV with the source page recorded for every value.",
  },
  {
    icon: FileSearch,
    title: "Deterministic where it matters",
    body: "Comparisons, numeric analysis and OCR confidence are computed, not guessed — so results are reproducible and free.",
  },
  {
    icon: Languages,
    title: "Translation with structure intact",
    body: "Translate documents while keeping headings, tables and lists aligned, including right-to-left Arabic output.",
  },
  {
    icon: Zap,
    title: "Fast, private, no sign-up",
    body: "Free tools work immediately. Files are processed for your request only and are never used to train models.",
  },
];

const FORMATS = [
  "PDF", "DOCX", "XLSX", "PPTX", "TXT", "CSV", "JSON", "PNG", "JPG", "JPEG",
];

const USE_CASES = [
  {
    title: "Finance & accounting",
    body: "Convert statements, extract invoice totals and tax IDs, and reconcile figures across a batch of documents.",
  },
  {
    title: "Legal & contracts",
    body: "Compare contract versions, surface changed payment terms and clause differences with page references.",
  },
  {
    title: "Operations & logistics",
    body: "Turn delivery notes and purchase orders into structured records and ready-to-send spreadsheets.",
  },
  {
    title: "Research & education",
    body: "Summarise papers, extract citations and methodology, and quiz yourself from the source text.",
  },
];

const FAQ = [
  {
    q: "Is DOCNYX free?",
    a: "The conversion, PDF manipulation, OCR, table extraction and comparison tools are free and unlimited for reasonable file sizes. AI features (summaries, chat, translation) use your own AI provider key, so you control the cost and the data never reaches an ad-supported third party.",
  },
  {
    q: "What happens to my documents?",
    a: "Files are held in memory only while a job runs and are not written to permanent storage. They are never used for model training, and never visible to another user.",
  },
  {
    q: "Do I need an account?",
    a: "No. Every free tool works immediately without registration. If you connect an AI provider you only add the key to your environment.",
  },
  {
    q: "How accurate is the conversion?",
    a: "Text-layer PDFs convert with editable text, retained styling and embedded images because we rebuild from the original text positions. Scanned documents go through OCR and carry a confidence score. Conversion reports always state what was preserved and what was simplified.",
  },
  {
    q: "Does it handle Arabic documents?",
    a: "Yes. Arabic and English OCR, Arabic translation and right-to-left output are supported, including mixed-language documents.",
  },
];

export default function Home() {
  const featured = TOOLS.filter((tool) => tool.featured).slice(0, 8);
  const intelligence = TOOLS.filter((tool) => tool.category === "intelligence");

  return (
    <>
      <JsonLd data={[webSiteSchema(), organizationSchema(), faqPageSchema(FAQ)]} />
      <section className="border-b border-border bg-muted/20">
        <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="min-w-0">
            <Badge variant="outline" className="gap-1.5 border-border bg-background px-3 py-1">
              <BadgeCheck className="size-3.5 text-primary" />
              Document intelligence, not just conversion
            </Badge>
            <h1 className="mt-6 text-display font-semibold tracking-tight">
              Read, understand and transform{" "}
              <span className="text-primary">any document</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              DOCNYX converts PDFs, OCRs scanned pages, extracts structured data and
              answers questions with page-level citations — with first-class Arabic
              and English support.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/tools">
                  Explore all tools
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/chat">Ask your document</Link>
              </Button>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-success" aria-hidden="true" />
                No sign-up required
              </li>
              <li className="flex items-center gap-2">
                <Lock className="size-4 text-success" aria-hidden="true" />
                Files never used for training
              </li>
              <li className="flex items-center gap-2">
                <Zap className="size-4 text-success" aria-hidden="true" />
                Instant processing
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <span>Try it now</span>
              <span>No sign-up</span>
            </div>
            <HeroUpload />
          </div>
        </div>
      </section>

      <div className="container-page mt-8 empty:hidden">
        <RecentTools />
      </div>

      <section className="container-page section-space">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Popular document tools
            </h2>
            <p className="mt-3 text-muted-foreground">
              Every tool is a working app, not an article about one.
            </p>
          </div>
          <Button asChild variant="ghost">
            <Link href="/tools">
              All {TOOLS.length} tools
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group flex min-h-40 flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div>
                <p className="text-2xs font-medium uppercase tracking-wider text-muted-foreground">
                  {CATEGORY_LABELS[tool.category]}
                </p>
                <p className="mt-2 font-semibold transition-colors duration-150 group-hover:text-primary">
                  {tool.name}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {tool.tagline}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                Open
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/30">
        <div className="container-page section-space">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Built for the whole document lifecycle
            </h2>
            <p className="mt-3 text-muted-foreground">
              Conversion is the entry point. The intelligence layer is where DOCNYX
              earns its keep.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-border bg-card p-6 shadow-xs"
              >
                <span className="grid size-11 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page section-space">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="min-w-0">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Ask one question across many documents
            </h2>
            <p className="mt-4 text-muted-foreground">
              Upload a folder of reports and ask which one has the highest operating
              expenses. DOCNYX retrieves the relevant passages, reads the numbers,
              compares them and shows the pages that support the answer.
            </p>
            <ul className="mt-8 space-y-3 text-sm">
              {[
                "Multi-document conversations with cross-references",
                "Conflicting information is flagged, not smoothed over",
                "Every answer carries page numbers and source quotes",
                "Works with or without an AI key — deterministic fallback included",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="mt-8">
              <Link href="/chat">
                Open AI document chat
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <p className="text-2xs font-medium uppercase tracking-wider text-muted-foreground">
              Example
            </p>
            <p className="mt-4 text-sm leading-relaxed">
              <span className="font-semibold">You:</span> Which report contains the
              highest operating expenses, and why?
            </p>
            <div className="mt-4 space-y-3 rounded-xl border border-border bg-muted/40 p-5 text-sm leading-relaxed">
              <p className="font-semibold">DOCNYX:</p>
              <p className="text-muted-foreground">
                Q3 Operating Report (page 12) has the highest operating expenses at
                4.82M, ahead of Q2 (4.31M) and Q1 (3.97M). The increase is driven by
                logistics (+18%), facility costs (+11%) and the new tooling programme
                (+0.6M){" "}
                <span className="font-medium text-foreground">[page 12]</span>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                <span className="rounded-md border border-border bg-background px-2 py-1 text-muted-foreground">
                  Q3 Operating Report — p.12
                </span>
                <span className="rounded-md border border-border bg-background px-2 py-1 text-muted-foreground">
                  Q2 Operating Report — p.9
                </span>
                <span className="rounded-md border border-border bg-background px-2 py-1 text-muted-foreground">
                  Q1 Operating Report — p.9
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-muted/30">
        <div className="container-page section-space">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Supported formats
          </h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {FORMATS.map((format) => (
              <span
                key={format}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium shadow-xs"
              >
                {format}
              </span>
            ))}
          </div>

          <h2 className="mt-16 text-3xl font-semibold tracking-tight sm:text-4xl">
            Who it is for
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((useCase) => (
              <div
                key={useCase.title}
                className="rounded-xl border border-border bg-card p-5 shadow-xs"
              >
                <p className="font-semibold">{useCase.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {useCase.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page section-space">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Security and privacy by default
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              title: "No training on your data",
              body: "Documents are processed to serve your request. They are never used to train models, and never shared between users.",
            },
            {
              title: "Nothing kept on disk",
              body: "Files live in server memory for the duration of a job and are released as soon as the result is produced.",
            },
            {
              title: "Your own AI key",
              body: "Bring your own provider credentials. You decide where inference happens and what it costs.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border bg-card p-6 shadow-xs"
            >
              <span className="grid size-11 place-items-center rounded-lg bg-accent text-accent-foreground">
                <Lock className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/30">
        <div className="container-page section-space">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>
          <Accordion
            type="single"
            collapsible
            className="mt-8 rounded-xl border border-border bg-card px-5 shadow-xs sm:px-6"
          >
            {FAQ.map((item, index) => (
              <AccordionItem key={item.q} value={`faq-${index}`}>
                <AccordionTrigger className="text-base">{item.q}</AccordionTrigger>
                <AccordionContent>
                  <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="container-page section-space">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm sm:p-12">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Start with your first document
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            No account, no setup. Pick a tool, drop a file, download the result.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/tools">Browse {TOOLS.length} tools</Link>
            </Button>
            {TOOLS_BY_SLUG.get("pdf-to-word") ? (
              <Button asChild size="lg" variant="outline">
                <Link href="/tools/pdf-to-word">PDF to Word</Link>
              </Button>
            ) : null}
          </div>
          <p className="mt-8 text-xs text-muted-foreground">
            {intelligence.length} intelligence tools · Arabic &amp; English OCR ·
            Page-cited answers
          </p>
        </div>
      </section>
    </>
  );
}
