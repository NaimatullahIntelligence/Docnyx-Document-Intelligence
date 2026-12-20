import { extractEntities } from "./intelligence";
import type { PageText } from "./compare";

export type LabelledField = {
  field: string;
  value: string;
  page: number | null;
  confidence: number;
  context: string;
};

const FIELD_PATTERNS: Record<string, RegExp> = {
  invoice_number: /\b(?:invoice|inv|bill|receipt)\s*(?:no\.?|number|#|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-/]{2,})/gi,
  po_number: /\b(?:po|purchase\s*order)\s*(?:no\.?|number|#|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-/]{2,})/gi,
  contract_number: /\b(?:contract|agreement)\s*(?:no\.?|number|#|id|ref(?:erence)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-/]{2,})/gi,
  invoice_date: /\b(?:invoice\s*date|date\s*of\s*issue|issue\s*date|issued\s*on)\s*[:#]?\s*([^\n]{2,30})/gi,
  due_date: /\b(?:due\s*date|payable\s*by|payment\s*due\s*date|must\s*be\s*paid\s*by)\s*[:#]?\s*([^\n]{2,30})/gi,
  total: /\b(?:grand\s*total|total\s*due|total\s*amount|amount\s*due|total)\s*[:#]?\s*([^\n]{1,40})/gi,
  subtotal: /\bsub\s*total\s*[:#]?\s*([^\n]{1,40})/gi,
  tax: /\b(?:vat|gst|tax)\s*(?:amount|value|rate)?\s*[:#]?\s*([^\n]{1,30})/gi,
  currency: /\bcurrency\s*[:#]?\s*([A-Z]{3})\b/gi,
  payment_terms: /\b(?:payment\s*terms?|payment\s*due|terms)\s*[:#]?\s*([^\n]{2,80})/gi,
  vendor: /\b(?:vendor|supplier|sold\s*by|issued\s*by|billed\s*by|from)\s*[:#]?\s*([^\n]{2,60})/gi,
  customer: /\b(?:bill\s*to|ship\s*to|customer|client|buyer|sold\s*to|to)\s*[:#]?\s*([^\n]{2,60})/gi,
  address: /\b(?:address|ship\s*to\s*address|billing\s*address)\s*[:#]?\s*([^\n]{2,90})/gi,
  quantity: /\b(?:quantity|qty|items)\s*[:#]?\s*([^\n]{1,20})/gi,
  unit_price: /\b(?:unit\s*price|price\s*each|rate)\s*[:#]?\s*([^\n]{1,25})/gi,
};

const ENTITY_FALLBACK: Record<string, string> = {
  email: "email",
  phone: "phone",
  tax_id: "tax_id",
  date: "date",
  total: "money",
  amount: "money",
  currency: "money",
};

/** Extract named business fields by label, keeping the page they were found on. */
export function extractLabelledFields(
  pages: { number: number; text: string }[],
  requested: string[],
): LabelledField[] {
  const entities = extractEntities(pages);

  return requested.map((field) => {
    const key = field.trim().toLowerCase().replace(/\s+/g, "_");

    const pattern = FIELD_PATTERNS[key];
    if (pattern) {
      for (const page of pages) {
        const regex = new RegExp(pattern.source, pattern.flags);
        const match = regex.exec(page.text);
        if (match && match[1]) {
          const value = match[1].trim().replace(/[.,;]$/, "");
          if (value.length > 1) {
            const start = Math.max(0, match.index - 30);
            return {
              field,
              value,
              page: page.number,
              confidence: 0.85,
              context: page.text.slice(start, match.index + match[0].length + 30).replace(/\s+/g, " ").trim(),
            };
          }
        }
      }
    }

    if (key === "currency") {
      const money = entities.find((entity) => entity.type === "money");
      const code = money ? money.value.match(/([A-Z]{3})/)?.[1] : undefined;
      if (code) {
        return { field, value: code, page: money!.page, confidence: 0.7, context: money!.context };
      }
    }

    if (key === "vendor" || key === "customer") {
      const company = findCompanyName(pages);
      if (company) {
        return { field, value: company.value, page: company.page, confidence: 0.4, context: company.value };
      }
    }

    const fallbackType = ENTITY_FALLBACK[key];
    if (fallbackType) {
      const hit = entities.find((entity) => entity.type === fallbackType);
      if (hit) {
        return {
          field,
          value: hit.value,
          page: hit.page,
          confidence: 0.6,
          context: hit.context,
        };
      }
    }

    return { field, value: "", page: null, confidence: 0, context: "" };
  });
}

const COMPANY_SUFFIX = /\b(LTD|LIMITED|INC|INCORPORATED|LLC|PLC|CORP|CORPORATION|GMBH|CO\.|COMPANY|TRADING|CO\b)/i;

function findCompanyName(pages: PageText[]): { value: string; page: number } | null {
  for (const page of pages.slice(0, 2)) {
    const lines = page.text.split(/\n/).map((line) => line.trim()).filter(Boolean).slice(0, 8);
    for (const line of lines) {
      if (line.length < 4 || line.length > 80) continue;
      if (COMPANY_SUFFIX.test(line)) return { value: line, page: page.number };
    }
  }
  return null;
}
