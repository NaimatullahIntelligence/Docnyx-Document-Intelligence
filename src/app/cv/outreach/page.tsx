import type { Metadata } from "next";
import { CvOutreachClient } from "./cv-outreach-client";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Application Email & Follow-up Generator — DOCNYX",
  description:
    "Generate an application email or a follow-up letter from your CV. Drafts reuse only facts you supplied and never invent an achievement or an interview.",
  keywords: ["application email", "follow-up letter", "job application email", "interview follow up"],
};

export default function CvOutreachPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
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
