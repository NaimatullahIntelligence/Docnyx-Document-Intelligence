import type { CvDocument } from "./model";

export type JobDescription = {
  title?: string;
  company?: string;
  text: string;
};

export type JobRequirement = {
  text: string;
  keywords: string[];
  matched: boolean;
  evidence: string[];
};

export type JobMatch = {
  requirements: JobRequirement[];
  matchedKeywords: string[];
  missingKeywords: string[];
  evidence: { keyword: string; evidence: string }[];
  score: number;
  summary: string;
};

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "you", "your", "our", "are", "will", "have", "has", "not",
  "but", "all", "can", "able", "who", "what", "when", "how", "why", "may", "must", "should", "would", "could", "into",
  "work", "working", "role", "job", "team", "teams", "company", "including", "such", "other", "others", "new", "using",
  "use", "used", "across", "within", "while", "them", "they", "their", "there", "then", "than", "also", "more", "most",
  "good", "great", "strong", "solid", "ability", "abilities", "excellent", "plus", "etc", "via", "per",
  "about", "above", "after", "again", "against", "below", "between", "both", "during", "each", "few", "further",
  "here", "more", "off", "once", "only", "other", "over", "own", "same", "some", "such", "than", "under", "until",
  "very", "were", "which", "while", "will", "with", "requirements", "requirement", "responsibilities", "responsible",
  "experience", "experienced", "knowledge", "understanding", "familiar", "someone", "someone", "candidate", "candidates",
  "ideal", "ideally", "preferably", "excellent", "solid", "proven", "demonstrated", "ability", "plus", "minimum",
  "years", "year", "months", "month", "please", "apply", "application", "benefits", "salary", "location", "remote",
  "hybrid", "office", "full-time", "part-time", "contract", "permanent", "position", "opportunity", "offer",
  "skills", "skill", "exposure", "familiarity", "interest", "passion", "level", "plus", "bonus", "nice", "fast-paced",
]);

/** Frequent technical and professional terms worth matching on. */
const COMMON_SKILLS = [
  "python", "javascript", "typescript", "java", "kotlin", "swift", "go", "golang", "rust", "c++", "c#", ".net",
  "php", "ruby", "rails", "scala", "elixir", "matlab", "sql", "nosql", "bash", "shell",
  "react", "next.js", "nextjs", "vue", "nuxt", "angular", "svelte", "node.js", "nodejs", "express", "django",
  "flask", "fastapi", "spring", "rails", "tailwind", "css", "html", "sass", "webpack", "vite",
  "postgres", "postgresql", "mysql", "mongodb", "redis", "sqlite", "elasticsearch", "cassandra", "dynamodb",
  "aws", "azure", "gcp", "google cloud", "heroku", "vercel", "netlify", "cloudflare", "digitalocean", "s3", "ec2",
  "lambda", "ec2", "docker", "kubernetes", "k8s", "helm", "terraform", "ansible", "ci/cd", "github actions",
  "jenkins", "circleci", "gitlab", "linux", "nginx", "grafana", "prometheus", "datadog",
  "tensorflow", "pytorch", "keras", "scikit-learn", "sklearn", "pandas", "numpy", "scipy", "spark", "hadoop",
  "rstudio", "shiny", "julia", "crystal", "groovy", "haskell", "ocaml", "zig",
  "hive", "kafka", "airflow", "dbt", "snowflake", "bigquery", "redshift", "etl", "ml", "machine learning",
  "deep learning", "nlp", "computer vision", "llm", "generative ai", "mlops", "data science", "analytics",
  "figma", "sketch", "adobe", "photoshop", "illustrator", "canva", "design systems", "ux", "wireframing",
  "prototyping", "usability testing", "accessibility", "wcag",
  "agile", "scrum", "kanban", "jira", "confluence", "project management", "roadmapping", "stakeholder management",
  "salesforce", "hubspot", "sap", "netsuite", "tableau", "power bi", "looker", "ga4", "google analytics",
  "seo", "sem", "crm", "copywriting", "content strategy", "email marketing", "paid social", "ppc",
  "recruiting", "talent acquisition", "onboarding", "hris", "workday",
  "audit", "compliance", "gdpr", "iso 27001", "soc 2", "risk management", "legal review",
  "financial modelling", "forecasting", "budgeting", "revenue", "accounting", "tax",
  "leadership", "mentoring", "coaching", "hiring", "onboarding", "strategy", "negotiation",
  "communication", "collaboration", "problem solving", "time management", "attention to detail",
];

