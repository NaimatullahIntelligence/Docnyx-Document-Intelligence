"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CvImporter } from "@/components/cv/cv-importer";
import { useCvDraft } from "@/lib/cv/store";
import type { CvDocument } from "@/lib/cv/model";

type Mode = "application-email" | "follow-up";

type OutreachResult = { subject: string; body: string; notes: string[] };

type ApiResponse = { ok: boolean; error?: string; result?: OutreachResult };

const MODES: { value: Mode; label: string; hint: string }[] = [
  {
    value: "application-email",
    label: "Application email",
    hint: "A short message to send with your CV when applying.",
  },
  {
    value: "follow-up",
    label: "Follow-up letter",
    hint: "A polite nudge after applying, or a thank-you after an interview.",
  },
];

export function CvOutreachClient() {
  const draft = useCvDraft((state) => state.draft);
  const setDraft = useCvDraft((state) => state.setDraft);
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [mode, setMode] = useState<Mode>("application-email");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [result, setResult] = useState<OutreachResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (draft && !cv) setCv(draft);
  }, [draft, cv]);

  if (!cv) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Import your CV first. Drafts are built only from the facts your CV states.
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

  const fullText = result ? `${result.subject}\n\n${result.body}\n` : "";

  async function generate() {
    if (!cv) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/cv/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cv,
          mode,
          jobTitle: jobTitle.trim() || undefined,
          company: company.trim() || undefined,
          recipientName: recipientName.trim() || undefined,
          interviewDate: mode === "follow-up" ? interviewDate.trim() || undefined : undefined,
        }),
      });
      const data = (await res.json()) as ApiResponse;
      if (!data.ok || !data.result) {
        setError(data.error ?? "The draft could not be generated.");
        return;
      }
      setResult(data.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The draft could not be generated.");
    } finally {
      setBusy(false);
    }
  }

  const activeHint = MODES.find((entry) => entry.value === mode)?.hint ?? "";

  return (
    <div className="space-y-8">
      <section className="space-y-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Letter type">
          {MODES.map((entry) => (
            <Button
              key={entry.value}
              type="button"
              size="sm"
              variant={mode === entry.value ? "default" : "outline"}
              onClick={() => {
                setMode(entry.value);
                setResult(null);
                setError(null);
              }}
            >
              {entry.label}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{activeHint}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="outreach-role" className="text-sm font-medium">
              Job title
            </label>
            <input
              id="outreach-role"
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
              placeholder="Senior Data Engineer"
            />
          </div>
          <div>
            <label htmlFor="outreach-company" className="text-sm font-medium">
              Company
            </label>
            <input
              id="outreach-company"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
              placeholder="Example Co"
            />
          </div>
          <div>
            <label htmlFor="outreach-recipient" className="text-sm font-medium">
              Recipient name <span className="text-muted-foreground">(optional)</span>
            </label>
            <input
              id="outreach-recipient"
              value={recipientName}
              onChange={(event) => setRecipientName(event.target.value)}
              className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
              placeholder="Hiring Team"
            />
          </div>
          {mode === "follow-up" ? (
            <div>
              <label htmlFor="outreach-interview" className="text-sm font-medium">
                Interview date <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                id="outreach-interview"
                value={interviewDate}
                onChange={(event) => setInterviewDate(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="12 March 2026"
              />
            </div>
          ) : null}
        </div>

        <Button onClick={() => void generate()} disabled={busy}>
          {busy ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Mail className="me-2 h-4 w-4" />}
          {busy ? "Drafting…" : "Generate draft"}
        </Button>

        {error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </section>

      {result ? (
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
                  anchor.download = mode === "follow-up" ? "follow-up-letter.txt" : "application-email.txt";
                  anchor.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="me-1.5 h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </div>

          <p className="text-sm">
            <span className="font-medium">Subject:</span> {result.subject}
          </p>

          <div className="rounded-xl border bg-card p-5">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{result.body}</pre>
          </div>

          {result.notes.length ? (
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="text-sm font-medium">Notes</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {result.notes.map((note) => (
                  <li key={note}>— {note}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Read this before sending. Everything in it must be true and should sound like you.
          </p>
        </section>
      ) : null}
    </div>
  );
}
