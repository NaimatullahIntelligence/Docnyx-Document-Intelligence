export type EntityValue = {
  type: string;
  label: string;
  value: string;
  page: number;
  context: string;
};

const PATTERNS: { type: string; regex: RegExp; label: string }[] = [
  { type: "email", label: "Email", regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
  { type: "url", label: "URL", regex: /https?:\/\/[^\s"'<>)]+/gi },
  { type: "phone", label: "Phone", regex: /(?:\+|00)?\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g },
  { type: "date", label: "Date", regex: /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b/gi },
  { type: "money", label: "Amount", regex: /(?:[A-Z]{3}\s?|\$|€|£|د\.إ|ر\.س)\s?\d[\d,]*(?:\.\d{1,2})?\b|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|SAR|AED|EGP)\b/gi },
  { type: "percentage", label: "Percentage", regex: /\b\d{1,3}(?:\.\d+)?\s?%/g },
  { type: "tax_id", label: "Tax ID", regex: /\b(?:VAT|TIN|Tax\s*ID|TRN)\s*[:#]?\s*[A-Z0-9-]{6,}\b/gi },
  { type: "invoice_number", label: "Invoice #", regex: /\b(?:invoice|inv|bill|receipt|ref(?:erence)?)\s*(?:no\.?|number|#|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9-/]{2,})\b/gi },
  { type: "contract_reference", label: "Contract #", regex: /\b(?:contract|agreement|po|purchase order)\s*(?:no\.?|number|#|id|ref(?:erence)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9-/]{2,})\b/gi },
];

export function extractEntities(pages: { number: number; text: string }[]): EntityValue[] {
  const found: EntityValue[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    for (const pattern of PATTERNS) {
      const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(page.text)) !== null) {
        const value = (match[1] ?? match[0]).trim();
        if (!value || value.length > 120) continue;
        const key = `${pattern.type}:${value.toLowerCase()}:${page.number}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const start = Math.max(0, match.index - 45);
        const end = Math.min(page.text.length, match.index + value.length + 45);
        found.push({
          type: pattern.type,
          label: pattern.label,
          value,
          page: page.number,
          context: page.text.slice(start, end).replace(/\s+/g, " ").trim(),
        });
      }
    }
  }

  return found.sort((a, b) => a.page - b.page);
}

export type CategoryScore = { category: string; score: number; hits: string[] };

const CATEGORY_RULES: { category: string; terms: string[]; weight: number }[] = [
  { category: "Invoice", terms: ["invoice", "bill to", "amount due", "subtotal", "tax", "due date", "line item"], weight: 2 },
  { category: "Receipt", terms: ["receipt", "thank you for your purchase", "change due", "cashier", "merchant"], weight: 2 },
  { category: "Purchase order", terms: ["purchase order", "po number", "ordered by", "ship to", "quantity ordered"], weight: 2 },
  { category: "Contract / Agreement", terms: ["agreement", "contract", "party a", "party b", "terms and conditions", "hereby", "signature"], weight: 2 },
  { category: "Bank statement", terms: ["account number", "opening balance", "closing balance", "transaction", "debit", "credit", "statement period"], weight: 2.5 },
  { category: "Financial report", terms: ["revenue", "net income", "balance sheet", "cash flow", "ebitda", "operating expenses"], weight: 2 },
  { category: "CV / Resume", terms: ["curriculum vitae", "resume", "experience", "education", "skills", "employment history"], weight: 2 },
  { category: "Academic paper", terms: ["abstract", "references", "introduction", "methodology", "doi", "keywords"], weight: 2 },
  { category: "Research report", terms: ["executive summary", "findings", "recommendations", "methodology", "survey", "study"], weight: 1.5 },
  { category: "Insurance document", terms: ["policy number", "premium", "coverage", "insured", "claim"], weight: 2 },
  { category: "Legal document", terms: ["plaintiff", "defendant", "court", "witness", "attorney", "lawsuit"], weight: 2 },
  { category: "Medical document", terms: ["patient", "diagnosis", "prescription", "clinical", "symptoms", "doctor"], weight: 2 },
  { category: "Government form", terms: ["tax return", "applicant", "department of", "form no", "government"], weight: 1.8 },
  { category: "Technical manual", terms: ["chapter", "installation", "configuration", "troubleshooting", "specifications"], weight: 1.8 },
  { category: "Business correspondence", terms: ["dear", "sincerely", "regards", "please find attached", "kindly"], weight: 1.4 },
];

export function classifyDocument(pages: { number: number; text: string }[]): {
  category: string;
  confidence: number;
  scores: CategoryScore[];
} {
  const text = pages.map((p) => p.text).join("\n").toLowerCase();
  const scores: CategoryScore[] = [];

  for (const rule of CATEGORY_RULES) {
    const hits: string[] = [];
    let count = 0;
    for (const term of rule.terms) {
      const matches = text.split(term).length - 1;
      if (matches > 0) {
        count += matches;
        hits.push(term);
      }
    }
    if (count > 0) {
      scores.push({ category: rule.category, score: Math.min(1, count / (rule.terms.length * 1.2)) * rule.weight, hits });
    }
  }

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const total = scores.reduce((acc, s) => acc + s.score, 0) || 1;
  const confidence = top ? Math.min(0.99, top.score / total + Math.min(top.score / 3, 0.4)) : 0;

  return {
    category: top?.category ?? "Unclassified document",
    confidence: Number(confidence.toFixed(2)),
    scores: scores.slice(0, 5),
  };
}
