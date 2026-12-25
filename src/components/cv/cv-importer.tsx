"use client";

import { useState } from "react";
import { AlertTriangle, FileUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UploadDropzone } from "@/components/upload-dropzone";
import type { CvDocument } from "@/lib/cv/model";
import { SAMPLE_CV_TEXT } from "@/lib/samples";
import { MAX_UPLOAD_FILE_MB } from "@/lib/product-facts";

type ImportResponse = {
  ok: boolean;
  error?: string;
  cv?: CvDocument;
  confidence?: number;
  notes?: string[];
};

export function CvImporter({
  onImported,
}: {
  onImported: (cv: CvDocument, notes: string[]) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);

  async function parse(input: { file: File | null; text: string }) {
    setBusy(true);
    setError(null);
    setNotes([]);

    try {
      const files = input.file
        ? [
            {
              name: input.file.name,
              data: await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
                reader.onerror = () => reject(new Error("Could not read the file."));
                reader.readAsDataURL(input.file as File);
              }),
            },
          ]
        : [];

      const res = await fetch("/api/cv/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files, text: input.file ? undefined : input.text }),
      });
      const data = (await res.json()) as ImportResponse;

      if (!data.ok || !data.cv) {
        setError(data.error ?? "The CV could not be imported.");
        return;
      }

      setNotes(data.notes ?? []);
      onImported(data.cv, data.notes ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The CV could not be imported.");
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    if (!file && !text.trim()) {
      setError("Choose a file or paste your CV text.");
      return;
    }
    if (busy) return;
    await parse({ file, text });
  }

  async function runSample() {
    if (busy) return;
    setText(SAMPLE_CV_TEXT);
    setFile(null);
    await parse({ file: null, text: SAMPLE_CV_TEXT });
  }

  return (
    <div className="space-y-5">
      <UploadDropzone
        accept="application/pdf,.docx,text/plain"
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setText("");
        }}
        busy={busy}
        label={file ? file.name : "Drop your existing CV here"}
        hint={`PDF, DOCX or TXT — up to ${MAX_UPLOAD_FILE_MB} MB. Scanned PDFs need OCR first.`}
      />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or paste the text</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div>
        <Label htmlFor="cv-import-text">CV text</Label>
        <Textarea
          id="cv-import-text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setFile(null);
          }}
          className="mt-1 min-h-40 font-mono text-xs"
          placeholder={"SUMMARY\n…\n\nEXPERIENCE\nSenior Engineer | Acme | 2021 - 2024\n• Did X, which produced Y\n…"}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void runImport()} disabled={busy}>
          {busy ? <Loader2 className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <FileUp className="me-2 h-4 w-4" />}
          {busy ? "Reading your CV…" : "Import this CV"}
        </Button>
        <Button variant="outline" onClick={() => void runSample()} disabled={busy}>
          Try with a sample CV
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">The sample is synthetic and contains no real personal data.</p>

      {error ? (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}

      {notes.length ? (
        <ul className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
          {notes.map((note) => (
            <li key={note}>— {note}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
