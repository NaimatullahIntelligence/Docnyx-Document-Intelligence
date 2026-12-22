import {
  createEmptyCv,
  type CvDocument,
  type CvEducationItem,
  type CvExperienceItem,
  type CvSkillGroup,
} from "./model";

type SectionKind = CvDocument["sections"][number]["kind"];

const SECTION_ALIASES: { kind: SectionKind; patterns: RegExp[] }[] = [
  { kind: "summary", patterns: [/^(professional\s+)?(summary|profile|objective|about( me)?|overview)$/i] },
  {
    kind: "experience",
    patterns: [/^(work\s+)?(experience|employment|career history|professional experience|work history)$/i],
  },
  { kind: "education", patterns: [/^(education|academic( background| qualifications)?|qualifications)$/i] },
  { kind: "skills", patterns: [/^(technical\s+|core\s+|key\s+)?skills$|^competencies$|^areas of expertise$/i] },
  { kind: "projects", patterns: [/^(selected )?projects?$|^portfolio$|^personal projects$/i] },
  { kind: "certifications", patterns: [/^(certifications?|licences?|licenses?|courses)$/i] },
  { kind: "languages", patterns: [/^(languages?|linguistic skills)$/i] },
  { kind: "awards", patterns: [/^(awards?|honors?|honours|achievements|publications)$/i] },
];

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /(?:\+\d[\d\s().-]{7,}\d)/;
const LINKEDIN = /(?:linkedin\.com\/in\/[A-Za-z0-9_-]+)/i;
const WEBSITE = /(?:https?:\/\/[^\s|]+|(?:www\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i;

const DATE_RANGE =
  /((?:[A-Za-z]{3,9}\.?\s+)?\d{4}|\d{1,2}\/\d{4})\s*(?:[–\-—]{1,2}\s*((?:[A-Za-z]{3,9}\.?\s+)?\d{4}|present|current|now))?/i;

function normalise(line: string): string {
  return line.replace(/\s+/g, " ").trim();
}

function isBullet(line: string): boolean {
  return /^([-•▪◦*‣●]|\d+[.)])\s+/.test(line.trim());
}

function stripBullet(line: string): string {
  return line.replace(/^([-•▪◦*‣●]|\d+[.)])\s+/, "").trim();
}

function matchSection(line: string): SectionKind | null {
  const cleaned = normalise(line).replace(/[:：]$/, "").trim();
  if (!cleaned || cleaned.length > 40) return null;
  for (const alias of SECTION_ALIASES) {
    if (alias.patterns.some((pattern) => pattern.test(cleaned))) return alias.kind;
  }
  return null;
}

function splitDates(text: string): { start?: string; end?: string; rest: string } {
  const match = DATE_RANGE.exec(text);
  if (!match || match.index === undefined) return { rest: text };
  const start = match[1]?.trim();
  const end = match[2]?.trim();
  const rest = (text.slice(0, match.index) + text.slice(match.index + match[0].length))
    .replace(/[|·,\-–—]+\s*$/, "")
    .trim();
  return { start, end, rest };
}

/** Splits "Senior Engineer, Acme · 2021 – 2024" into role / company / dates. */
function splitEntryHeading(line: string): { role: string; organisation: string; start?: string; end?: string } {
  const { start, end, rest } = splitDates(line);
  const [first, ...restParts] = rest.split(/\s+(?:[|·–—]|,\s+at\s+|\s+-\s+)\s+/).filter(Boolean);
  const role = first?.trim() || rest.trim();
  const organisation = restParts.join(" ").replace(/^[,|·–—-]\s*/, "").trim();
  return { role, organisation, start, end };
}

/**
 * Education headings are usually written as "MSc Computer Science, University
 * of X, 2019" rather than pipe-separated, so commas are treated as the
 * separator here.
 */
