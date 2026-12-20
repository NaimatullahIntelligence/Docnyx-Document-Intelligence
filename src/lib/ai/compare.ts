export type TextDiff = {
  added: { text: string; page: number }[];
  removed: { text: string; page: number }[];
  modified: { before: string; after: string; pageBefore: number; pageAfter: number }[];
  summary: string;
};

export type NumberDifference = {
  label: string;
  before: string;
  after: string;
  pageBefore: number;
  pageAfter: number;
};

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?؟])\s+|\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

function normalize(sentence: string): string {
  return sentence.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
}

/** LCS-based sentence diff between two documents. */
export type PageText = { number: number; text: string };

export function diffDocuments(before: PageText[], after: PageText[]): TextDiff {
  const a = before.flatMap((p) => splitSentences(p.text).map((text) => ({ text, page: p.number })));
  const b = after.flatMap((p) => splitSentences(p.text).map((text) => ({ text, page: p.number })));

  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = normalize(a[i].text) === normalize(b[j].text)
        ? lcs[i + 1][j + 1] + 1
        : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const added: TextDiff["added"] = [];
  const removed: TextDiff["removed"] = [];
  const modified: TextDiff["modified"] = [];

  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (normalize(a[i].text) === normalize(b[j].text)) {
      i++;
      j++;
      continue;
    }
    // Look ahead for a near match (modified line) within a small window.
    let matched = false;
    for (let window = 1; window <= 4 && !matched; window++) {
      if (i + window < n && j + window < m && normalize(a[i + window].text) === normalize(b[j + window].text)) {
        const beforeText = a.slice(i, i + window).map((x) => x.text).join(" ");
        const afterText = b.slice(j, j + window).map((x) => x.text).join(" ");
        modified.push({ before: beforeText, after: afterText, pageBefore: a[i].page, pageAfter: b[j].page });
        i += window;
        j += window;
        matched = true;
      }
    }
    if (matched) continue;

    const similarity = similarityScore(a[i].text, b[j].text);
    if (similarity > 0.55) {
      modified.push({ before: a[i].text, after: b[j].text, pageBefore: a[i].page, pageAfter: b[j].page });
    } else {
      removed.push(a[i]);
      added.push(b[j]);
    }
    i++;
    j++;
  }

  while (i < n) removed.push(a[i++]);
  while (j < m) added.push(b[j++]);

  const summary = `${modified.length} modified, ${added.length} added and ${removed.length} removed passage(s) detected.`;

  return { added, removed, modified, summary };
}

export function similarityScore(a: string, b: string): number {
  const tokensA = new Set(normalize(a).split(" ").filter(Boolean));
  const tokensB = new Set(normalize(b).split(" ").filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const token of tokensA) if (tokensB.has(token)) intersection++;
  return (2 * intersection) / (tokensA.size + tokensB.size);
}

const VALUE_PATTERNS = [
  { label: "Amount", regex: /(?:[A-Z]{3}\s?|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?/g },
  { label: "Percentage", regex: /\b\d{1,3}(?:\.\d+)?\s?%/g },
  { label: "Date", regex: /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g },
  { label: "Reference", regex: /\b(?:invoice|contract|order|ref(?:erence)?)\s*(?:no\.?|number|#|id)?\s*[:#]?\s*[A-Z0-9][A-Z0-9-/]{2,}\b/gi },
];

const CLAUSE_KEYWORDS = [
  "payment",
  "term",
  "termination",
  "liability",
  "confidential",
  "warrant",
  "renew",
  "indemnif",
  "governing law",
  "notice",
  "fee",
  "deliver",
  "scope",
  "refund",
  "penalty",
];

export function compareKeyValues(before: PageText[], after: PageText[]): { numbers: NumberDifference[]; clauses: { label: string; before: string; after: string; changed: boolean }[] } {
  const numbers: NumberDifference[] = [];

  for (const pattern of VALUE_PATTERNS) {
    const beforeValues = collectValues(before, pattern.regex);
    const afterValues = collectValues(after, pattern.regex);
    // Values are matched by position so that a changed figure is reported as a change.
    const count = Math.max(beforeValues.length, afterValues.length);
    for (let index = 0; index < count; index++) {
      const b = beforeValues[index];
      const a = afterValues[index];
      if (!b || !a) continue;
      if (normalizeValue(b.value) !== normalizeValue(a.value)) {
        numbers.push({
          label: pattern.label,
          before: b.value,
          after: a.value,
          pageBefore: b.page,
          pageAfter: a.page,
        });
      }
    }
  }

  const clauses = CLAUSE_KEYWORDS.map((keyword) => {
    const b = findClause(before, keyword);
    const a = findClause(after, keyword);
    return {
      label: keyword,
      before: b?.text ?? "",
      after: a?.text ?? "",
      changed: (b?.text ?? "") !== (a?.text ?? ""),
    };
  });

  return { numbers, clauses };
}

function normalizeValue(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "");
}

function collectValues(pages: PageText[], regex: RegExp): { value: string; page: number }[] {
  const found: { value: string; page: number }[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    const local = new RegExp(regex.source, regex.flags);
    let match: RegExpExecArray | null;
    while ((match = local.exec(page.text)) !== null) {
      const value = match[0].trim();
      const key = normalizeValue(value);
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ value, page: page.number });
    }
  }
  return found;
}

function findClause(pages: PageText[], keyword: string): { text: string; page: number } | null {
  for (const page of pages) {
    const sentences = splitSentences(page.text);
    const hit = sentences.find((s) => s.toLowerCase().includes(keyword));
    if (hit) return { text: hit, page: page.number };
  }
  return null;
}
