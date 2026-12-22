import type { Metadata } from "next";
import Link from "next/link";
import { CvImportClient } from "./cv-import-client";

export const metadata: Metadata = {
  title: "Import an Existing CV — DOCNYX",
  description:
    "Upload a PDF, Word or text CV and DOCNYX converts it into editable content in the builder, so you can improve it rather than start again.",
  keywords: ["import cv", "parse resume", "pdf to editable cv", "import resume"],
};

export default function CvImportPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV & career</Link>
        <span>/</span>
        <span>Import</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Import an existing CV</h1>
        <p className="mt-3 text-muted-foreground">
          Upload a PDF, Word document or plain text. DOCNYX reads the headings, roles, dates and bullet points into an
          editable CV. The reader is deterministic — it never fills in blanks for you.
        </p>
      </div>

      <div className="mt-10">
        <CvImportClient />
      </div>
    </div>
  );
}
