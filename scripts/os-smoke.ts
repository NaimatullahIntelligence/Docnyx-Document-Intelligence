/**
 * Document OS (2C) smoke test — deterministic classification, field extraction
 * and action planning. No dev server or AI provider required.
 */
import {
  DOC_TYPE_LABELS,
  analyzeOsDocument,
  classifyDocument,
  detectLanguage,
  extractFields,
  type DocType,
} from "../src/lib/os/classify";
import { buildChunks, extractiveAnswer, retrieve } from "../src/lib/ai/retrieval";
import { analyzeSheet, analyzeWorkbook, parseSheetFile } from "../src/lib/sheets/analyze";
import { decodeFiles, sanitizeName } from "../src/lib/server/files";
import { safeFileName } from "../src/lib/cv/export";
import { normalizeOcrLanguage, resolvePageLanguage } from "../src/lib/ocr";
import { generateDocument } from "../src/lib/generate/studio";
import { classifyDocument as classifyIntel, extractEntities } from "../src/lib/ai/intelligence";
import { diffDocuments } from "../src/lib/ai/compare";
import { mailConfigured, sendMail } from "../src/lib/server/mailer";
import { runWorkflow } from "../src/lib/server/workflow";

const fail: (message: string) => never = (message) => {
  throw new Error(message);
};

const invoice = `INVOICE
Invoice No: INV-2026-0042
Bill To: Acme Trading LLC
Date: 12 March 2026
Due Date: 12 April 2026
Subtotal 4,500.00 AED
VAT 5% 225.00 AED
Total Due 4,725.00 AED
Payment terms: 30 days
TRN: 100234567800003
IBAN AE070331234567890123456
Email: accounts@acme.example`;

const cv = `Amina Haddad
Senior Data Engineer
Curriculum Vitae
PROFESSIONAL SUMMARY
Seven years building data pipelines.
WORK EXPERIENCE
Senior Data Engineer | Northwind | 2021 - 2024
EDUCATION
MSc Data Engineering, Imperial College London, 2019
SKILLS
Python, SQL, Kafka`;

const contract = `SERVICE AGREEMENT
This agreement is made between the parties. The party of the first part hereby agrees
to the terms and conditions set out below. Governing law: England and Wales.
Signature: ______________________`;

const bank = `BANK STATEMENT
Statement period: 1 January 2026 to 31 January 2026
Account number: 12345678
Opening balance 1,000.00 GBP
Closing balance 3,250.00 GBP
IBAN GB33BUKB20201555555555`;

const receipt = `RECEIPT
Thank you for your purchase
Card payment
TOTAL 24.50 USD
Cashier: Sam
Change 0.50 USD`;

const letter = `Dear Hiring Manager,
I am writing to apply for the role. Please find my CV attached.
Kind regards,
Amina`;

const notes = `MEETING NOTES
Attendees: A, B, C
Agenda: roadmap
Action items:
- Ship the workspace
Next steps: review`;

const unknown = `Lorem ipsum dolor sit amet, consectetur adipiscing elit.`;

const cases: { name: string; text: string; expected: DocType }[] = [
  { name: "invoice-march.pdf", text: invoice, expected: "invoice" },
  { name: "amina-cv.pdf", text: cv, expected: "cv" },
  { name: "service-agreement.pdf", text: contract, expected: "contract" },
  { name: "january-statement.pdf", text: bank, expected: "bank" },
  { name: "store-receipt.jpg", text: receipt, expected: "receipt" },
  { name: "cover-letter.docx", text: letter, expected: "letter" },
  { name: "meeting-notes.md", text: notes, expected: "notes" },
  { name: "random.bin", text: unknown, expected: "unknown" },
];

for (const item of cases) {
  const result = classifyDocument({ name: item.name, mime: "application/pdf", text: item.text });
  if (result.type !== item.expected) {
    fail(`classified ${item.name} as ${result.type} (${result.confidence}%), expected ${item.expected}`);
  }
  if (result.confidence < 20 || result.confidence > 96) fail(`confidence out of range for ${item.name}: ${result.confidence}`);
  if (!DOC_TYPE_LABELS[result.type]) fail(`missing label for ${result.type}`);
}

