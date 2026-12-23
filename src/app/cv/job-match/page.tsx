import type { Metadata } from "next";
import { CvJobMatchClient } from "./cv-job-match-client";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Compare Your CV with a Job Description — DOCNYX",
  description:
    "Paste a job description and see which requirements your CV covers, which terms are missing, the evidence behind each match and practice interview questions.",
  keywords: ["cv vs job description", "cv matcher", "resume job description comparison", "interview preparation questions"],
};

export default function CvJobMatchPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "CV & career", href: "/cv" },
          { label: "Job match" },
        ]}
        title="CV and job matcher"
        description="The comparison is derived from your own CV text, so you can see why each term matched. Coverage is not a prediction of hiring — treat the missing terms as prompts to check your own experience, not as words to add. You can also generate practice interview questions from your CV and the description; they are prompts to rehearse with, not predictions of what an employer will ask."
      />

      <div className="mt-10">
        <CvJobMatchClient />
      </div>
    </PageShell>
  );
}
