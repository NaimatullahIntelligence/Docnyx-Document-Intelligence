import { hasMetric, isVagueBullet } from "./analysis";
import { atsNotesFor, getCountryPack } from "./countries";
import { contentIdeas } from "./content-library";
import { matchJob } from "./job-match";
import { allBullets, countWords, visibleSections, type CvDocument } from "./model";
import { getCvTemplate } from "./templates";

export type AtsStatus = "pass" | "warn" | "fail";

export type AtsCheck = {
  id: string;
  label: string;
  status: AtsStatus;
  detail: string;
  weight: number;
};

export type KeywordCoverage = {
  total: number;
  matched: string[];
  missing: string[];
  /** matched / total, 0–1. */
  coverage: number;
  /** The job-match score, 0–100. */
  score: number;
};

export type AtsReport = {
  score: number;
  checks: AtsCheck[];
  keywordCoverage: KeywordCoverage | null;
  formatRisks: string[];
  quantified: { bullets: number; withMetric: number; ratio: number };
  sections: { present: string[]; missing: string[] };
  countryNotes: string[];
  suggestions: {
    family: string | null;
    familyAr: string | null;
    summaries: string[];
    summariesAr: string[];
    bullets: string[];
    bulletsAr: string[];
    skills: string[];
  };
};

export type AtsOptions = {
  jobDescription?: string;
  country?: string;
};

const STATUS_VALUE: Record<AtsStatus, number> = { pass: 1, warn: 0.5, fail: 0 };

function statusFor(value: number, pass: number, warn: number): AtsStatus {
  return value >= pass ? "pass" : value >= warn ? "warn" : "fail";
}

/**
 * Deterministic ATS audit. Every check is derived from the CV's own text and
 * the pasted job description; nothing is scored by a model and no requirement
 * is invented.
 */
