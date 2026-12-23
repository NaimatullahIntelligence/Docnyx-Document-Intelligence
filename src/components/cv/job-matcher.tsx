"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, MessageSquare, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CvDocument } from "@/lib/cv/model";

type AtsCheck = { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string };

type MatchResponse = {
  ok: boolean;
  error?: string;
  requirements?: { text: string; keywords: string[]; matched: boolean; evidence: string[] }[];
  matchedKeywords?: string[];
  missingKeywords?: string[];
  score?: number;
  summary?: string;
  ats?: {
    score: number;
    checks: AtsCheck[];
    formatRisks: string[];
    quantified: { bullets: number; withMetric: number; ratio: number };
    sections: { present: string[]; missing: string[] };
    countryNotes: string[];
  };
};

type InterviewResponse = {
  ok: boolean;
  error?: string;
  questions?: { group: string; prompt: string }[];
  disclaimer?: string;
};

export function JobMatcher({ cv }: { cv: CvDocument }) {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [interviewBusy, setInterviewBusy] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const [interview, setInterview] = useState<InterviewResponse | null>(null);

  async function compare() {
    if (!jobDescription.trim()) {
      setError("Paste the job description first.");
      return;
    }
    setBusy(true);
    setError(null);
    setInterview(null);
    setInterviewError(null);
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

  async function prepareInterview() {
    if (!jobDescription.trim()) {
      setInterviewError("Paste the job description first.");
      return;
    }
    setInterviewBusy(true);
    setInterviewError(null);
    try {
      const res = await fetch("/api/cv/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv, jobTitle, company, jobDescription }),
      });
      const data = (await res.json()) as InterviewResponse;
      if (!data.ok || !data.questions) {
        setInterviewError(data.error ?? "Could not prepare questions.");
        return;
      }
      setInterview(data);
    } catch (caught) {
      setInterviewError(caught instanceof Error ? caught.message : "Could not prepare questions.");
    } finally {
      setInterviewBusy(false);
    }
  }

  const interviewGroups = (interview?.questions ?? []).reduce<{ group: string; prompts: string[] }[]>(
    (groups, question) => {
      const existing = groups.find((candidate) => candidate.group === question.group);
      if (existing) existing.prompts.push(question.prompt);
      else groups.push({ group: question.group, prompts: [question.prompt] });
      return groups;
    },
    [],
  );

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
            className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm sm:h-10"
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
            className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm sm:h-10"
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
        {busy ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Target className="me-2 h-4 w-4" />}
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

          {result.ats ? (
            <section className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">ATS readiness</h3>
                <p className="text-2xl font-semibold tracking-tight">{result.ats.score}%</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Deterministic checks against this job description. Applicant tracking systems differ by employer, so
                treat this as a guide.
              </p>
              <ul className="mt-4 space-y-2">
                {result.ats.checks.map((check) => (
                  <li key={check.id} className="flex items-start gap-2 text-sm">
                    <span
                      className={
                        check.status === "pass"
                          ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success text-2xs text-success-foreground"
                          : check.status === "warn"
                            ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-warning/60 text-2xs text-warning"
                            : "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-destructive/60 text-2xs text-destructive"
                      }
                      aria-hidden
                    >
                      {check.status === "pass" ? "✓" : check.status === "warn" ? "!" : "×"}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">{check.label}</p>
                      <p className="text-xs text-muted-foreground">{check.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {result.ats.formatRisks.length ? (
                <div className="mt-4 rounded-lg border border-warning/40 bg-warning/5 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-warning">Format risks</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {result.ats.formatRisks.map((risk) => (
                      <li key={risk}>{risk}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {result.ats.countryNotes.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Country notes</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {result.ats.countryNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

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
                            ? "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success text-2xs text-success-foreground"
                            : "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-2xs text-muted-foreground"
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

          <section className="rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Interview preparation</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Practice prompts derived from your CV and this description. They are not predictions of what an
                  employer will ask.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void prepareInterview()} disabled={interviewBusy}>
                {interviewBusy ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <MessageSquare className="me-2 h-4 w-4" />
                )}
                {interviewBusy ? "Preparing…" : interview ? "Regenerate questions" : "Prepare questions"}
              </Button>
            </div>

            {interviewError ? (
              <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {interviewError}
              </p>
            ) : null}

            {interviewGroups.length ? (
              <div className="mt-5 space-y-5">
                {interviewGroups.map((group) => (
                  <div key={group.group}>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.group}</h4>
                    <ul className="mt-2 space-y-2">
                      {group.prompts.map((prompt, index) => (
                        <li key={`${group.group}-${index}`} className="rounded-lg border bg-muted/20 p-3 text-sm">
                          {prompt}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {interview?.disclaimer ? (
                  <p className="text-xs text-muted-foreground">{interview.disclaimer}</p>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
