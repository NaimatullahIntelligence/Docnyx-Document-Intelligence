import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "CV & Career Tools — Build, Review and Tailor Your CV",
  description:
    "Create a CV, review it for clarity and evidence, compare it against a job description and draft a cover letter — all inside DOCNYX.",
  keywords: ["cv tools", "resume review", "job description matcher", "cover letter generator"],
};

const AREAS = [
  {
    href: "/cv/builder",
    title: "CV builder",
    description:
      "Write your CV section by section with a live preview, keep multiple versions, and export to PDF or Word.",
  },
  {
    href: "/cv/versions",
    title: "My CV versions",
    description:
      "Open, duplicate or delete the CVs saved to your account. Tailor a copy for each role without changing the original.",
  },
  {
    href: "/cv/templates",
    title: "Template library",
    description:
      "ATS-friendly, minimal, modern, technical, academic and executive layouts. Every template is free to use.",
  },
  {
    href: "/cv/import",
    title: "Import an existing CV",
    description:
      "Upload a PDF, Word or plain-text CV and DOCNYX reads it into the builder so you can improve it in place.",
  },
  {
    href: "/cv/intelligence",
    title: "Resume intelligence",
    description:
      "A structured review of your CV: missing sections, vague phrasing, bullets without evidence and inconsistent dates.",
  },
  {
    href: "/cv/job-match",
    title: "CV and job matcher",
    description:
      "Paste a job description and see which requirements your CV already covers, which terms are missing, the evidence behind each match and practice interview questions.",
  },
  {
    href: "/cv/cover-letter",
    title: "Cover letter composer",
    description:
      "Draft a cover letter from your CV and the job description, using only facts you have actually supplied.",
  },
  {
    href: "/cv/outreach",
    title: "Application email & follow-up",
    description:
      "Generate a short application email or a polite follow-up letter from your CV. No invented achievements or assumed interviews.",
  },
];

export default function CvHubPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <span>CV &amp; career</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">CV and career</h1>
        <p className="mt-3 text-muted-foreground">
          Everything needed to write an honest, well-structured CV and check it against a real job description.
          Suggestions are always labelled as suggestions, and nothing is ever invented on your behalf.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AREAS.map((area) => (
          <Link
            key={area.href}
            href={area.href}
            className="group flex flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium group-hover:text-blue-600">{area.title}</p>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{area.description}</p>
          </Link>
        ))}
      </div>

      <section className="mt-16 max-w-3xl rounded-xl border bg-muted/30 p-6">
        <h2 className="text-lg font-semibold tracking-tight">What DOCNYX will not do</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li>It will not invent employers, dates, qualifications, metrics or achievements you did not supply.</li>
          <li>It will not promise an ATS score, an interview or a job — compatibility varies by employer and by software.</li>
          <li>It will not silently replace your original CV content. Every suggestion needs your review.</li>
          <li>It will not use your CV to train a model, and it will not share your CV with another customer.</li>
        </ul>
        <Button asChild className="mt-5" variant="outline">
          <Link href="/privacy">Read the privacy policy</Link>
        </Button>
      </section>
    </div>
  );
}