const sheet = classifyDocument({ name: "budget.xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", text: "" });
if (sheet.type !== "spreadsheet" || sheet.confidence !== 95) fail("xlsx should classify as a spreadsheet with high confidence");
const csv = classifyDocument({ name: "export.csv", mime: "text/csv", text: "a,b\n1,2" });
if (csv.type !== "spreadsheet") fail("csv should classify as a spreadsheet");

// Fields: extraction is deterministic and deduplicated.
const fields = extractFields(invoice);
const byLabel = new Map(fields.map((field) => [field.label, field]));
if (!byLabel.get("Email")?.value.includes("accounts@acme.example")) fail("email was not extracted");
if (!byLabel.get("IBAN")?.value.startsWith("AE07")) fail("IBAN was not extracted");
if (!byLabel.get("Amounts")?.value.includes("4,725.00")) fail("amounts were not extracted");
if (!byLabel.get("Tax / VAT number")?.value.includes("100234567800003")) fail("VAT/TRN was not extracted");
if (fields.some((field) => !field.label || !field.value)) fail("a field is missing a label or value");
const deduped = extractFields("Email: a@b.co Email: a@b.co");
if (deduped.find((field) => field.label === "Email")?.value !== "a@b.co") fail("emails were not deduplicated");

// Language detection.
if (detectLanguage("Hello world, this is English.").language !== "en") fail("English detection failed");
if (detectLanguage("هذه سيرة ذاتية باللغة العربية فقط").language !== "ar") fail("Arabic detection failed");
if (detectLanguage("CV سيرة ذاتية experience خبرة education تعليم skills مهارات").language !== "mixed") {
  fail("mixed-language detection failed");
}
if (detectLanguage("").language !== "unknown") fail("empty text should have unknown language");

// Suggestions by document type.
const analysis = analyzeOsDocument({ name: "invoice-march.pdf", text: invoice, mime: "application/pdf", pages: 2 });
if (analysis.type !== "invoice") fail("full analysis did not classify the invoice");
if (analysis.stats.words === 0) fail("full analysis counted no words");
const ids = new Set(analysis.suggestions.map((suggestion) => suggestion.id));
for (const id of ["to-word", "summarize", "tables", "fields"]) {
  if (!ids.has(id)) fail(`invoice suggestions are missing ${id}`);
}

const scanned = analyzeOsDocument({ name: "scan.pdf", text: "", mime: "application/pdf", pages: 1, needsOcr: true });
if (scanned.suggestions[0]?.kind !== "ocr") fail("a scanned PDF should put OCR first");
if (scanned.suggestions[0]?.op !== "ocrPdf") fail("a scanned PDF should use the ocrPdf operation");

const image = analyzeOsDocument({ name: "photo.png", text: "", mime: "image/png", pages: 1, needsOcr: true });
if (image.suggestions[0]?.op !== "ocrImage") fail("an image should use the ocrImage operation");
if (!image.suggestions.some((suggestion) => suggestion.op === "imagesToPdf")) fail("an image should suggest making a PDF");

const cvAnalysis = analyzeOsDocument({ name: "amina-cv.pdf", text: cv, mime: "application/pdf", pages: 1 });
if (!cvAnalysis.suggestions.some((suggestion) => suggestion.kind === "cv")) fail("a CV should suggest a CV import action");

// Every navigational suggestion points at a real internal path and every
// client-executed suggestion has an endpoint + op.
const analysed = [analysis, scanned, image, cvAnalysis];
for (const item of analysed) {
  for (const suggestion of item.suggestions) {
    if (suggestion.href && !suggestion.href.startsWith("/")) fail(`suggestion href is not internal: ${suggestion.href}`);
    if (!suggestion.href && (!suggestion.endpoint || !suggestion.op)) {
      fail(`suggestion ${suggestion.id} has neither a link nor an endpoint/op`);
    }
    if (suggestion.endpoint && !["convert", "intelligence", "ocr", "cv"].includes(suggestion.endpoint)) {
      fail(`suggestion ${suggestion.id} uses an unknown endpoint: ${suggestion.endpoint}`);
    }
  }
}

