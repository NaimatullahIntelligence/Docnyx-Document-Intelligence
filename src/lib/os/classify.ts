/**
 * Deterministic Document OS classification and action planning.
 *
 * Pure functions with no server or Node dependencies so the same logic runs in
 * the API route (analysis of an upload) and in the browser (re-analysis after
 * OCR). Nothing here calls an AI provider: classification is keyword-and-
 * filename scoring, fields are regex extraction, and suggested actions are
 * derived from the document type. AI-backed actions are explicit user choices.
 */

export type DocType =
  | "invoice"
  | "receipt"
  | "cv"
  | "contract"
  | "id"
  | "bank"
  | "report"
  | "spreadsheet"
  | "letter"
  | "notes"
  | "unknown";

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  invoice: "Invoice",
  receipt: "Receipt",
  cv: "CV / resume",
  contract: "Contract or agreement",
  id: "Identity document",
  bank: "Bank statement",
  report: "Report",
  spreadsheet: "Spreadsheet",
  letter: "Letter",
  notes: "Notes or minutes",
  unknown: "Unclassified document",
};

export type OsField = {
  label: string;
  value: string;
  confidence: "high" | "medium" | "low";
};

export type OsSuggestionKind = "ocr" | "convert" | "tables" | "summarize" | "fields" | "cv" | "link" | "chat";

export type OsSuggestion = {
  id: string;
  kind: OsSuggestionKind;
  label: string;
  description: string;
  /** Client-executed actions call `/api/${endpoint}` with `op`. */
  endpoint?: "convert" | "intelligence" | "ocr" | "cv";
  op?: string;
  options?: Record<string, unknown>;
  /** Navigational suggestions open an existing page. */
  href?: string;
};

export type OsStats = {
  characters: number;
  words: number;
  pages: number;
  language: "ar" | "en" | "mixed" | "unknown";
  hasArabic: boolean;
};

export type OsAnalysis = {
  type: DocType;
  typeLabel: string;
  confidence: number;
  signals: string[];
  fields: OsField[];
  suggestions: OsSuggestion[];
  stats: OsStats;
};

export type OsAnalysisInput = {
  name: string;
  mime: string;
  text: string;
  pages?: number;
  needsOcr?: boolean;
};

