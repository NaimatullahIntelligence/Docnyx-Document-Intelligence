import type { Metadata } from "next";
import { CvCoverLetterClient } from "./cv-cover-letter-client";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Cover Letter Generator — DOCNYX",
  description:
    "Draft a cover letter from your CV and a job description. Only facts you supplied are used, and every draft is labelled for your review.",
  keywords: ["cover letter generator", "cover letter builder", "write cover letter"],
};

export default function CvCoverLetterPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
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
