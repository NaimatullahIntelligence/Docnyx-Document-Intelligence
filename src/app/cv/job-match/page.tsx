import type { Metadata } from "next";
import Link from "next/link";
import { CvJobMatchClient } from "./cv-job-match-client";

export const metadata: Metadata = {
  title: "Compare Your CV with a Job Description — DOCNYX",
  description:
    "Paste a job description and see which requirements your CV covers, which terms are missing, the evidence behind each match and practice interview questions.",
  keywords: ["cv vs job description", "cv matcher", "resume job description comparison", "interview preparation questions"],
};

export default function CvJobMatchPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Job match</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">CV and job matcher</h1>
        <p className="mt-3 text-muted-foreground">
          The comparison is derived from your own CV text, so you can see why each term matched. Coverage is not a
          prediction of hiring — treat the missing terms as prompts to check your own experience, not as words to add.
          You can also generate practice interview questions from your CV and the description; they are prompts to
          rehearse with, not predictions of what an employer will ask.
        </p>
      </div>

      <div className="mt-10">
        <CvJobMatchClient />
      </div>
    </div>
  );
}