// --- Chat-OS bridge (Stage 4B) ---
const { serializeChatBridge, parseChatBridge } = await import(
  "../src/lib/os/chat-bridge"
);
const bridgePayload = {
  name: "invoice.pdf",
  mime: "application/pdf",
  data: Buffer.from("hello docnyx").toString("base64"),
  docType: "Invoice",
  fields: [{ label: "Total", value: "USD 9.00" }],
  source: "document-os" as const,
};
const roundTripped = parseChatBridge(serializeChatBridge(bridgePayload));
if (roundTripped?.name !== "invoice.pdf" || roundTripped?.docType !== "Invoice") {
  fail("chat bridge payload must round-trip");
}
if (parseChatBridge(null) !== null) fail("empty bridge must parse to null");
if (parseChatBridge("{not json") !== null) fail("malformed bridge must parse to null");
if (
  parseChatBridge(JSON.stringify({ ...bridgePayload, source: "elsewhere" })) !== null
) {
  fail("foreign bridge payload must be rejected");
}
const chatSuggestions = analysed.flatMap((item) =>
  item.suggestions.filter((suggestion) => suggestion.kind === "chat"),
);
if (chatSuggestions.length === 0) fail("OS must suggest Ask in chat when text exists");
if (!chatSuggestions.every((suggestion) => suggestion.href === "/chat?from=os")) {
  fail("chat suggestion must link to /chat?from=os");
}


// --- Stage 7C pipeline edge cases ---
// Empty / whitespace-only intake: unknown, no words, still actionable
const emptyDoc = analyzeOsDocument({ name: "empty.pdf", text: "   \n  ", mime: "application/pdf", pages: 1 });
if (emptyDoc.type !== "unknown") fail("empty document must classify unknown");
if (emptyDoc.stats.words !== 0) fail("empty document must count zero words");
if (extractFields("").length !== 0) fail("empty text must extract no fields");

// Unsupported extension with no text: unknown, suggestions stay internal
const unsupported = analyzeOsDocument({ name: "archive.zip", text: "", mime: "application/zip", pages: 0 });
if (unsupported.type !== "unknown") fail("unsupported file must classify unknown");
for (const suggestion of unsupported.suggestions) {
  if (suggestion.href && !suggestion.href.startsWith("/")) {
    fail("unsupported-file suggestion href must stay internal");
  }
}

// Arabic invoice text classifies and detects Arabic
const arabicInvoice = `فاتورة
رقم الفاتورة: INV-2026-0042
المبلغ الإجمالي 4,725.00 درهم
ضريبة القيمة المضافة 225.00
تاريخ الاستحقاق 12 أبريل 2026`;
const arabicAnalysis = analyzeOsDocument({ name: "فاتورة.pdf", text: arabicInvoice, mime: "application/pdf", pages: 1 });
if (arabicAnalysis.stats.language !== "ar") fail("Arabic invoice must detect Arabic");
if (arabicAnalysis.type !== "invoice") fail("Arabic invoice must classify as invoice");

// Determinism: same input, identical analysis
const repeat = analyzeOsDocument({ name: "invoice-march.pdf", text: invoice, mime: "application/pdf", pages: 2 });
if (JSON.stringify(repeat) !== JSON.stringify(analysis)) {
  fail("OS analysis must be deterministic");
}

// Multi-file intake: batch analysis keeps each document independent
const batch = cases.map((item) =>
  analyzeOsDocument({ name: item.name, text: item.text, mime: "application/pdf", pages: 1 }),
);
batch.forEach((item, index) => {
  if (item.type !== cases[index].expected) {
    fail(`batch item ${cases[index].name} misclassified as ${item.type}`);
  }
});

console.log(
  `os ok: ${cases.length} documents classified, ${fields.length} invoice fields, ${analysed.reduce((acc, item) => acc + item.suggestions.length, 0)} suggestions across 4 samples, chat-OS bridge, edge cases (empty/unsupported/Arabic/determinism/batch) ok`,
);

