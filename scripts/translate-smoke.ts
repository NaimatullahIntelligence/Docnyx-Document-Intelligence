import { containsArabic, shapeArabic } from "../src/lib/pdf/arabic";
import { extractPdf } from "../src/lib/pdf/extract";
import {
  arbitrateParagraphLayout,
  arbitrateTextLayout,
  groupIntoParagraphs,
  isCenteredLine,
} from "../src/lib/pdf/layout";
import { buildLayoutTranslatedPdf, TranslatePdfError } from "../src/lib/pdf/translate";
import { createLetterheadPdf, createLongBodyLetterheadPdf } from "./fixtures/letterhead";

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

function checkArbitration(): void {
  const arabic = arbitrateTextLayout("مرحبا بالعالم");
  assert(arabic.direction === "rtl" && arabic.alignment === "right", "Arabic lays out right-to-left");
  assert(!arabic.bidi, "pure Arabic is not bidi");

  const english = arbitrateTextLayout("Hello world");
  assert(english.direction === "ltr" && english.alignment === "left", "English lays out left-to-right");

  // Latin-majority mixed text stays LTR even though it contains Arabic words.
  const mixed = arbitrateTextLayout("Company شركة ABC Trading Group");
  assert(mixed.direction === "ltr" && mixed.alignment === "left", "Latin-majority mixed line stays LTR");
  assert(mixed.bidi, "mixed line is flagged bidi");

  const centred = arbitrateTextLayout("Hello", { sourceAlignment: "center" });
  assert(centred.alignment === "center", "a centred source stays centred after a rewrite");

  // A short mixed line must not invert a mostly-Arabic paragraph.
  const paragraph = arbitrateParagraphLayout([
    { text: "هذا نص عربي طويل" },
    { text: "Company ABC" },
    { text: "وهذا سطر عربي آخر" },
  ]);
  assert(paragraph.direction === "rtl", "paragraph votes by combined strong letters");
  assert(paragraph.alignment === "right", "RTL paragraph aligns right");

  const centredParagraph = arbitrateParagraphLayout([
    { text: "عنوان", sourceAlignment: "center" },
    { text: "آخر", sourceAlignment: "center" },
  ]);
  assert(centredParagraph.alignment === "center", "a fully centred paragraph stays centred");

  const groups = groupIntoParagraphs([
    { x: 54, y: 700, width: 200, fontSize: 12 },
    { x: 54, y: 686, width: 200, fontSize: 12 },
    { x: 54, y: 640, width: 200, fontSize: 12 },
  ]);
  assert(groups.length === 2 && groups[0].length === 2, "baseline gaps split paragraphs");

  assert(isCenteredLine({ x: 256, width: 100 }, 612), "centred line is detected");
  assert(!isCenteredLine({ x: 54, width: 100 }, 612), "left-aligned line is not centred");
  console.log("arbitration: direction, majority vote, centring and paragraph grouping verified");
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
  assert(output.stats.rtl === output.stats.translated, "an all-Arabic rewrite lays out right-to-left");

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
  const sourceRight = sourceHeader.x + sourceHeader.width;
  const rebuiltRight = rebuiltHeader.x + rebuiltHeader.width;
  assert(Math.abs(sourceRight - rebuiltRight) < 3, "an RTL rewrite is right-aligned to the source edge");
  console.log(
    `layout: ${output.stats.translated} lines rewritten across ${output.stats.pages} page(s), page count preserved`,
  );
}

async function checkCentredRewrite(): Promise<void> {
  const source = await createLetterheadPdf();
  const extracted = await extractPdf(source);
  const page = extracted.pages[0];
  const title = page.lines.find((line) => line.text.trim() === "TO WHOM IT MAY CONCERN");
  assert(title, "short fixture has the centred title");
  assert(isCenteredLine(title, page.width), "title is measured as centred");

  const map = new Map<string, string>([[title.text, "إلى من يهمه الأمر"]]);
  const output = await buildLayoutTranslatedPdf(source, extracted, map);
  assert(output.stats.centered >= 1, "the centred title is laid out centred");

  const rebuilt = await extractPdf(output.pdf);
  const line = rebuilt.pages[0].lines.find(
    (entry) => Math.abs(entry.y - title.y) < 2 && /[\u0600-\u06ff]/.test(entry.text.normalize("NFKC")),
  );
  assert(line, "the centred translation lands on the source baseline");
  const center = line.x + line.width / 2;
  assert(Math.abs(center - page.width / 2) < 6, "the translation stays centred on the page axis");
  console.log("centring: a centred heading stays centred after an RTL rewrite");
}

async function checkReverseDirection(): Promise<void> {
  const source = await createLongBodyLetterheadPdf();
  const extracted = await extractPdf(source);
  const arabicHeader = extracted.pages[0].lines.find(
    (line) => /[\u0600-\u06ff]/.test(line.text) && line.y > 700,
  );
  assert(arabicHeader, "fixture has the Arabic header line");

  const map = new Map<string, string>([[arabicHeader.text, "Sample Trading Company"]]);
  const output = await buildLayoutTranslatedPdf(source, extracted, map);
  assert(output.stats.ltr >= 1, "an English rewrite of an Arabic line lays out left-to-right");
  assert(output.stats.rtl === 0, "no line is laid out RTL when the rewrite is English");

  const rebuilt = await extractPdf(output.pdf);
  const line = rebuilt.pages[0].lines.find(
    (entry) => Math.abs(entry.y - arabicHeader.y) < 2 && entry.text.includes("Sample Trading Company"),
  );
  assert(line, "the English rewrite is extractable on the source baseline");
  assert(Math.abs(line.x - arabicHeader.x) < 4, "an LTR rewrite is left-aligned at the source origin");
  console.log("direction: Arabic→English rewrite flips alignment from right to left");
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
checkArbitration();
await checkLayoutRewrite();
await checkCentredRewrite();
await checkReverseDirection();
await checkScannedRejection();
console.log("\ntranslate smoke passed");
