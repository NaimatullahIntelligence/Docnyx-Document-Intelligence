"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import type { CvDocument } from "@/lib/cv/model";

type MatchResponse = {
  ok: boolean;
  error?: string;
  requirements?: { text: string; keywords: string[]; matched: boolean; evidence: string[] }[];
  matchedKeywords?: string[];
  missingKeywords?: string[];
  score?: number;
  summary?: string;
};

export function JobMatcher({ cv }: { cv: CvDocument }) {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResponse | null>(null);

  async function compare() {
    if (!jobDescription.trim()) {
      setError("Paste the job description first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cv/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv, jobTitle, company, jobDescription }),
      });
      const data = (await res.json()) as MatchResponse;
      if (!data.ok) {
        setError(data.error ?? "The comparison failed.");
        return;
      }
      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The comparison failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="job-role" className="text-sm font-medium">
            Job title
          </label>
          <input
            id="job-role"
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
            placeholder="Senior Data Engineer"
          />
        </div>
        <div>
          <label htmlFor="job-company" className="text-sm font-medium">
            Company
          </label>
          <input
            id="job-company"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="job-description" className="text-sm font-medium">
          Job description
        </label>
        <Textarea
          id="job-description"
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          className="mt-1 min-h-48"
          placeholder="Paste the full job description, including the requirements list."
        />
      </div>

      <Button onClick={() => void compare()} disabled={busy}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Target className="mr-2 h-4 w-4" />}
        {busy ? "Comparing…" : "Compare with this CV"}
      </Button>

      {error ? (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-baseline gap-3">
              <p className="text-3xl font-semibold tracking-tight">{result.score ?? 0}%</p>
              <p className="text-sm text-muted-foreground">term coverage</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{result.summary}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              This measures how many terms from the description appear somewhere in your CV. It is not a prediction of
              hiring, and applicant tracking systems differ by employer.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-semibold">Terms your CV already covers</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(result.matchedKeywords ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No matches yet.</p>
              ) : null}
              {(result.matchedKeywords ?? []).map((keyword) => (
                <Badge key={keyword} variant="secondary" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {keyword}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold">Terms not found in your CV</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Only mention these if they are genuinely true of your experience. Adding a keyword you cannot evidence
              fails in an interview.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(result.missingKeywords ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing missing — good coverage.</p>
              ) : null}
              {(result.missingKeywords ?? []).map((keyword) => (
                <Badge key={keyword} variant="outline">
                  {keyword}
                </Badge>
              ))}
            </div>
          </section>

          {result.requirements?.length ? (
            <section>
              <h3 className="text-sm font-semibold">Requirement by requirement</h3>
              <ul className="mt-3 space-y-2">
                {result.requirements.map((requirement, index) => (
                  <li key={`${requirement.text.slice(0, 32)}-${index}`} className="rounded-xl border bg-card p-4">
                    <div className="flex items-start gap-2">
                      <span
                        className={
                          requirement.matched
                            ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white"
                            : "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] text-muted-foreground"
                        }
                        aria-hidden
                      >
                        {requirement.matched ? "✓" : "!"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm">{requirement.text}</p>
                        {requirement.evidence.length ? (
                          <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                            …{requirement.evidence[0]}…
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
