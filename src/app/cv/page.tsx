import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  FileUp,
  FolderOpen,
  LayoutTemplate,
  Mail,
  PencilLine,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { JsonLd } from "@/components/json-ld";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, webApplicationSchema } from "@/lib/structured-data";
import { CV_GUIDES, cvGuidePath } from "@/lib/guides/cv-guides";

export const metadata: Metadata = buildMetadata(PAGE_SEO.cv);

const AREAS = [
  {
    href: "/cv/builder",
    title: "CV builder",
    description:
      "Write your CV section by section with a live preview, keep multiple versions, and export to PDF or Word.",
    icon: PencilLine,
    featured: true,
  },
  {
    href: "/cv/import",
    title: "Import an existing CV",
    description:
      "Upload a PDF, Word or plain-text CV and DOCNYX reads it into the builder so you can improve it in place.",
    icon: FileUp,
  },
  {
    href: "/cv/versions",
    title: "My CV versions",
    description:
      "Open, duplicate or delete the CVs saved to your account. Tailor a copy for each role without changing the original.",
    icon: FolderOpen,
  },
  {
    href: "/cv/templates",
    title: "Template library",
    description:
      "ATS-friendly, minimal, modern, technical, academic and executive layouts. Every template is free to use.",
    icon: LayoutTemplate,
  },
  {
    href: "/cv/intelligence",
    title: "Resume intelligence",
    description:
      "A structured review of your CV: missing sections, vague phrasing, bullets without evidence and inconsistent dates.",
    icon: Sparkles,
  },
  {
    href: "/cv/job-match",
    title: "CV and job matcher",
    description:
      "Paste a job description and see which requirements your CV already covers, which terms are missing, the evidence behind each match and practice interview questions.",
    icon: Target,
  },
  {
    href: "/cv/cover-letter",
    title: "Cover letter composer",
    description:
      "Draft a cover letter from your CV and the job description, using only facts you have actually supplied.",
    icon: Mail,
  },
  {
    href: "/cv/outreach",
    title: "Application email & follow-up",
    description:
      "Generate a short application email or a polite follow-up letter from your CV. No invented achievements or assumed interviews.",
    icon: Send,
  },
];

const GUARANTEES = [
  "It will not invent employers, dates, qualifications, metrics or achievements you did not supply.",
  "It will not promise an ATS score, an interview or a job — compatibility varies by employer and by software.",
  "It will not silently replace your original CV content. Every suggestion needs your review.",
  "It will not use your CV to train a model, and it will not share your CV with another customer.",
];

export default function CvHubPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <JsonLd
        data={[
          webApplicationSchema({
            name: "DOCNYX CV & Career Tools",
            description: "Build, review and tailor a CV, compare it with a job description and draft a cover letter.",
            path: "/cv",
            category: "BusinessApplication",
          }),
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "CV & career", href: "/cv" },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link
          href="/"
          className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Home
        </Link>
        <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
        <span className="text-foreground">CV &amp; career</span>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="min-w-0">
          <Badge variant="outline" className="border-border bg-background px-3 py-1">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            Honest by design
          </Badge>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-display">
            CV and career
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Everything needed to write an honest, well-structured CV and check it
            against a real job description. Suggestions are always labelled as
            suggestions, and nothing is ever invented on your behalf.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <Button asChild size="lg">
            <Link href="/cv/builder">
              Start building
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/cv/import">Import a CV</Link>
          </Button>
        </div>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AREAS.map((area) => {
          const Icon = area.icon;
          return (
            <Link
              key={area.href}
              href={area.href}
              className={[
                "group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                area.featured ? "lg:col-span-2" : "",
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-11 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary rtl:rotate-180" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-lg font-semibold tracking-tight transition-colors duration-150 group-hover:text-primary">
                {area.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {area.description}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">CV guides by country</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Local conventions for photo, personal details, paper size, length and ATS screening — with a free template
              for each market.
            </p>
          </div>
          <Link href="/guides" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            All guides <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {CV_GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={cvGuidePath(guide.slug)}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            >
              {guide.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-muted/30 p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">
          What DOCNYX will not do
        </h2>
        <ul className="mt-5 grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
          {GUARANTEES.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              <span className="leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
        <Button asChild className="mt-6" variant="outline">
          <Link href="/privacy">Read the privacy policy</Link>
        </Button>
      </section>
    </div>
  );
}
