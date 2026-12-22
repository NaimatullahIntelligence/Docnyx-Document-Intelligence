"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CvImporter } from "@/components/cv/cv-importer";
import { CvBuilder } from "@/components/cv/cv-builder";
import type { CvDocument } from "@/lib/cv/model";

export function CvImportClient() {
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [notes, setNotes] = useState<string[]>([]);

  if (cv) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            Your CV has been imported into the builder. Check every field — the parser reads structure, not meaning.
          </p>
          <Button variant="outline" size="sm" onClick={() => setCv(null)}>
            Start over
          </Button>
        </div>
        {notes.length ? (
          <ul className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            {notes.map((note) => (
              <li key={note}>— {note}</li>
            ))}
          </ul>
        ) : null}
        <CvBuilder initial={cv} />
        <p className="text-sm text-muted-foreground">
          Want to review it first?{" "}
          <Link href="/cv/intelligence" className="underline underline-offset-2">
            Open the resume intelligence review
          </Link>
          .
        </p>
      </div>
    );
  }

  return <CvImporter onImported={(imported, importNotes) => { setCv(imported); setNotes(importNotes); }} />;
}
