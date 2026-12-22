import Link from "next/link";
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
import { HeroUpload } from "@/components/hero-upload";
import { TOOLS, TOOLS_BY_SLUG } from "@/lib/tools/catalog";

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
      <section className="border-b bg-gradient-to-b from-blue-50/60 to-background dark:from-blue-950/30">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div className="flex flex-col justify-center">
            <Badge variant="outline" className="mb-4 w-fit gap-1.5">
              <BadgeCheck className="h-3.5 w-3.5 text-blue-600" />
              Document intelligence, not just conversion
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Read, understand and transform
              <span className="text-blue-600"> any document</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              DOCNYX converts PDFs, OCRs scanned pages, extracts structured data and answers questions with page-level
              citations — with first-class Arabic and English support.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/tools">
                  Explore all tools <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/chat">Ask your document</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> No sign-up required
              </li>
              <li className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-emerald-600" /> Files never used for training
              </li>
              <li className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-emerald-600" /> Instant processing
              </li>
            </ul>
          </div>

          <div className="lg:pt-6">
            <HeroUpload />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Popular document tools</h2>
            <p className="mt-2 text-muted-foreground">Every tool is a working app, not an article about one.</p>
          </div>
          <Button asChild variant="ghost" className="shrink-0">
            <Link href="/tools">
              All {TOOLS.length} tools <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group rounded-xl border bg-card p-5 transition-shadow hover:shadow-md"
            >
              <p className="text-sm font-medium group-hover:text-blue-600">{tool.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{tool.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Built for the whole document lifecycle</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Conversion is the entry point. The intelligence layer is where DOCNYX earns its keep.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="rounded-xl border bg-card p-6">
                <feature.icon className="h-6 w-6 text-blue-600" />
                <h3 className="mt-4 font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ask one question across many documents</h2>
            <p className="mt-3 text-muted-foreground">
              Upload a folder of reports and ask which one has the highest operating expenses. DOCNYX retrieves the
              relevant passages, reads the numbers, compares them and shows the pages that support the answer.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Multi-document conversations with cross-references",
                "Conflicting information is flagged, not smoothed over",
                "Every answer carries page numbers and source quotes",
                "Works with or without an AI key — deterministic fallback included",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-8">
              <Link href="/chat">
                Open AI Document Chat <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="rounded-xl border bg-card p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example</p>
            <p className="mt-3 text-sm leading-relaxed">
              <span className="font-medium">You:</span> Which report contains the highest operating expenses, and why?
            </p>
            <div className="mt-4 space-y-3 rounded-lg bg-muted/50 p-4 text-sm">
              <p className="font-medium">DOCNYX:</p>
              <p>
                Q3 Operating Report (page 12) has the highest operating expenses at 4.82M, ahead of Q2 (4.31M) and Q1
                (3.97M). The increase is driven by logistics (+18%), facility costs (+11%) and the new tooling programme
                (+0.6M) <span className="text-muted-foreground">[page 12]</span>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
                <span className="rounded-md border px-2 py-1">Q3 Operating Report — p.12</span>
                <span className="rounded-md border px-2 py-1">Q2 Operating Report — p.9</span>
                <span className="rounded-md border px-2 py-1">Q1 Operating Report — p.9</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Supported formats</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {FORMATS.map((format) => (
              <span key={format} className="rounded-lg border bg-card px-3 py-1.5 text-sm font-medium">
                {format}
              </span>
            ))}
          </div>

          <h2 className="mt-14 text-2xl font-semibold tracking-tight sm:text-3xl">Who it is for</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((useCase) => (
              <div key={useCase.title} className="rounded-xl border bg-card p-5">
                <p className="font-medium">{useCase.title}</p>
                <p className="mt-2 text-sm text-muted-foreground">{useCase.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Security and privacy by default</h2>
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
            <div key={item.title} className="rounded-xl border bg-card p-6">
              <Lock className="h-5 w-5 text-emerald-600" />
              <h3 className="mt-4 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Frequently asked questions</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {FAQ.map((item) => (
              <div key={item.q} className="rounded-xl border bg-card p-5">
                <p className="font-medium">{item.q}</p>
                <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="rounded-2xl border bg-card p-8 text-center">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Start with your first document</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            No account, no setup. Pick a tool, drop a file, download the result.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/tools">Browse {TOOLS.length} tools</Link>
            </Button>
            {TOOLS_BY_SLUG.get("pdf-to-word") ? (
              <Button asChild size="lg" variant="outline">
                <Link href="/tools/pdf-to-word">PDF to Word</Link>
              </Button>
            ) : null}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            {intelligence.length} intelligence tools · Arabic & English OCR · Page-cited answers
          </p>
        </div>
      </section>
    </>
  );
}
