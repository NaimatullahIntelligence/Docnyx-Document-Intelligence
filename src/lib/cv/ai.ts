import { chatCompletion, chatJson, aiConfigured } from "@/lib/ai/provider";
import type { CvDocument } from "./model";
import { hasMetric, isVagueBullet } from "./analysis";

const SYSTEM = `You are a CV editor working inside DOCNYX.
Hard rules:
1. Never invent employers, titles, dates, employers, certifications, metrics, institutions, technologies or achievements. If a fact is not in the supplied CV, you may not assert it.
2. You may rephrase, tighten, reorder and clarify existing content. You may only reword.
3. Keep every number exactly as given. Never estimate, extrapolate or round figures.
4. If you think a claim needs evidence you do not have, say so in your note instead of writing it.
5. Keep the candidate's first-person-free, professional tone. British or American spelling should follow the source CV.
6. Output only what is asked. No preamble, no markdown fences.`;

function cvAsText(cv: CvDocument): string {
  const lines: string[] = [];
  lines.push(`Name: ${cv.contact.fullName || "(not stated)"}`);
  if (cv.contact.title) lines.push(`Headline: ${cv.contact.title}`);
  if (cv.summary) lines.push(`\nSUMMARY:\n${cv.summary}`);
  if (cv.experience.length) {
    lines.push("\nEXPERIENCE:");
    for (const item of cv.experience) {
      lines.push(`- ${item.role} | ${item.company} | ${item.start ?? "?"} - ${item.end ?? "?"}`);
      for (const bullet of item.bullets) lines.push(`    * ${bullet}`);
    }
  }
  if (cv.education.length) {
    lines.push("\nEDUCATION:");
    for (const item of cv.education) {
      lines.push(`- ${item.degree} | ${item.institution} | ${item.start ?? "?"} - ${item.end ?? "?"}`);
    }
  }
  if (cv.skills.length) {
    lines.push("\nSKILLS:");
    for (const group of cv.skills) lines.push(`- ${group.label}: ${group.items.join(", ")}`);
  }
  if (cv.projects.length) {
    lines.push("\nPROJECTS:");
    for (const item of cv.projects) {
      lines.push(`- ${item.name}${item.detail ? ` — ${item.detail}` : ""}`);
      for (const bullet of item.bullets) lines.push(`    * ${bullet}`);
    }
  }
  if (cv.certifications.length) {
    lines.push("\nCERTIFICATIONS:");
    for (const item of cv.certifications) lines.push(`- ${item.name}${item.issuer ? ` (${item.issuer})` : ""}`);
  }
  if (cv.languages.length) {
    lines.push("\nLANGUAGES:");
    for (const item of cv.languages) lines.push(`- ${item.name}${item.level ? ` (${item.level})` : ""}`);
  }
  if (cv.awards.length) {
    lines.push("\nAWARDS:");
    for (const award of cv.awards) lines.push(`- ${award}`);
  }
  return lines.join("\n");
}

export type RewriteSuggestion = {
  original: string;
  rewritten: string;
  reason: string;
};

