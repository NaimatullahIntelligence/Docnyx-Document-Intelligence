import type { Metadata } from "next";
import { CvImportClient } from "./cv-import-client";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(CV_PAGES.import);

export default function CvImportPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Import" },
        ]}
        title="Import an existing CV"
        description="Upload a PDF, Word document or plain text. DOCNYX reads the headings, roles, dates and bullet points into an editable CV. The reader is deterministic — it never fills in blanks for you."
      />

      <div className="mt-10">
        <CvImportClient />
      </div>
    </PageShell>
  );
}
