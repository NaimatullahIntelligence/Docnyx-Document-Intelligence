import { containsArabic, shapeArabic } from "../src/lib/pdf/arabic";
import { extractPdf } from "../src/lib/pdf/extract";
import { buildLayoutTranslatedPdf, TranslatePdfError } from "../src/lib/pdf/translate";
import { createLongBodyLetterheadPdf } from "./fixtures/letterhead";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function checkShaping(): void {
  assert(shapeArabic("لا") === "\uFEFB", "lam-alef folds into the isolated ligature");
  assert(shapeArabic("بسم") === "\uFEE2\uFEB4\uFE91", "beh-seen-meem uses initial/medial/final forms");
  assert(shapeArabic("123") === "123", "plain digits are unchanged");
  assert(shapeArabic("E-mail") === "E-mail", "Latin text is unchanged");

  const shaped = shapeArabic("السلام عليكم 2026");
  const baseLetters = Array.from(shaped).filter((char) => /[\u0621-\u064a]/.test(char));
  assert(baseLetters.length === 0, "every Arabic letter is rendered as a presentation form");
  assert(/[\uFE70-\uFEFF]/.test(shaped), "presentation forms are present");
  assert(shaped.includes("2026"), "embedded digits keep their order");
  assert(containsArabic("مرحبا") && !containsArabic("Hello"), "Arabic detection works");
  console.log("shaping: joining forms, ligature and bidi runs verified");
}

async function checkLayoutRewrite(): Promise<void> {
  const source = await createLongBodyLetterheadPdf();
  const extracted = await extractPdf(source);
  assert(extracted.hasText, "fixture has a real text layer");

  const lines = extracted.pages.flatMap((page) => page.lines.map((line) => line.text));
  const translation = "ترجمة النص";
  const map = new Map<string, string>();
  for (const line of lines) {
    if (line.trim().length > 1) map.set(line, translation);
  }

  const output = await buildLayoutTranslatedPdf(source, extracted, map);
  assert(output.pdf.length > 0, "translated PDF has bytes");
  assert(output.stats.pages === extracted.pageCount, "page count is preserved");
  assert(output.stats.translated > 0, "at least one line was rewritten");

  const rebuilt = await extractPdf(output.pdf);
  assert(rebuilt.pageCount === extracted.pageCount, "rebuilt PDF keeps every page");
  const text = rebuilt.pages.map((page) => page.text).join("\n");
  const normalised = text.normalize("NFKC");
  assert(/[\u0600-\u06ff]/.test(normalised), "Arabic translation is drawn and extractable");
  assert(!text.includes("Sample Trading Company"), "covered source text is removed");

  const sourceHeader = extracted.pages[0].lines.find((line) => line.text.includes("Sample Trading Company"));
  assert(sourceHeader, "fixture has the English header line");
  const rebuiltHeader = rebuilt.pages[0].lines.find(
    (line) =>
      Math.abs(line.y - sourceHeader.y) < 2 &&
      /[\u0600-\u06ff]/.test(line.text.normalize("NFKC")),
  );
  assert(rebuiltHeader, "the translation lands on the source baseline");
  console.log(
    `layout: ${output.stats.translated} lines rewritten across ${output.stats.pages} page(s), page count preserved`,
  );
}

async function checkScannedRejection(): Promise<void> {
  const source = await createLongBodyLetterheadPdf();
  const extracted = await extractPdf(source);
  const blank = { ...extracted, hasText: false };
  let threw = false;
  try {
    await buildLayoutTranslatedPdf(source, blank, new Map());
  } catch (error) {
    threw = error instanceof TranslatePdfError && error.code === "no_text";
  }
  assert(threw, "a PDF without a text layer is rejected with a clear message");
  console.log("guard: scanned PDFs ask for OCR instead of silently failing");
}

checkShaping();
await checkLayoutRewrite();
await checkScannedRejection();
console.log("\ntranslate smoke passed");
