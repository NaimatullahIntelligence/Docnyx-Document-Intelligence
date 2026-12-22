import type { Metadata } from "next";
import Link from "next/link";
import { CvIntelligenceClient } from "./cv-intelligence-client";

export const metadata: Metadata = {
  title: "Resume Intelligence — Review Your CV for Clarity and Evidence",
  description:
    "A structured CV review: missing sections, vague phrasing, bullet points without evidence, inconsistent dates and repeated lines — with the reasoning shown.",
  keywords: ["resume review", "cv checker", "cv feedback", "improve my cv"],
};

export default function CvIntelligencePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Intelligence</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Resume intelligence</h1>
        <p className="mt-3 text-muted-foreground">
          A checklist and a review of your CV. Every finding quotes the line it refers to and explains why it matters.
          Suggestions are never applied without your review, and no claim is ever added that you did not write.
        </p>
      </div>

      <div className="mt-10">
        <CvIntelligenceClient />
      </div>
    </div>
  );
}
