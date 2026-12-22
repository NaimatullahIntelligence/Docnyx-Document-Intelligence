"use client";

import { useEffect, useState } from "react";
import { CvIntelligence } from "@/components/cv/cv-intelligence";
import { CvImporter } from "@/components/cv/cv-importer";
import { useCvDraft } from "@/lib/cv/store";
import type { CvDocument } from "@/lib/cv/model";

export function CvIntelligenceClient() {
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
          Import a CV to review it. The review is deterministic — it reports what is missing or weak and shows the
          evidence, without rewriting anything on its own.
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

  return (
    <div className="space-y-8">
      <CvIntelligence cv={cv} onApply={(updated) => { setCv(updated); setDraft(updated); }} />
      <details className="rounded-xl border bg-muted/30 p-5">
        <summary className="cursor-pointer text-sm font-medium">CV being reviewed</summary>
        <dl className="mt-3 space-y-1 text-sm text-muted-foreground">
          <div className="flex gap-2">
            <dt className="w-24 shrink-0">Name</dt>
            <dd>{cv.contact.fullName || "Not set"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-24 shrink-0">Roles</dt>
            <dd>{cv.experience.length}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-24 shrink-0">Skills</dt>
            <dd>{cv.skills.reduce((total, group) => total + group.items.length, 0)}</dd>
          </div>
        </dl>
      </details>
    </div>
  );
}
