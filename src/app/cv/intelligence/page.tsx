import type { Metadata } from "next";
import { CvIntelligenceClient } from "./cv-intelligence-client";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Resume Intelligence — Review Your CV for Clarity and Evidence",
  description:
    "A structured CV review: missing sections, vague phrasing, bullet points without evidence, inconsistent dates and repeated lines — with the reasoning shown.",
  keywords: ["resume review", "cv checker", "cv feedback", "improve my cv"],
};

export default function CvIntelligencePage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
          { label: "Intelligence" },
        ]}
        title="Resume intelligence"
        description="A checklist and a review of your CV. Every finding quotes the line it refers to and explains why it matters. Suggestions are never applied without your review, and no claim is ever added that you did not write."
      />

      <div className="mt-10">
        <CvIntelligenceClient />
      </div>
    </PageShell>
  );
}
