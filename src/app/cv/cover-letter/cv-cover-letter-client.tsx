"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverLetterComposer } from "@/components/cv/cv-intelligence";
import { CvImporter } from "@/components/cv/cv-importer";
import { useCvDraft } from "@/lib/cv/store";
import type { CvDocument } from "@/lib/cv/model";

export function CvCoverLetterClient() {
  const draft = useCvDraft((state) => state.draft);
  const setDraft = useCvDraft((state) => state.setDraft);
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [letter, setLetter] = useState<{ subject: string; body: string; notes: string[] } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (draft && !cv) setCv(draft);
  }, [draft, cv]);

  if (!cv) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Import your CV first. The cover letter is drafted only from what your CV states and what the job description
          asks for — nothing is added that you did not supply.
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

  const fullText = letter
    ? `${letter.subject ? `Subject: ${letter.subject}\n\n` : ""}${letter.body}`
    : "";

  return (
    <div className="space-y-8">
      <CoverLetterComposer cv={cv} onGenerated={setLetter} />

      {letter ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Your draft</h2>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(fullText);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const blob = new Blob([fullText], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement("a");
                  anchor.href = url;
                  anchor.download = "cover-letter.txt";
                  anchor.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </div>

          {letter.subject ? (
            <p className="text-sm">
              <span className="font-medium">Subject:</span> {letter.subject}
            </p>
          ) : null}

          <div className="rounded-xl border bg-card p-5">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{letter.body}</pre>
          </div>

          {letter.notes.length ? (
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="text-sm font-medium">Notes from the drafter</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {letter.notes.map((note) => (
                  <li key={note}>— {note}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Read this before sending. A cover letter is a letter — it should sound like you, and everything in it must be
            true.
          </p>
        </section>
      ) : null}
    </div>
  );
}