function splitEducationHeading(line: string): {
  degree: string;
  institution: string;
  start?: string;
  end?: string;
} {
  const { start, end, rest } = splitDates(line);
  const parts = rest
    .split(/\s*,\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  const degree = parts[0] ?? rest;
  const institution = parts.slice(1).join(", ");
  return { degree, institution, start, end };
}

export type CvParseResult = {
  cv: CvDocument;
  confidence: number;
  notes: string[];
};

/**
 * Deterministic CV parser. Reads plain text (extracted from PDF, DOCX or
 * pasted) and maps headings, contact details and bullet lists into the
 * structured CV model. Nothing here invents content.
 */
export function parseCvText(text: string, name = "Imported CV"): CvParseResult {
  const cv = createEmptyCv(name);
  const notes: string[] = [];

  const lines = text
    .split(/\r?\n/)
    .map(normalise)
    .filter((line) => line.length > 0);

  // Pass 1 — locate section headings and split the document into blocks.
  const blocks: { kind: SectionKind | "header"; lines: string[] }[] = [];
  let current: { kind: SectionKind; lines: string[] } | null = null;
  let headings = 0;

  for (const line of lines) {
    const kind = matchSection(line);
    if (kind) {
      headings += 1;
      current = { kind, lines: [] };
      blocks.push(current);
      const section = cv.sections.find((candidate) => candidate.kind === kind);
      if (section) section.visible = true;
      continue;
    }
    if (current) current.lines.push(line);
    else blocks.push({ kind: "header", lines: [line] });
  }

  // Pass 2 — contact details and name come from the text before the first heading.
  const headerLines = blocks
    .filter((block) => block.kind === "header")
    .flatMap((block) => block.lines)
    .slice(0, 10);
  const headerText = headerLines.join(" \n ");

  cv.contact.email = EMAIL.exec(headerText)?.[0];
  cv.contact.phone = PHONE.exec(headerText)?.[0]?.trim();
  cv.contact.linkedin = LINKEDIN.exec(headerText)?.[0];
  cv.contact.website = WEBSITE.exec(headerText)?.[0];

  const nameLine = headerLines.find(
    (line) =>
      /^[A-Z][A-Za-zÀ-ÿ'.-]+(?:\s+[A-Z][A-Za-zÀ-ÿ'.-]+){1,3}$/.test(line) &&
      line.length < 60 &&
      !EMAIL.test(line) &&
      !PHONE.test(line),
  );
  if (nameLine) cv.contact.fullName = nameLine;

  const locationLine = headerLines.find(
    (line) =>
      line !== nameLine &&
      !EMAIL.test(line) &&
      !PHONE.test(line) &&
      line.length < 60 &&
      /[A-Za-zÀ-ÿ]/.test(line) &&
      /[,\-–—]/.test(line) &&
      !/^(curriculum vitae|cv|resume|résumé)$/i.test(line),
  );
  if (locationLine) cv.contact.location = locationLine;

  const titleLine = headerLines.find(
    (line) =>
      line !== nameLine &&
      line !== locationLine &&
      line.length < 70 &&
      !EMAIL.test(line) &&
      !PHONE.test(line) &&
      !/^(curriculum vitae|cv|resume|résumé)$/i.test(line) &&
      /^[A-Za-zÀ-ÿ]/.test(line),
  );
  if (titleLine) cv.contact.title = titleLine;

  // Pass 3 — section content.
  for (const block of blocks) {
    if (block.kind === "header") continue;

    switch (block.kind) {
      case "summary": {
        cv.summary = block.lines.join(" ").trim();
        break;
      }
      case "experience": {
        let current: CvExperienceItem | null = null;
        for (const line of block.lines) {
          if (isBullet(line)) {
            if (!current) {
              current = {
                id: crypto.randomUUID(),
                role: "Experience",
                company: "Organisation not stated",
                bullets: [],
              };
              cv.experience.push(current);
            }
            current.bullets.push(stripBullet(line));
            continue;
          }
          const heading = splitEntryHeading(line);
          current = {
            id: crypto.randomUUID(),
            role: heading.role,
            company: heading.organisation || "Organisation not stated",
            start: heading.start,
            end: heading.end,
            bullets: [],
          };
          cv.experience.push(current);
        }
        break;
      }
      case "education": {
        let current: CvEducationItem | null = null;
        for (const line of block.lines) {
          if (isBullet(line)) {
            const text = stripBullet(line);
            if (!current) {
              current = { id: crypto.randomUUID(), degree: text, institution: "Institution not stated" };
              cv.education.push(current);
            } else {
              current.detail = [current.detail, text].filter(Boolean).join(" ");
            }
            continue;
          }
          const heading = splitEducationHeading(line);
          current = {
            id: crypto.randomUUID(),
            degree: heading.degree,
            institution: heading.institution || "Institution not stated",
            start: heading.start,
            end: heading.end,
          };
          cv.education.push(current);
        }
        break;
      }
      case "skills": {
        const groups: CvSkillGroup[] = [];
        let group: CvSkillGroup = { id: crypto.randomUUID(), label: "Skills", items: [] };

        for (const line of block.lines) {
          const cleaned = stripBullet(line);
          const separator = cleaned.match(/^([^:]{1,30}):\s*(.+)$/);
          if (separator) {
            // A labelled line starts a new group.
            if (group.items.length) groups.push(group);
            group = { id: crypto.randomUUID(), label: separator[1].trim(), items: [] };
            group.items.push(
              ...separator[2]
                .split(/[,;|]/)
                .map((item) => item.trim())
                .filter(Boolean),
            );
          } else {
            group.items.push(
              ...cleaned
                .split(/[,;|]/)
                .map((item) => item.trim())
                .filter(Boolean),
            );
          }
        }
        if (group.items.length) groups.push(group);

        for (const candidate of groups) {
          candidate.items = [...new Set(candidate.items)].filter(Boolean);
          if (candidate.items.length) cv.skills.push(candidate);
        }
        break;
      }
      case "projects": {
        for (const line of block.lines) {
          if (isBullet(line)) {
            const text = stripBullet(line);
            if (cv.projects.length) cv.projects[cv.projects.length - 1].bullets.push(text);
            else cv.projects.push({ id: crypto.randomUUID(), name: "Project", bullets: [text] });
          } else {
            cv.projects.push({ id: crypto.randomUUID(), name: line, bullets: [] });
          }
        }
        break;
      }
      case "certifications": {
        for (const line of block.lines) {
          const cleaned = stripBullet(line);
          const [title, ...rest] = cleaned.split(/\s*[|·–—-]\s*/);
          cv.certifications.push({
            id: crypto.randomUUID(),
            name: title ?? cleaned,
            issuer: rest.join(" ").trim() || undefined,
          });
        }
        break;
      }
      case "languages": {
        for (const line of block.lines) {
          const cleaned = stripBullet(line);
          const match = cleaned.match(/^(.+?)\s*[(\[]\s*(.+?)\s*[)\]]$/);
          if (match) {
            cv.languages.push({ id: crypto.randomUUID(), name: match[1].trim(), level: match[2].trim() });
          } else {
            const parts = cleaned.split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
            if (parts.length > 1) {
              for (const part of parts) cv.languages.push({ id: crypto.randomUUID(), name: part });
            } else if (cleaned) {
              cv.languages.push({ id: crypto.randomUUID(), name: cleaned });
            }
          }
        }
        break;
      }
      case "awards": {
        for (const line of block.lines) {
          const cleaned = stripBullet(line);
          if (cleaned) cv.awards.push(cleaned);
        }
        break;
      }
      default:
        break;
    }
  }

  const recognised = headings + (cv.experience.length ? 1 : 0) + (cv.skills.length ? 1 : 0);
  const confidence = Math.max(0.15, Math.min(1, recognised / 6));

  if (!cv.contact.fullName) notes.push("Could not detect your name — add it in the contact panel.");
  if (!cv.experience.length) notes.push("No work experience was detected — add roles manually or check the import.");
  if (!cv.skills.length) notes.push("No skills section was detected.");
  if (headings === 0) notes.push("No standard section headings were found, so the layout was guessed.");

  return { cv, confidence, notes };
}

