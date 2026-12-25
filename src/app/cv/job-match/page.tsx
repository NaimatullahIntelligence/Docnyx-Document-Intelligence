import type { Metadata } from "next";
import { CvJobMatchClient } from "./cv-job-match-client";
import { PageHeader, PageShell } from "@/components/page-header";
import { CV_PAGES, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(CV_PAGES["job-match"]);

export default function CvJobMatchPage() {
  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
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