// --- Stage 7K: chat retrieval (no paid API) ---
const enChunks = buildChunks([{ number: 1, text: "The invoice total due is 4725 AED.\nPayment terms are 30 days." }]);
const enAnswer = extractiveAnswer(enChunks, "What is the invoice total due?");
if (!enAnswer.answer.includes("4725") || enAnswer.citations.length === 0) {
  fail("English extractive answer must quote the matching passage with citations");
}
const arChunks = buildChunks([{ number: 1, text: "فاتورة رقم 42\nالمبلغ المستحق 4725 درهم\nشروط الدفع 30 يوم" }]);
const arHits = retrieve(arChunks, "المبلغ المستحق");
if (arHits.length === 0) fail("Arabic query must retrieve the Arabic passage");
const arAnswer = extractiveAnswer(arChunks, "المبلغ المستحق كم؟");
if (!/[\u0600-\u06FF]/.test(arAnswer.answer)) fail("Arabic document answer must contain Arabic passage");
if (retrieve([], "anything").length !== 0) fail("empty document must return no hits");
const noMatch = extractiveAnswer(enChunks, "zebra quantum banana");
if (noMatch.citations.length !== 0) fail("no-match answer must have no citations");
console.log("chat 7K: EN extractive + citations, Arabic retrieve/answer, empty/no-match safe");

// --- Stage 7L: spreadsheet intelligence ---
const arSheet = analyzeSheet("فاتورة", [["المنتج", "المبلغ"], ["خدمة", "100"], ["منتج", "200"], ["خدمة", "300"]]);
if (arSheet.columns[0].name !== "المنتج") fail("Arabic header must be preserved");
if (arSheet.columns[1].type !== "number" || arSheet.columns[1].numbers?.sum !== 600) {
  fail("Arabic sheet numeric column must profile sum 600");
}
const emptySheet = analyzeSheet("empty", []);
if (emptySheet.rowCount !== 0 || emptySheet.completeness !== 1) fail("empty sheet must analyze cleanly");
let corruptThrew = false;
try { await parseSheetFile(new Uint8Array([0x50, 0x4b, 1, 2, 3]), "bad.xlsx"); } catch { corruptThrew = true; }
if (!corruptThrew) fail("corrupt xlsx must throw, not silently pass");
const bigRows = [["n", "v"], ...Array.from({ length: 5000 }, (_, i) => [String(i), String(i * 2)])];
const bigSheet = analyzeSheet("big", bigRows);
if (bigSheet.rowCount !== 5000) fail("large sheet row count wrong");
const csvWorkbook = await analyzeWorkbook("t.csv", new TextEncoder().encode("a,b\n1,2\n3,4"));
if (csvWorkbook.sheets.length !== 1) fail("csv workbook must analyze one sheet");
console.log("sheets 7L: Arabic headers/numbers, empty, corrupt throws, 5000-row sheet, csv ok");

// --- Stage 7M: batch caps + Arabic filenames ---
if (sanitizeName("فاتورة.pdf") !== "فاتورة.pdf") fail("Arabic filename must survive sanitize");
if (sanitizeName("../../etc/passwd") !== "passwd") fail("path traversal must be stripped");
const mixed = decodeFiles([
  { name: "فاتورة.pdf", data: Buffer.from("%PDF-1.4 fake").toString("base64") },
  { name: "notes.txt", data: Buffer.from("hello").toString("base64") },
  { name: "img.png", data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1]).toString("base64") },
]);
if (mixed.length !== 3 || mixed[0].mime !== "application/pdf" || mixed[2].mime !== "image/png") {
  fail("mixed batch decode/mime wrong");
}
let capThrew = false;
try {
  decodeFiles(Array.from({ length: 21 }, (_, i) => ({ name: `f${i}.txt`, data: Buffer.from("x").toString("base64") })));
} catch { capThrew = true; }
if (!capThrew) fail("21 files must exceed the batch cap");
console.log("batch 7M: Arabic filename kept, traversal stripped, mixed types, 20-file cap");

// --- Stage 7N: Unicode/Arabic sweep regression ---
if (safeFileName("أحمد السيرة") !== "أحمد-السيرة") fail("Arabic CV filename must survive safeFileName");
if (safeFileName("John Doe CV") !== "john-doe-cv") fail("English filename slug unchanged");
console.log("unicode 7N: Arabic CV filename kept, English slug unchanged");

