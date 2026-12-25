import type { Metadata } from "next";
import { CvIntelligenceClient } from "./cv-intelligence-client";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(CV_PAGES.intelligence);

export default function CvIntelligencePage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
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
