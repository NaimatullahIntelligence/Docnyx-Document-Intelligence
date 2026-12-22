"use client";

import { useEffect, useState } from "react";
import { JobMatcher } from "@/components/cv/job-matcher";
import { CvImporter } from "@/components/cv/cv-importer";
import { useCvDraft } from "@/lib/cv/store";
import type { CvDocument } from "@/lib/cv/model";

export function CvJobMatchClient() {
  const draft = useCvDraft((state) => state.draft);
  const setDraft = useCvDraft((state) => state.setDraft);
  const [cv, setCv] = useState<CvDocument | null>(null);

  useEffect(() => {
    if (draft && !cv) setCv(draft);
  }, [draft, cv]);

  if (!cv) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Import the CV you want to compare. The comparison shows which requirements your CV already covers and the
          exact wording that matched.
        </p>
        <CvImporter
          onImported={(imported) => {
            setCv(imported);
            setDraft(imported);
          }}
        />
      </div>
    );
  }

  return <JobMatcher cv={cv} />;
}