export type CvFinding = {
  id: string;
  severity: "high" | "medium" | "low";
  category: "structure" | "clarity" | "evidence" | "consistency" | "completeness";
  title: string;
  detail: string;
  target?: { section: string; text?: string };
};

const VAGUE_PHRASES: { pattern: RegExp; suggestion: string }[] = [
  { pattern: /\bresponsible for\b/i, suggestion: "Start with a concrete action verb and name the outcome." },
  { pattern: /\bworked on\b/i, suggestion: "Say what you built or changed, and the result it produced." },
  { pattern: /\bhelped (with|to)\b/i, suggestion: "Describe your own contribution and its measurable effect." },
  { pattern: /\bassisted\b/i, suggestion: "Replace with the action you personally took." },
  { pattern: /\bduties included\b/i, suggestion: "Rewrite as achievements, not tasks." },
  { pattern: /\bteam player\b/i, suggestion: "Replace with evidence — a collaboration you delivered." },
  { pattern: /\bhard[- ]working\b/i, suggestion: "Replace with a result that shows the same quality." },
];

const WEAK_VERBS = /^(participated|contributed|assisted|helped|supported|worked|was involved|attended|served|handled)\b/i;

export function isVagueBullet(text: string): boolean {
  return VAGUE_PHRASES.some((entry) => entry.pattern.test(text)) || WEAK_VERBS.test(text.trim());
}