export function atsAudit(cv: CvDocument, options: AtsOptions = {}): AtsReport {
  const country = options.country ?? cv.country;
  const pack = getCountryPack(country);
  const template = getCvTemplate(cv.templateId);
  const shown = visibleSections(cv).map((section) => section.kind);
  const bullets = allBullets(cv);
  const withMetric = bullets.filter((bullet) => hasMetric(bullet.text)).length;
  const ratio = bullets.length ? withMetric / bullets.length : 0;
  const words = countWords(cv);
  const longBullets = bullets.filter((bullet) => bullet.text.split(/\s+/).length > 40);
  const vague = bullets.filter((bullet) => isVagueBullet(bullet.text));

  const present: string[] = [];
  const missing: string[] = [];
  const require = (kind: "summary" | "experience" | "education" | "skills", has: boolean) => {
    (has ? present : missing).push(kind);
  };
  require("summary", cv.summary.trim().length > 0);
  require("experience", cv.experience.length > 0);
  require("education", cv.education.length > 0);
  require("skills", cv.skills.some((group) => group.items.length > 0));

  const checks: AtsCheck[] = [];

  const contactReady = Boolean(cv.contact.fullName.trim() && cv.contact.email?.trim() && cv.contact.phone?.trim());
  checks.push({
    id: "contact",
    label: "Name, email and phone are machine-readable",
    status: contactReady ? "pass" : cv.contact.email?.trim() ? "warn" : "fail",
    detail: contactReady
      ? "Contact details are present as text."
      : "Recruiters and parsers need your name, email and phone as plain text in the header.",
    weight: 2,
  });

  const missingCore = missing.filter((kind) => kind !== "education");
  const sectionStatus: AtsStatus = missingCore.length === 0 ? (missing.length === 0 ? "pass" : "warn") : missingCore.length === 1 ? "warn" : "fail";
  checks.push({
    id: "sections",
    label: "Core sections are present",
    status: sectionStatus,
    detail: missing.length
      ? `Missing: ${missing.join(", ")}. Add the core sections and keep their headings standard.`
      : "Summary, experience, education and skills are all present.",
    weight: 2,
  });

  const datedRoles = cv.experience.filter((item) => item.start || item.end).length;
  const dateStatus: AtsStatus = cv.experience.length === 0 ? "fail" : datedRoles === cv.experience.length ? "pass" : "warn";
  checks.push({
    id: "dates",
    label: "Every role has dates",
    status: dateStatus,
    detail: `${datedRoles} of ${cv.experience.length} roles have a start or end date.`,
    weight: 2,
  });

  const rolesWithBullets = cv.experience.filter((item) => item.bullets.length > 0).length;
  const bulletStatus: AtsStatus =
    cv.experience.length === 0 ? "fail" : rolesWithBullets === cv.experience.length ? "pass" : "warn";
  checks.push({
    id: "bullet-coverage",
    label: "Every role has achievement bullets",
    status: bulletStatus,
    detail: `${rolesWithBullets} of ${cv.experience.length} roles have bullet points.`,
    weight: 2,
  });

  checks.push({
    id: "quantified",
    label: "Bullets carry quantifiable evidence",
    status: statusFor(ratio, 0.5, 0.25),
    detail: `${withMetric} of ${bullets.length} bullets contain a number, percentage, amount or scale.`,
    weight: 3,
  });

  const summaryWords = cv.summary.split(/\s+/).filter(Boolean).length;
  const summaryStatus: AtsStatus =
    summaryWords === 0 ? "fail" : summaryWords >= 25 && summaryWords <= 90 ? "pass" : "warn";
  checks.push({
    id: "summary",
    label: "Summary is the right length",
    status: summaryStatus,
    detail: summaryWords === 0
      ? "Add a 2–4 line professional summary."
      : `${summaryWords} words. Aim for 25–90 words covering role, experience and focus.`,
    weight: 1,
  });

  const vagueRatio = bullets.length ? vague.length / bullets.length : 0;
  checks.push({
    id: "clarity",
    label: "Bullets avoid filler phrasing",
    status: bullets.length === 0 ? "fail" : statusFor(1 - vagueRatio, 0.7, 0.4),
    detail: vague.length
      ? `${vague.length} bullet${vague.length === 1 ? "" : "s"} start with or contain weak phrasing such as "responsible for".`
      : "No filler phrasing was detected.",
    weight: 2,
  });

  let keywordCoverage: KeywordCoverage | null = null;
  if (options.jobDescription?.trim()) {
    const match = matchJob(cv, { text: options.jobDescription });
    const total = new Set([...match.matchedKeywords, ...match.missingKeywords]).size;
    const coverage = total ? match.matchedKeywords.length / total : 0;
    keywordCoverage = {
      total,
      matched: match.matchedKeywords,
      missing: match.missingKeywords,
      coverage,
      score: match.score,
    };
    checks.push({
      id: "keywords",
      label: "CV covers the job description's keywords",
      status: statusFor(coverage, 0.6, 0.35),
      detail: `${match.matchedKeywords.length} of ${total} key terms found. Add missing terms only where they are genuinely true.`,
      weight: 3,
    });
  }

  const formatRisks: string[] = [];
  if (template.layout === "two") {
    formatRisks.push("This two-column template can scramble reading order in older ATS; the plain single-column templates parse most reliably.");
  }
  if (template.category === "creative") {
    formatRisks.push("Creative layouts may be parsed as images or out of order; keep a plain-text version for applications.");
  }
  if (words > 1400) {
    formatRisks.push(`The CV is about ${words} words, which usually runs past two pages. Trim older or less relevant detail.`);
  }
  if (longBullets.length) {
    formatRisks.push(`${longBullets.length} bullet${longBullets.length === 1 ? "" : "s"} exceed 40 words; shorten them to one idea each.`);
  }
  if (cv.photo && pack.photo === "avoid") {
    formatRisks.push("A photo is included for a market that usually omits one, and many ATS ignore images anyway.");
  }
  if (cv.personalDetails && Object.values(cv.personalDetails).some(Boolean) && pack.personalDetails === "avoid") {
    formatRisks.push("Personal details are included for a market that usually omits them; consider removing them.");
  }
  if (shown.length < 3) {
    formatRisks.push("Fewer than three sections are visible, which can look incomplete to a parser.");
  }

  checks.push({
    id: "format",
    label: "Format is ATS-safe",
    status: formatRisks.length === 0 ? "pass" : formatRisks.length <= 2 ? "warn" : "fail",
    detail: formatRisks.length ? formatRisks.join(" ") : "Layout, length and template are within common ATS limits.",
    weight: 2,
  });

  const weightTotal = checks.reduce((sum, check) => sum + check.weight, 0);
  const weightPassed = checks.reduce((sum, check) => sum + check.weight * STATUS_VALUE[check.status], 0);
  const score = Math.round((weightPassed / weightTotal) * 100);

  const ideas = contentIdeas(cv.targetRole || cv.contact.title);
  const skills = [
    ...ideas.skills.core,
    ...ideas.skills.tools,
    ...ideas.skills.soft,
  ].slice(0, 12);

  return {
    score,
    checks,
    keywordCoverage,
    formatRisks,
    quantified: { bullets: bullets.length, withMetric, ratio: Math.round(ratio * 100) / 100 },
    sections: { present, missing },
    countryNotes: atsNotesFor(country),
    suggestions: {
      family: ideas.family?.label ?? null,
      familyAr: ideas.family?.labelAr ?? null,
      summaries: ideas.summaries.map((entry) => entry.en),
      summariesAr: ideas.summaries.map((entry) => entry.ar ?? ""),
      bullets: ideas.bullets.slice(0, 4).map((entry) => entry.en),
      bulletsAr: ideas.bullets.slice(0, 4).map((entry) => entry.ar ?? ""),
      skills,
    },
  };
}
