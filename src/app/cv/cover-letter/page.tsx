import type { Metadata } from "next";
import Link from "next/link";
import { CvCoverLetterClient } from "./cv-cover-letter-client";

export const metadata: Metadata = {
  title: "Cover Letter Generator — DOCNYX",
  description:
    "Draft a cover letter from your CV and a job description. Only facts you supplied are used, and every draft is labelled for your review.",
  keywords: ["cover letter generator", "cover letter builder", "write cover letter"],
};

export default function CvCoverLetterPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Cover letter</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Cover letter composer</h1>
        <p className="mt-3 text-muted-foreground">
          The draft is built from your CV and the job description only. It will not invent a company culture, a hiring
          manager or an achievement you did not write, and it will not promise that you are the right fit.
        </p>
      </div>

      <div className="mt-10">
        <CvCoverLetterClient />
      </div>
    </div>
  );
}
