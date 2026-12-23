import type { Metadata } from "next";
import { CvImportClient } from "./cv-import-client";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Import an Existing CV — DOCNYX",
  description:
    "Upload a PDF, Word or text CV and DOCNYX converts it into editable content in the builder, so you can improve it rather than start again.",
  keywords: ["import cv", "parse resume", "pdf to editable cv", "import resume"],
};

export default function CvImportPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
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
