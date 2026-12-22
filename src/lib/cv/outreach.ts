/**
 * Deterministic application email and follow-up letter generators.
 *
 * They are deliberately rule-based: the text is assembled only from facts the
 * CV already contains, so a draft can never invent an employer, a metric or an
 * interview that did not happen. No AI provider is required, and the same input
 * always produces the same letter.
 */

import { hasMetric } from "./analysis";
import type { CvDocument } from "./model";

export type OutreachKind = "application-email" | "follow-up";

export type OutreachInput = {
  jobTitle?: string;
  company?: string;
  recipientName?: string;
  /** Only used by the follow-up generator. */
  interviewDate?: string;
};

export type OutreachResult = {
  kind: OutreachKind;
  subject: string;
  body: string;
  notes: string[];
};

function greeting(recipientName?: string): string {
  return recipientName?.trim() ? `Dear ${recipientName.trim()},` : "Dear Hiring Team,";
}

function contactLine(cv: CvDocument): string {
  const c = cv.contact;
  return [c.email, c.phone, c.location, c.website, c.linkedin].filter(Boolean).join(" · ");
}

function signOff(cv: CvDocument): string {
  const name = cv.contact.fullName.trim() || "Your name";
  const contact = contactLine(cv);
  return ["Kind regards,", name, ...(contact ? [contact] : [])].join("\n");
}

function rolePhrase(input: OutreachInput): string {
  const role = input.jobTitle?.trim();
  const company = input.company?.trim();
  if (role && company) return `the ${role} position at ${company}`;
  if (role) return `the ${role} position`;
  if (company) return `the open position at ${company}`;
  return "the advertised position";
}

/**
 * Up to two achievement bullets, preferring ones that already carry a metric.
 * Order follows the CV (most recent experience first) so the strongest available
 * evidence is reused verbatim.
 */
function evidenceBullets(cv: CvDocument, limit = 2): string[] {
  const bullets = cv.experience.flatMap((item) =>
    item.bullets.map((text) => ({ text: text.trim(), metric: hasMetric(text) })).filter((entry) => entry.text),
  );
  const withMetrics = bullets.filter((entry) => entry.metric);
  return (withMetrics.length ? withMetrics : bullets).slice(0, limit).map((entry) => entry.text);
}

function sharedNotes(cv: CvDocument, input: OutreachInput): string[] {
  const notes: string[] = [];
  if (!input.jobTitle?.trim()) {
    notes.push("No job title was provided, so the letter refers to \"the advertised position\".");
  }
  if (!cv.contact.fullName.trim()) {
    notes.push("Add your name to the CV so the sign-off is complete.");
  }
  return notes;
}

export function buildApplicationEmail(cv: CvDocument, input: OutreachInput = {}): OutreachResult {
  const role = rolePhrase(input);
  const subject = input.jobTitle?.trim()
    ? `Application: ${input.jobTitle.trim()}${input.company?.trim() ? ` — ${input.company.trim()}` : ""}`
    : "Application for the advertised position";

  const lines: string[] = [];
  lines.push(greeting(input.recipientName), "");
  lines.push(`I would like to apply for ${role}. I have attached my CV for the full details.`);

  const evidence = evidenceBullets(cv);
  if (evidence.length) {
    lines.push("", "A couple of things from my CV that are directly relevant:");
    evidence.forEach((bullet) => lines.push(`- ${bullet}`));
  }

  lines.push(
    "",
    "I would welcome the opportunity to discuss how my experience fits what you are looking for.",
    "",
    signOff(cv),
  );

  const notes = sharedNotes(cv, input);
  if (!evidence.some((bullet) => hasMetric(bullet))) {
    notes.push("Your CV has no quantified achievement to reuse, so the email does not claim one.");
  }
  if (cv.experience.length === 0) {
    notes.push("Your CV has no work-experience entries, so the email only introduces you.");
  }
  return { kind: "application-email", subject, body: lines.join("\n").trim(), notes };
}

export function buildFollowUpEmail(cv: CvDocument, input: OutreachInput = {}): OutreachResult {
  const role = rolePhrase(input);
  const subject = input.jobTitle?.trim()
    ? `Following up: ${input.jobTitle.trim()} application`
    : "Following up on my application";

  const lines: string[] = [];
  lines.push(greeting(input.recipientName), "");
  if (input.interviewDate?.trim()) {
    lines.push(
      `Thank you again for taking the time to meet with me on ${input.interviewDate.trim()} about ${role}.`,
      "",
      "I remain very interested in the opportunity and would be glad to provide any further information you need.",
    );
  } else {
    lines.push(
      `I wanted to follow up on my application for ${role}.`,
      "",
      "I remain very interested in the opportunity and would be glad to provide any further information you need. Please let me know if there is anything else that would help your decision.",
    );
  }
  lines.push("", signOff(cv));

  const notes = sharedNotes(cv, input);
  if (!input.interviewDate?.trim()) {
    notes.push("No interview date was provided, so the letter does not refer to a meeting.");
  }
  return { kind: "follow-up", subject, body: lines.join("\n").trim(), notes };
}

/** Combine subject and body for copying or plain-text download. */
export function outreachToPlainText(result: OutreachResult): string {
  return `${result.subject}\n\n${result.body}\n`;
}
