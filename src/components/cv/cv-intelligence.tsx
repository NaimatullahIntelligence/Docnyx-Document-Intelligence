"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import type { CvDocument } from "@/lib/cv/model";

type Finding = {
  id: string;
  severity: "high" | "medium" | "low";
  category: string;
  title: string;
  detail: string;
  target?: { section: string; text?: string };
};

type AnalyzeResponse = {
  ok: boolean;
  error?: string;
  findings?: Finding[];
  score?: number;
  checklist?: { label: string; passed: boolean }[];
  words?: number;
  sections?: number;
};

type Suggestion = { original: string; rewritten: string; reason: string };

export function CvIntelligence({ cv, onApply }: { cv: CvDocument; onApply: (cv: CvDocument) => void }) {
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [review, setReview] = useState<{ text: string; issue: string; suggestion: string }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  async function analyse() {
    setBusy("analyse");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/cv/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv }),
      });
      const data = (await res.json()) as AnalyzeResponse;
      if (!data.ok) {
        setError(data.error ?? "The review failed.");
        return;
      }
      setAnalysis(data);
      setNotice(
        data.score === 100
          ? "Every item on the checklist passes."
          : `${data.checklist?.filter((item) => item.passed).length ?? 0} of ${data.checklist?.length ?? 0} checklist items pass.`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The review failed.");
    } finally {
      setBusy(null);
    }
  }

  async function rewrite() {
    setBusy("rewrite");
    setError(null);
    setNotice(null);
    setSuggestions([]);
    try {
      const res = await fetch("/api/cv/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        suggestions?: Suggestion[];
        review?: { text: string; issue: string; suggestion: string }[];
        notice?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "The rewrite failed.");
        return;
      }
      setSuggestions(data.suggestions ?? []);
      setReview(data.review ?? []);
      if (data.notice) setNotice(data.notice);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The rewrite failed.");
    } finally {
      setBusy(null);
    }
  }

  function applySuggestion(suggestion: Suggestion) {
    onApply({
      ...cv,
      experience: cv.experience.map((item) => ({
        ...item,
        bullets: item.bullets.map((bullet) => (bullet === suggestion.original ? suggestion.rewritten : bullet)),
      })),
    });
    setNotice("Applied. Review the wording before you export.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void analyse()} disabled={busy !== null}>
          {busy === "analyse" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
          {busy === "analyse" ? "Reviewing…" : "Review this CV"}
        </Button>
        <Button variant="outline" onClick={() => void rewrite()} disabled={busy !== null}>
          {busy === "rewrite" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {busy === "rewrite" ? "Rewriting…" : "Improve bullet wording"}
        </Button>
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {notice}
        </p>
      ) : null}

      {analysis?.checklist ? (
        <section>
          <h3 className="text-sm font-semibold">Checklist</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {analysis.checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-2 text-sm">
                <span
                  className={
                    item.passed
                      ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white"
                      : "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] text-muted-foreground"
                  }
                  aria-hidden
                >
                  {item.passed ? "✓" : "!"}
                </span>
                <span className={item.passed ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
              </li>
            ))}
          </ul>
          {analysis.words !== undefined ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {analysis.words} words across {analysis.sections} visible sections.
            </p>
          ) : null}
        </section>
      ) : null}

      {analysis?.findings?.length ? (
        <section>
          <h3 className="text-sm font-semibold">Findings</h3>
          <ul className="mt-3 space-y-2">
            {analysis.findings.map((finding) => (
              <li key={finding.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{finding.title}</p>
                  <Badge
                    variant={finding.severity === "high" ? "destructive" : "outline"}
                    className="text-[10px]"
                  >
                    {finding.severity}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{finding.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {suggestions.length ? (
        <section>
          <h3 className="text-sm font-semibold">Suggested rewrites</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Nothing changes until you apply it. Review every suggestion — an AI rewrite can change meaning.
          </p>
          <ul className="mt-3 space-y-3">
            {suggestions.map((suggestion) => (
              <li key={suggestion.original} className="rounded-xl border bg-card p-4">
                <p className="text-sm text-muted-foreground line-through">{suggestion.original}</p>
                <p className="mt-2 text-sm font-medium">{suggestion.rewritten}</p>
                <p className="mt-1 text-xs text-muted-foreground">{suggestion.reason}</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => applySuggestion(suggestion)}>
                  Apply this wording
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {review.length ? (
        <section>
          <h3 className="text-sm font-semibold">Bullet review</h3>
          <ul className="mt-3 space-y-2">
            {review.map((item) => (
              <li key={item.text} className="rounded-xl border bg-card p-3">
                <p className="text-sm">{item.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{item.issue}.</span> {item.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export function CoverLetterComposer({
  cv,
  onGenerated,
}: {
  cv: CvDocument;
  onGenerated: (letter: { subject: string; body: string; notes: string[]; company?: string; jobTitle?: string }) => void;
}) {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (!jobDescription.trim()) {
      setError("Paste the job description first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cv/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "cover-letter", cv, jobTitle, company, jobDescription }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        subject?: string;
        body?: string;
        notes?: string[];
      };
      if (!data.ok || !data.body) {
        setError(data.error ?? "The cover letter could not be drafted.");
        return;
      }
      onGenerated({
        subject: data.subject ?? "",
        body: data.body,
        notes: data.notes ?? [],
        company: company || undefined,
        jobTitle: jobTitle || undefined,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The cover letter could not be drafted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cover-role" className="text-sm font-medium">
            Job title
          </label>
          <input
            id="cover-role"
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
            placeholder="Senior Data Engineer"
          />
        </div>
        <div>
          <label htmlFor="cover-company" className="text-sm font-medium">
            Company
          </label>
          <input
            id="cover-company"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="cover-jd" className="text-sm font-medium">
          Job description
        </label>
        <Textarea
          id="cover-jd"
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          className="mt-1 min-h-40"
          placeholder="Paste the full job description"
        />
      </div>

      <Button onClick={() => void generate()} disabled={busy}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {busy ? "Drafting…" : "Draft cover letter"}
      </Button>

      {error ? (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
