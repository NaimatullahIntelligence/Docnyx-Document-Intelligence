import type { Metadata } from "next";
import { CvCoverLetterClient } from "./cv-cover-letter-client";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(CV_PAGES["cover-letter"]);

export default function CvCoverLetterPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Cover letter" },
        ]}
        title="Cover letter composer"
        description="The draft is built from your CV and the job description only. It will not invent a company culture, a hiring manager or an achievement you did not write, and it will not promise that you are the right fit."
      />

      <div className="mt-10">
        <CvCoverLetterClient />
      </div>
    </PageShell>
  );
}