export function extractKeywords(text: string): string[] {
  const lowered = text.toLowerCase();
  const found = new Set<string>();

  for (const skill of COMMON_SKILLS) {
    if (lowered.includes(skill)) found.add(skill);
  }

  const tokens = lowered.match(/[a-z][a-z0-9+#.-]{2,}/g) ?? [];
  const frequency = new Map<string, number>();
  for (const token of tokens) {
    const clean = token.replace(/[.,]+$/, "");
    if (STOPWORDS.has(clean)) continue;
    if (clean.length < 4) continue;
    frequency.set(clean, (frequency.get(clean) ?? 0) + 1);
  }

  // A word mentioned once is usually noise from the surrounding prose. Terms
  // repeated at least twice are treated as meaningful requirements.
  const sorted = [...frequency.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
  for (const [token, count] of sorted) {
    if (count < 2) continue;
    if (!found.has(token)) found.add(token);
  }

  return [...found];
}

function requirementLines(job: JobDescription): string[] {
  return job.text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•\-*·●▪◦\d.)]+/, "").trim())
    .filter((line) => line.length > 25 && line.length < 400);
}

/** Splits a pasted job description into individual requirement statements. */
export function parseRequirements(job: JobDescription): string[] {
  const lines = requirementLines(job);
  if (lines.length > 0) return lines;

  const sentences = job.text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 25 && sentence.length < 400);
  return sentences;
}

function cvHaystack(cv: CvDocument): string {
  const parts: string[] = [cv.summary];
  parts.push(...cv.skills.flatMap((group) => [group.label, ...group.items]));
  for (const item of cv.experience) {
    parts.push(item.role, item.company, ...item.bullets);
  }
  for (const item of cv.education) {
    parts.push(item.degree, item.institution, item.detail ?? "");
  }
  for (const item of cv.projects) {
    parts.push(item.name, item.detail ?? "", ...item.bullets);
  }
  return parts.join(" \n ").toLowerCase();
}

/**
 * Substring matching produces false positives ("r" inside "for", "ui" inside
 * "build"), so short keywords are matched on word boundaries instead.
 */
function mentions(haystack: string, keyword: string): boolean {
  if (keyword.length <= 2 || /[.+#]/.test(keyword)) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(keyword)}([^a-z0-9]|$)`, "i");
    return pattern.test(haystack);
  }
  return haystack.includes(keyword);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchJob(cv: CvDocument, job: JobDescription): JobMatch {
  const haystack = cvHaystack(cv);
  const requirements = parseRequirements(job);
  const jobKeywords = extractKeywords(job.text);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  const evidence: { keyword: string; evidence: string }[] = [];

  for (const keyword of jobKeywords) {
    if (mentions(haystack, keyword)) {
      matchedKeywords.push(keyword);
      const index = haystack.indexOf(keyword);
      evidence.push({ keyword, evidence: haystack.slice(Math.max(0, index - 60), index + keyword.length + 60).trim() });
    } else {
      missingKeywords.push(keyword);
    }
  }

  const requirementResults: JobRequirement[] = requirements.map((text) => {
    const keywords = extractKeywords(text).slice(0, 6);
    const hits = keywords.filter((keyword) => mentions(haystack, keyword));
    const matched = hits.length > 0;
    if (matched) matchedKeywords.push(...hits);
    return {
      text,
      keywords,
      matched,
      evidence: hits
        .slice(0, 3)
        .map((keyword) => {
          const index = haystack.indexOf(keyword);
          return haystack.slice(Math.max(0, index - 50), index + keyword.length + 50).trim();
        }),
    };
  });

  const uniqueMatched = [...new Set(matchedKeywords)];
  const uniqueMissing = [...new Set(missingKeywords)].filter((keyword) => !uniqueMatched.includes(keyword));

  const requirementScore = requirements.length
    ? requirementResults.filter((requirement) => requirement.matched).length / requirements.length
    : 0;
  const keywordScore = jobKeywords.length ? uniqueMatched.length / jobKeywords.length : 0;
  const score = Math.round((requirementScore * 0.6 + keywordScore * 0.4) * 100);

  const summary = uniqueMissing.length
    ? `Your CV already covers ${uniqueMatched.length} of the ${jobKeywords.length} terms in this description. The gaps are mostly around ${uniqueMissing
        .slice(0, 5)
        .join(", ")}. Only mention these if they are genuinely true of your experience.`
    : `Your CV already covers ${uniqueMatched.length} of the ${jobKeywords.length} terms in this description.`;

  return {
    requirements: requirementResults,
    matchedKeywords: uniqueMatched,
    missingKeywords: uniqueMissing,
    evidence,
    score,
    summary,
  };
}
