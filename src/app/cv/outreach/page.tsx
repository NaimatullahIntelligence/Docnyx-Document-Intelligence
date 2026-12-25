import type { Metadata } from "next";
import { CvOutreachClient } from "./cv-outreach-client";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(CV_PAGES.outreach);

export default function CvOutreachPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Outreach" },
        ]}
        title="Application email & follow-up"
        description="Short messages to send with your CV. The drafts reuse only what your CV states — no invented achievements, no assumed interview and no promised reply. Every draft is a starting point for you to edit."
      />

      <div className="mt-10">
        <CvOutreachClient />
      </div>
    </PageShell>
  );
}