const KEYWORDS: Record<Exclude<DocType, "unknown" | "spreadsheet">, { weight: number; terms: RegExp[] }[]> = {
  invoice: [
    { weight: 2, terms: [/\binvoice\b/i, /\bfacture\b/i, /\bfatura\b/i, /فاتورة/] },
    { weight: 1, terms: [/\bbill to\b/i, /\bsubtotal\b/i, /\bvat\b/i, /\btax\b/i, /\bpayment terms\b/i, /\btotal due\b/i, /\bdue date\b/i] },
  ],
  receipt: [
    { weight: 2, terms: [/\breceipt\b/i, /\bpaid\b/i, /\bcash\b/i, /\bchange\b/i, /\btotal\b.*\b(cash|card)\b/i, /إيصال/] },
    { weight: 1, terms: [/\btransaction\b/i, /\bcard\b/i, /\bthank you for your purchase\b/i, /\bcashier\b/i] },
  ],
  cv: [
    { weight: 2, terms: [/\bcurriculum vitae\b/i, /\br[eé]sum[eé]\b/i, /\bCV\b/, /سيرة ذاتية/] },
    { weight: 1, terms: [/\bwork experience\b/i, /\bprofessional experience\b/i, /\beducation\b/i, /\bskills\b/i, /\bemployment history\b/i, /\bprofessional summary\b/i] },
  ],
  contract: [
    { weight: 2, terms: [/\bagreement\b/i, /\bcontract\b/i, /\bhereby\b/i, /\bgoverning law\b/i, /\bparties\b/i, /\bthe party\b/i, /عقد|اتفاقية/] },
    { weight: 1, terms: [/\bterms and conditions\b/i, /\bobligations\b/i, /\btermination\b/i, /\bsignature\b/i, /\bin witness whereof\b/i, /\bconfidential\b/i] },
  ],
  id: [
    { weight: 2, terms: [/\bpassport\b/i, /\bnational id\b/i, /\bidentity card\b/i, /\bdate of birth\b/i, /\bholder'?s? signature\b/i, /جواز سفر|هوية/] },
    { weight: 1, terms: [/\bexpiry\b/i, /\bexpiration date\b/i, /\bplace of birth\b/i, /\bnationality\b/i, /\bmrz\b/i] },
  ],
  bank: [
    { weight: 2, terms: [/\bbank statement\b/i, /\baccount statement\b/i, /\bstatement period\b/i, /\baccount number\b/i, /\bopening balance\b/i, /\bclosing balance\b/i, /كشف حساب/] },
    { weight: 1, terms: [/\biban\b/i, /\bbranch\b/i, /\bdebit\b/i, /\bcredit\b/i, /\bbalance\b/i, /\bsort code\b/i] },
  ],
  report: [
    { weight: 2, terms: [/\breport\b/i, /\bexecutive summary\b/i, /\bmethodology\b/i, /\bfindings\b/i, /\brecommendations\b/i, /تقرير/] },
    { weight: 1, terms: [/\bintroduction\b/i, /\bconclusion\b/i, /\bappendix\b/i, /\banalysis\b/i, /\bobjectives\b/i] },
  ],
  letter: [
    { weight: 2, terms: [/\bdear\s+(sir|madam|hiring|mr|mrs|ms|miss)\b/i, /\bto whom it may concern\b/i, /\byours sincerely\b/i, /\bkind regards\b/i] },
    { weight: 1, terms: [/\bsincerely\b/i, /\bregards\b/i, /\bi am writing to\b/i, /\bplease find\b/i] },
  ],
  notes: [
    { weight: 2, terms: [/\bmeeting notes\b/i, /\bminutes of\b/i, /\bmeeting minutes\b/i, /\bagenda\b/i, /\baction items\b/i] },
    { weight: 1, terms: [/\battendees\b/i, /\bnext steps\b/i, /\bdiscussed\b/i, /\baction owner\b/i, /\bdecision(s)?\b/i] },
  ],
};

const NAME_HINTS: Record<DocType, RegExp> = {
  invoice: /invoice|facture|bill|voucher|receipt-invoice|فاتورة/i,
  receipt: /receipt|till|pos|إيصال/i,
  cv: /\bcv\b|resume|résumé|curriculum|bio-?data|سيرة/i,
  contract: /contract|agreement|terms|nda|lease|عقد|اتفاقية/i,
  id: /passport|national.?id|id.?card|iqama|visa|هوية|جواز/i,
  bank: /statement|bank|iban|كشف/i,
  report: /report|review|audit|analysis|study|تقرير/i,
  spreadsheet: /\.(xlsx|xls|csv)$/i,
  letter: /letter|cover.?letter|application|خطاب/i,
  notes: /notes|minutes|agenda|summary-notes/i,
  unknown: /$^/,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function detectLanguage(text: string): Pick<OsStats, "language" | "hasArabic"> {
  const arabic = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  const hasArabic = arabic > 0;
  if (arabic === 0 && latin === 0) return { language: "unknown", hasArabic };
  if (arabic > 0 && latin > 0) {
    const ratio = arabic / (arabic + latin);
    if (ratio > 0.7) return { language: "ar", hasArabic };
    if (ratio < 0.05) return { language: "en", hasArabic };
    return { language: "mixed", hasArabic };
  }
  return { language: arabic > 0 ? "ar" : "en", hasArabic };
}

export function classifyDocument(input: Pick<OsAnalysisInput, "name" | "mime" | "text">): {
  type: DocType;
  confidence: number;
  signals: string[];
} {
  const name = input.name ?? "";
  if (/\.(xlsx|xls|csv)$/i.test(name) || /spreadsheet|excel|csv/.test(input.mime)) {
    return { type: "spreadsheet", confidence: 95, signals: ["File format is a spreadsheet"] };
  }

  const text = (input.text ?? "").slice(0, 12000);
  const scores = new Map<DocType, { score: number; signals: string[] }>();
  for (const [type, groups] of Object.entries(KEYWORDS) as [Exclude<DocType, "unknown" | "spreadsheet">, typeof KEYWORDS.invoice][]) {
    let score = 0;
    const signals: string[] = [];
    for (const group of groups) {
      for (const term of group.terms) {
        const match = text.match(term);
        if (match) {
          score += group.weight;
          const label = match[0].trim().slice(0, 40);
          if (label && !signals.includes(label)) signals.push(label);
        }
      }
    }
    if (NAME_HINTS[type].test(name)) {
      score += 2;
      signals.unshift("Filename matches this document type");
    }
    if (score > 0) scores.set(type, { score, signals });
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1].score - a[1].score);
  if (ranked.length === 0) {
    return { type: "unknown", confidence: 20, signals: [] };
  }
  const [bestType, best] = ranked[0];
  const second = ranked[1]?.[1].score ?? 0;
  const margin = best.score - second;
  const confidence = clamp(Math.round(35 + best.score * 8 + margin * 6), 35, 96);
  return { type: bestType, confidence, signals: best.signals.slice(0, 5) };
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE = /(?:\+?\d[\d\s().-]{7,17}\d)/g;
const AMOUNT = /(?:[$€£¥]|USD|EUR|GBP|AED|SAR|QAR|KWD|OMR|BHD|PKR|INR|EGP)\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|AED|SAR|QAR|KWD|OMR|BHD|PKR|INR|EGP)/gi;
const DATE = /\b(?:\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/gi;
const IBAN = /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g;
const INVOICE_NO = /\b(?:invoice|inv|receipt|ref(?:erence)?|po|order)\s*(?:no\.?|number|#)?\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,})\b/gi;
const VAT_NO = /\b(?:vat|tax|trn|tin)\s*(?:no\.?|number|#|id)?\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{4,})\b/gi;

function unique(values: string[], limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const value = raw.replace(/\s+/g, " ").trim();
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    out.push(value);
    if (out.length >= limit) break;
  }
  return out;
}

export function extractFields(text: string): OsField[] {
  const source = (text ?? "").slice(0, 40000);
  const fields: OsField[] = [];

  const emails = unique(source.match(EMAIL) ?? [], 3);
  if (emails.length) fields.push({ label: "Email", value: emails.join(", "), confidence: "high" });

  const phones = unique((source.match(PHONE) ?? []).filter((value) => value.replace(/\D/g, "").length >= 8), 3);
  if (phones.length) fields.push({ label: "Phone", value: phones.join(", "), confidence: "medium" });

  const ibans = unique(source.match(IBAN) ?? [], 2);
  if (ibans.length) fields.push({ label: "IBAN", value: ibans.join(", "), confidence: "high" });

  const dates = unique(source.match(DATE) ?? [], 3);
  if (dates.length) fields.push({ label: "Dates found", value: dates.join(", "), confidence: "medium" });

  const amounts = unique(source.match(AMOUNT) ?? [], 4);
  if (amounts.length) fields.push({ label: "Amounts", value: amounts.join(", "), confidence: "medium" });

  const invoiceNumbers = unique([...source.matchAll(INVOICE_NO)].map((match) => match[1]), 2);
  if (invoiceNumbers.length) fields.push({ label: "Reference number", value: invoiceNumbers.join(", "), confidence: "high" });

  const vatNumbers = unique([...source.matchAll(VAT_NO)].map((match) => match[1]), 2);
  if (vatNumbers.length) fields.push({ label: "Tax / VAT number", value: vatNumbers.join(", "), confidence: "medium" });

  return fields;
}

const TYPE_SUGGESTION_DEFAULTS: Record<DocType, { summarize: boolean; tables: boolean; fields: boolean }> = {
  invoice: { summarize: true, tables: true, fields: true },
  receipt: { summarize: false, tables: true, fields: true },
  cv: { summarize: false, tables: false, fields: false },
  contract: { summarize: true, tables: false, fields: true },
  id: { summarize: false, tables: false, fields: true },
  bank: { summarize: true, tables: true, fields: true },
  report: { summarize: true, tables: true, fields: true },
  spreadsheet: { summarize: false, tables: false, fields: false },
  letter: { summarize: true, tables: false, fields: false },
  notes: { summarize: true, tables: false, fields: false },
  unknown: { summarize: true, tables: false, fields: false },
};

export function buildSuggestions(
  input: OsAnalysisInput & { type: DocType; hasArabic: boolean },
): OsSuggestion[] {
  const suggestions: OsSuggestion[] = [];
  const { type, name, mime, pages, needsOcr, hasArabic } = input;
  const isPdf = mime === "application/pdf" || /\.pdf$/i.test(name);
  const isDocx = mime.includes("wordprocessingml") || /\.docx$/i.test(name);
  const isImage = /^image\//.test(mime) || /\.(jpe?g|png)$/i.test(name);
  const hasText = (input.text ?? "").trim().length > 40;

  if (needsOcr || (!hasText && (isPdf || isImage))) {
    suggestions.push({
      id: "ocr",
      kind: "ocr",
      label: "Run OCR",
      description: isImage
        ? "Extract the text from this image with on-device OCR, then classify and plan actions from it."
        : "This PDF has no text layer. Run OCR to make it searchable, then continue with the other actions.",
      endpoint: "ocr",
      op: isImage ? "ocrImage" : "ocrPdf",
      options: { lang: "auto", aiMode: "off", quality: "standard" },
    });
  }

  if (hasText) {
    suggestions.push({
      id: "ask-chat",
      kind: "chat",
      label: "Ask in chat",
      description: "Open AI chat with this working file already loaded — no re-upload.",
      href: "/chat?from=os",
    });
  }

  if (isPdf) {
    suggestions.push({
      id: "to-word",
      kind: "convert",
      label: "Convert to Word",
      description: "Editable DOCX that keeps headings, paragraphs and tables.",
      endpoint: "convert",
      op: "pdfToDocx",
    });
  } else if (isDocx) {
    suggestions.push({
      id: "to-pdf",
      kind: "convert",
      label: "Convert to PDF",
      description: "A fixed-layout PDF for sending and signing.",
      endpoint: "convert",
      op: "docxToPdf",
    });
  } else if (isImage) {
    suggestions.push({
      id: "to-pdf",
      kind: "convert",
      label: "Make a PDF",
      description: "Wrap the image in a standard PDF page.",
      endpoint: "convert",
      op: "imagesToPdf",
    });
  }

  const defaults = TYPE_SUGGESTION_DEFAULTS[type];

  if (defaults.summarize && hasText) {
    suggestions.push({
      id: "summarize",
      kind: "summarize",
      label: "Summarize",
      description: "Overview, key points, figures and next steps — extractive when no AI provider is connected.",
      endpoint: "intelligence",
      op: "summarize",
    });
  }

  if (defaults.tables && isPdf) {
    suggestions.push({
      id: "tables",
      kind: "tables",
      label: "Extract tables",
      description: "Pull line items or structured rows into a table you can download.",
      endpoint: "intelligence",
      op: "extractTables",
    });
  }

  if (defaults.fields && hasText) {
    suggestions.push({
      id: "fields",
      kind: "fields",
      label: "Extract structured fields",
      description: "Named fields such as dates, amounts and reference numbers as JSON.",
      endpoint: "intelligence",
      op: "extractFields",
    });
  }

  if (type === "cv") {
    suggestions.push({
      id: "cv-import",
      kind: "cv",
      label: "Turn into an editable CV",
      description: "Parse this CV into the builder model. Nothing is invented; you review every field.",
      endpoint: "cv",
      op: "parse",
    });
    suggestions.push({
      id: "cv-builder",
      kind: "link",
      label: "Open the CV builder",
      description: "Start or edit a CV in the builder.",
      href: "/cv/builder",
    });
  }

  if (type === "spreadsheet") {
    suggestions.push({
      id: "sheet-tool",
      kind: "link",
      label: "Analyse the spreadsheet",
      description: "Column profiles, completeness, anomalies and time series.",
      href: "/tools/analyze-spreadsheet",
    });
  }

  if (type === "invoice" || type === "receipt") {
    suggestions.push({
      id: "invoice-tool",
      kind: "link",
      label: "Open the invoice field extractor",
      description: "Jump to the dedicated extraction tool for this document type.",
      href: "/tools/extract-fields",
    });
  }

  if (type === "contract") {
    suggestions.push({
      id: "compare-tool",
      kind: "link",
      label: "Compare two versions",
      description: "See clause-level changes between this contract and another file.",
      href: "/tools/compare-documents",
    });
  }

  if (hasArabic) {
    suggestions.push({
      id: "translate",
      kind: "link",
      label: "Translate",
      description: "Translate the document into another language (needs an AI provider).",
      href: "/tools/translate",
    });
  }

  if (isPdf && pages && pages > 1) {
    suggestions.push({
      id: "split",
      kind: "link",
      label: "Split or extract pages",
      description: "Keep only the pages you need or split into separate files.",
      href: "/tools/split-pdf",
    });
  }

  return suggestions;
}

export function analyzeOsDocument(input: OsAnalysisInput): OsAnalysis {
  const text = input.text ?? "";
  const classified = classifyDocument(input);
  const fields = extractFields(text);
  const stats: OsStats = {
    characters: text.length,
    words: text.trim() ? text.trim().split(/\s+/).length : 0,
    pages: input.pages ?? 0,
    ...detectLanguage(text),
  };
  const suggestions = buildSuggestions({ ...input, type: classified.type, hasArabic: stats.hasArabic });
  return {
    type: classified.type,
    typeLabel: DOC_TYPE_LABELS[classified.type],
    confidence: classified.confidence,
    signals: classified.signals,
    fields,
    suggestions,
    stats,
  };
}