// --- Stage 7O: OCR language surface (Phase 0 benchmark NOT run) ---
if (normalizeOcrLanguage("ara") !== "ara") fail("ara must pass through");
if (normalizeOcrLanguage("eng+ara") !== "eng+ara") fail("eng+ara must pass");
if (normalizeOcrLanguage("../../etc") !== "etc") fail("language codes must be sanitized");
if (normalizeOcrLanguage("") !== "eng") fail("empty language defaults eng");
if (resolvePageLanguage("ara", undefined, null) !== "ara") fail("user Arabic choice wins");
const autoArabic = resolvePageLanguage("auto", undefined, { script: "Arabic", scriptConfidence: 3 } as never);
if (!autoArabic.includes("ara")) fail(`auto Arabic script must pick ara, got ${autoArabic}`);
const lowConf = resolvePageLanguage("auto", undefined, { script: "Arabic", scriptConfidence: 0.5 } as never);
if (lowConf !== "eng") fail("low script confidence falls back eng");
console.log("ocr 7O: language resolve/sanitize, auto Arabic, low-confidence fallback");

// --- Stage 7Q: document generate/studio ---
const arabicDoc = await generateDocument({
  title: "تقرير المبيعات",
  sections: [{ heading: "ملخص", body: "محتوى عربي للاختبار." }],
  format: "docx",
});
if (!arabicDoc.name.includes("تقرير")) fail(`Arabic title filename lost: ${arabicDoc.name}`);
if (arabicDoc.data.length < 500) fail("Arabic docx too small");
const emptyGenDoc = await generateDocument({ title: "", sections: [], format: "pdf" });
if (emptyGenDoc.name !== "document.pdf") fail(`empty title fallback: ${emptyGenDoc.name}`);
if (emptyGenDoc.data.length < 200) fail("empty pdf too small");
const chartDoc = await generateDocument({
  title: "Sales",
  sections: [{ heading: "Q1", body: "Numbers." }],
  charts: [{ type: "bar", title: "Sales", labels: ["Jan", "Feb"], values: [10, 20] }],
  format: "pdf",
});
if (chartDoc.data.length < 1000) fail("chart pdf too small");
console.log("generate 7Q: Arabic title kept, empty fallback, chart pdf ok");

// --- Stage 7R: intelligence deterministic surface ---
const intelPages = [{ number: 1, text: "Invoice INV-9 total 4725 SAR email billing@example.com IBAN SA1234567890123456789012" }];
const cls1 = classifyIntel(intelPages);
const cls2 = classifyIntel(intelPages);
if (JSON.stringify(cls1) !== JSON.stringify(cls2)) fail("classify must be deterministic");
const entities = extractEntities(intelPages);
if (!entities.some((e) => e.value.includes("billing@example.com"))) fail("email entity missing");
if (classifyIntel([{ number: 1, text: "" }]).scores.every((s) => s.score === 0) === false) fail("empty classify scores must be zero-ish");
const diff = diffDocuments([{ number: 1, text: "total 100" }], [{ number: 1, text: "total 200" }]);
if (!JSON.stringify(diff).includes("200")) fail("diff must show change");
const arabicCls = classifyIntel([{ number: 1, text: "فاتورة ضريبية المبلغ المستحق 4725 ريال" }]);
if (!arabicCls) fail("arabic classify must return");
console.log("intelligence 7R: deterministic classify, entities, empty safe, diff, Arabic ok");

// --- Stage 7U: mailer dev fallback (no real email) ---
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_WEBHOOK_URL;
if (mailConfigured()) fail("mail must be unconfigured without transport env");
await sendMail({ to: "test@example.com", subject: "Smoke", text: "dev fallback {expiry_time}" });
console.log("mailer 7U: unconfigured fallback, no real send, no throw");

// --- Stage 7W: workflow automation ---
let emptyThrew = false;
try { await runWorkflow([], []); } catch { emptyThrew = true; }
if (!emptyThrew) fail("empty workflow must throw");
const badRun = await runWorkflow(
  [{ op: "notARealOp" } as never],
  [{ name: "فاتورة.txt", data: Buffer.from("فاتورة 4725").toString("base64") }],
);
if (badRun.status !== "failed") fail("bad op workflow must fail cleanly");
if (!badRun.error?.includes("Step 1")) fail("workflow error must name step");
console.log("workflow 7W: empty throws, bad step fails with step named, Arabic file ok");
