"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverLetterComposer } from "@/components/cv/cv-intelligence";
import { CvImporter } from "@/components/cv/cv-importer";
import { useCvDraft } from "@/lib/cv/store";
import type { CvDocument } from "@/lib/cv/model";

type Letter = {
  subject: string;
  body: string;
  notes: string[];
  company?: string;
  jobTitle?: string;
};

type PackResponse = {
  ok: boolean;
  error?: string;
  files?: { name: string; mime: string; data: string }[];
};

export function CvCoverLetterClient() {
  const draft = useCvDraft((state) => state.draft);
  const setDraft = useCvDraft((state) => state.setDraft);
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [letter, setLetter] = useState<Letter | null>(null);
  const [copied, setCopied] = useState(false);
  const [packBusy, setPackBusy] = useState<"pdf" | "docx" | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  async function downloadPack(format: "pdf" | "docx") {
    if (!cv || !letter) return;
    setPackBusy(format);
    setError(null);
    try {
      const res = await fetch("/api/cv/pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cv,
          format,
          letter: {
            subject: letter.subject || undefined,
            body: letter.body,
            company: letter.company,
            jobTitle: letter.jobTitle,
          },
        }),
      });
      const data = (await res.json()) as PackResponse;
      if (!data.ok || !data.files?.[0]) {
        setError(data.error ?? "The application pack could not be built.");
        return;
      }
      const file = data.files[0];
      const blob = new Blob([Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0))], {
        type: file.mime,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The application pack could not be built.");
    } finally {
      setPackBusy(null);
    }
  }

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
                <Copy className="me-1.5 h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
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
                <Download className="me-1.5 h-3.5 w-3.5" /> Download
              </Button>
              <Button
                size="sm"
                onClick={() => void downloadPack("pdf")}
                disabled={packBusy !== null}
              >
                {packBusy === "pdf" ? (
                  <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Package className="me-1.5 h-3.5 w-3.5" />
                )}
                Pack (PDF)
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void downloadPack("docx")}
                disabled={packBusy !== null}
              >
                {packBusy === "docx" ? (
                  <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                ) : null}
                Pack (Word)
              </Button>
            </div>
          </div>

          {error ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}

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