export function hasMetric(text: string): boolean {
  const patterns = [
    // 62%, 12 percent
    /\b\d+(\.\d+)?\s*(%|percent)\b/i,
    // 12M users, 400TB, 3k, 1.2bn, 5 million
    /\b\d+(\.\d+)?\s*(k|m|bn|b|thousand|million|billion|trillion)\b/i,
    // $1.2m, £40,000, USD 500
    /[$£€]\s?\d[\d,.]*\s*(k|m|bn|b|million|billion)?\b/i,
    // 30 per week, 12 users, 5 days, 3 teams
    /\b\d+(\.\d+)?\s+(per|users|customers|clients|people|requests|employees|days|weeks|months|years|hours|minutes|teams|countries|stores|locations|tickets|orders|cases|sources|endpoints|models)\b/i,
    // 30 x faster
    /\b\d+(\.\d+)?\s*x\b/i,
  ];
  return patterns.some((pattern) => pattern.test(text));
}

function isPassive(text: string): boolean {
  return /\b(was|were|helped|assisted|responsible for|worked on|in charge of|did|participated)\b/i.test(text);
}

export type CvAnalysis = {
  findings: CvFinding[];
  score: number;
  checklist: { label: string; passed: boolean }[];
};

export function analyseCv(cv: CvDocument): CvAnalysis {
  const findings: CvFinding[] = [];
  const bullets = cv.experience.flatMap((item) => item.bullets);

  const structureIssues: string[] = [];
  if (!cv.contact.fullName.trim()) structureIssues.push("Add your name — it is the first thing a recruiter checks.");
  if (!cv.contact.email?.trim()) structureIssues.push("Add an email address so employers can reach you.");
  if (!cv.contact.phone?.trim()) structureIssues.push("Add a phone number.");
  if (!cv.summary.trim()) structureIssues.push("Add a short professional summary (2–4 lines).");
  if (cv.experience.length === 0) structureIssues.push("Add at least one work experience entry.");
  if (cv.skills.length === 0) {
    structureIssues.push("Add a skills section with the tools and domains you want to be found for.");
  }
  if (structureIssues.length) {
    findings.push({
      id: "structure",
      severity: "high",
      category: "structure",
      title: "Incomplete sections",
      detail: structureIssues.join(" "),
    });
  }

  const experienceIssues: string[] = [];
  for (const item of cv.experience) {
    if (!item.bullets.length) experienceIssues.push(`${item.role} at ${item.company} has no bullet points.`);
    if (!item.start && !item.end) experienceIssues.push(`${item.role} at ${item.company} has no dates.`);
  }
  if (experienceIssues.length) {
    findings.push({
      id: "experience",
      severity: "medium",
      category: "completeness",
      title: "Experience entries need detail",
      detail: experienceIssues.join(" "),
    });
  }

  for (const bullet of bullets) {
    const match = VAGUE_PHRASES.find((entry) => entry.pattern.test(bullet));
    if (match) {
      findings.push({
        id: `vague-${bullet.slice(0, 24)}`,
        severity: "medium",
        category: "clarity",
        title: "Vague phrasing",
        detail: `“${bullet}” — ${match.suggestion}`,
        target: { section: "Work experience", text: bullet },
      });
    } else if (WEAK_VERBS.test(bullet.trim())) {
      findings.push({
        id: `weak-${bullet.slice(0, 24)}`,
        severity: "low",
        category: "clarity",
        title: "Weak opening verb",
        detail: `“${bullet}” starts with a passive verb. Start with what you did.`,
        target: { section: "Work experience", text: bullet },
      });
    }
  }

  const noEvidence = bullets.filter((bullet) => !hasMetric(bullet));
  if (bullets.length >= 3 && noEvidence.length / bullets.length > 0.7) {
    findings.push({
      id: "evidence",
      severity: "medium",
      category: "evidence",
      title: "Most bullets lack evidence",
      detail:
        "Most of your bullets describe activity without a number. Add a scale, a percentage, a time saved or a volume handled — but only where it is truthful to do so.",
    });
  }

  const passiveCount = bullets.filter((bullet) => isPassive(bullet)).length;
  if (bullets.length >= 3 && passiveCount / bullets.length > 0.6) {
    findings.push({
      id: "passive",
      severity: "medium",
      category: "clarity",
      title: "Too many passive statements",
      detail: "Several bullets read as job descriptions. Rewrite them so the action and the result are visible.",
    });
  }

  const toNumber = (value?: string): number | null => {
    if (!value) return null;
    const year = Number(/(\d{4})/.exec(value)?.[1]);
    return Number.isFinite(year) ? year : null;
  };

  for (const item of cv.experience) {
    const start = toNumber(item.start);
    const end = item.end && !/present|current|now/i.test(item.end) ? toNumber(item.end) : null;
    if (start !== null && end !== null && end < start) {
      findings.push({
        id: `dates-${item.id}`,
        severity: "medium",
        category: "consistency",
        title: "Dates run backwards",
        detail: `${item.role} at ${item.company} ends before it starts. Check the start and end dates.`,
        target: { section: "Work experience", text: item.role },
      });
    }
  }

  const spans = cv.experience
    .map((item) => ({
      item,
      start: toNumber(item.start),
      end: item.end && /present|current|now/i.test(item.end) ? 9999 : toNumber(item.end),
    }))
    .filter((span) => span.start !== null && span.end !== null) as {
    item: CvExperienceItem;
    start: number;
    end: number;
  }[];

  for (let i = 0; i < spans.length; i += 1) {
    for (let j = i + 1; j < spans.length; j += 1) {
      const a = spans[i];
      const b = spans[j];
      if (a.start <= b.end && b.start <= a.end) {
        findings.push({
          id: "overlap",
          severity: "low",
          category: "consistency",
          title: "Overlapping roles",
          detail: `${a.item.role} at ${a.item.company} overlaps with ${b.item.role} at ${b.item.company}. Overlaps are normal — just make sure they read as intentional.`,
        });
      }
    }
  }

  const seen = new Map<string, number>();
  for (const bullet of bullets) {
    const key = bullet.toLowerCase().replace(/\s+/g, " ").trim();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const duplicates = [...seen.entries()].filter(([, count]) => count > 1).map(([text]) => text);
  if (duplicates.length) {
    findings.push({
      id: "duplicates",
      severity: "medium",
      category: "clarity",
      title: "Repeated bullet points",
      detail: `These lines appear more than once: ${duplicates
        .slice(0, 3)
        .map((item) => `“${item}”`)
        .join(", ")}.`,
    });
  }

  const summaryWords = cv.summary.split(/\s+/).filter(Boolean).length;
  if (summaryWords > 0 && summaryWords < 25) {
    findings.push({
      id: "short-summary",
      severity: "low",
      category: "clarity",
      title: "Summary is very short",
      detail: "A summary of 40–70 words gives the reader your role, your experience and your focus in one pass.",
    });
  }

  const checklist = [
    {
      label: "Name, email and phone are present",
      passed: Boolean(cv.contact.fullName && cv.contact.email?.trim() && cv.contact.phone?.trim()),
    },
    { label: "A professional summary is present", passed: cv.summary.trim().length > 0 },
    { label: "Every role has dates", passed: cv.experience.length > 0 && cv.experience.every((item) => item.start || item.end) },
    { label: "Every role has bullet points", passed: cv.experience.length > 0 && cv.experience.every((item) => item.bullets.length > 0) },
    {
      label: "Bullets avoid filler phrases",
      passed: !bullets.some((bullet) => VAGUE_PHRASES.some((entry) => entry.pattern.test(bullet))),
    },
    { label: "Most bullets carry evidence", passed: bullets.length > 0 && noEvidence.length / bullets.length <= 0.5 },
    { label: "A skills section is present", passed: cv.skills.length > 0 },
    { label: "Dates are internally consistent", passed: !findings.some((finding) => finding.category === "consistency") },
  ];

  const passed = checklist.filter((item) => item.passed).length;

  return {
    findings,
    score: Math.round((passed / checklist.length) * 100),
    checklist,
  };
}