export async function rewriteBullets(
  cv: CvDocument,
  bullets: string[],
): Promise<{ ok: boolean; suggestions: RewriteSuggestion[]; error?: string }> {
  if (!aiConfigured()) {
    return {
      ok: false,
      suggestions: [],
      error:
        "No AI provider is connected, so automatic rewriting is unavailable. Add AI_PROVIDER and AI_API_KEY in .env to enable it. The checklist and deterministic review below still work.",
    };
  }

  const result = await chatJson<{ suggestions: RewriteSuggestion[] }>(
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Rewrite each CV bullet point so it starts with a strong action verb and states the result. Only reword what is already there. If a bullet has no evidence or outcome, keep the meaning and add a note that evidence is missing rather than inventing a number.

Return JSON: { "suggestions": [ { "original": "...", "rewritten": "...", "reason": "..." } ] }

THE CV:
${cvAsText(cv)}

BULLETS TO REWRITE:
${bullets.map((bullet, index) => `${index + 1}. ${bullet}`).join("\n")}`,
      },
    ],
    { temperature: 0.3 },
  );

  if (!result.ok || !result.data) {
    return { ok: false, suggestions: [], error: result.error ?? "The provider did not return usable suggestions." };
  }

  const suggestions = (result.data.suggestions ?? []).filter(
    (suggestion) => suggestion.rewritten && suggestion.original,
  );
  return { ok: true, suggestions };
}

export type TailorResult = {
  ok: boolean;
  summary?: string;
  reorderedBullets?: Record<string, string[]>;
  addedKeywords?: { keyword: string; where: string; supported: boolean }[];
  notes?: string[];
  error?: string;
};

export async function tailorCv(
  cv: CvDocument,
  jobDescription: string,
  jobTitle: string,
): Promise<TailorResult> {
  if (!aiConfigured()) {
    return {
      ok: false,
      error:
        "No AI provider is connected, so AI tailoring is unavailable. Add AI_PROVIDER and AI_API_KEY in .env. The deterministic keyword match still shows which terms are covered and missing.",
    };
  }

  const result = await chatJson<TailorResult>(
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Tailor this CV towards the job description below.

Produce:
1. "summary": a rewritten professional summary (max 70 words) that only uses facts already in the CV and highlights what the role asks for.
2. "reorderedBullets": for each experience entry (identify it by role + company), the same bullet points reordered so the most relevant to the job come first. Do not change the wording of bullets.
3. "addedKeywords": job terms the CV does not currently mention, each with where it could credibly fit. Mark "supported": false when the CV gives no evidence the candidate has it.
4. "notes": short notes for the candidate, including anything you deliberately did not add.

Return JSON with exactly those keys.

THE CV:
${cvAsText(cv)}

JOB TITLE: ${jobTitle || "(not stated)"}

JOB DESCRIPTION:
${jobDescription}`,
      },
    ],
    { temperature: 0.25 },
  );

  if (!result.ok || !result.data) {
    return { ok: false, error: result.error ?? "The provider did not return a usable tailoring result." };
  }

  return {
    ok: true,
    summary: result.data.summary,
    reorderedBullets: result.data.reorderedBullets,
    addedKeywords: result.data.addedKeywords,
    notes: result.data.notes,
  };
}

export type CoverLetterResult = {
  ok: boolean;
  body?: string;
  subject?: string;
  notes?: string[];
  error?: string;
};

export async function writeCoverLetter(
  cv: CvDocument,
  jobDescription: string,
  jobTitle: string,
  company: string,
  tone: "professional" | "enthusiastic" | "concise" = "professional",
): Promise<CoverLetterResult> {
  if (!aiConfigured()) {
    return {
      ok: false,
      error:
        "No AI provider is connected, so cover-letter drafting is unavailable. Add AI_PROVIDER and AI_API_KEY in .env to enable it.",
    };
  }

  const result = await chatJson<CoverLetterResult>(
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Write a cover letter for the role below, using only facts present in the CV.

Rules:
- Maximum 300 words.
- Reference at most three specific achievements from the CV, and only where they relate to the role.
- Do not invent a company culture, a hiring manager's name, or any fact about the employer that is not in the job description.
- Do not claim the candidate is a perfect fit.
- Tone: ${tone}.
- Use the plain-text label "Dear Hiring Team," as the opening line and "Kind regards," as the closing line.
- Do not include the candidate's name or contact details — those are added by the template.

Return JSON: { "subject": "...", "body": "...", "notes": ["..."] }

THE CV:
${cvAsText(cv)}

JOB TITLE: ${jobTitle || "(not stated)"}
COMPANY: ${company || "(not stated)"}

JOB DESCRIPTION:
${jobDescription}`,
      },
    ],
    { temperature: 0.4 },
  );

  if (!result.ok || !result.data) {
    return { ok: false, error: result.error ?? "The provider did not return a usable cover letter." };
  }

  return {
    ok: true,
    subject: result.data.subject,
    body: result.data.body,
    notes: result.data.notes,
  };
}

export type BulletReview = {
  ok: boolean;
  review?: { text: string; issue: string; suggestion: string }[];
  error?: string;
};

/**
 * A deterministic-only review of every bullet, used when no AI provider is
 * available. It flags vagueness and missing evidence without rewriting.
 */
export function localBulletReview(bullets: string[]): BulletReview {
  return {
    ok: true,
    review: bullets.map((text) => {
      if (isVagueBullet(text)) {
        return {
          text,
          issue: "Vague or passive phrasing",
          suggestion: "Start with a concrete action verb and state the result of your work.",
        };
      }
      if (!hasMetric(text)) {
        return {
          text,
          issue: "No evidence of scale",
          suggestion: "Add a truthful number — volume, percentage, time saved or budget — if one applies.",
        };
      }
      return {
        text,
        issue: "Reads clearly",
        suggestion: "Keep it. It states an action and a measurable result.",
      };
    }),
  };
}
