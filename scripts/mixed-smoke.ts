import { pdfToDocx } from "../src/lib/pdf/docx";
import { extractPdf } from "../src/lib/pdf/extract";
import { extractPdfImages } from "../src/lib/pdf/images";
import {
  classifyImageRole,
  directionOf,
  hasArabicNumerals,
  normaliseArabicNumerals,
  scriptProfile,
} from "../src/lib/pdf/mixed";
import { createLongBodyLetterheadPdf } from "./fixtures/letterhead";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const PAGE = { width: 595.56, height: 842.52 };

function checkDirection(): void {
  assert(directionOf("فرع شركة تشاينا ناشيونال") === "rtl", "Arabic line is RTL");
  assert(directionOf("China National Chemical Engineering") === "ltr", "English line is LTR");
  assert(
    directionOf("P.O Box 2165 – Kingdom of Saudi Arabia ص ۔ ب ۔ الخبر") === "bidi",
    "bilingual footer is bidi",
  );
  assert(directionOf("+966-13-8204311 Fax +966-13-8204312") === "ltr", "ASCII digits are LTR");
  assert(
    directionOf("تیلفون ٩٦٦١٣٨٢٠٤٣١١") === "rtl",
    "Arabic-Indic digits do not flip an RTL line",
  );
  assert(directionOf("2026 – 05 – 17") === "neutral", "digits/punctuation alone are neutral");
  const profile = scriptProfile("E-mail: tccsa@sinotcc.com البرید ٢١٦۵");
  assert(profile.rtl > 0 && profile.ltr > 0, "profile counts both scripts");
  assert(profile.hasArabicNumerals, "profile detects Arabic-Indic digits");
  console.log("direction: rtl/ltr/bidi/neutral and weak-digit handling verified");
}

function checkNumerals(): void {
  assert(normaliseArabicNumerals("٢١٦۵") === "2165", "Arabic-Indic ٢١٦۵ -> 2165");
  assert(
    normaliseArabicNumerals("٩٦٦١٣٨٢٠٤٣١١") === "966138204311",
    "Arabic-Indic phone normalises to ASCII",
  );
  assert(normaliseArabicNumerals("۳۴۴۱۳") === "34413", "Extended Arabic-Indic ۳۴۴۱۳ -> 34413");
  assert(normaliseArabicNumerals("+966-13") === "+966-13", "ASCII text is unchanged");
  assert(hasArabicNumerals("المملکة ٣۴۴١٣"), "Arabic numerals detected");
  assert(!hasArabicNumerals("P.O Box 2165"), "ASCII digits are not Arabic numerals");
  console.log("numerals: Arabic-Indic and Extended Arabic-Indic normalise correctly");
}

function checkRoles(): void {
  const logo = classifyImageRole(
    { left: 54.1, top: 51.2, displayWidth: 52.1, displayHeight: 28, areaRatio: 0.0029, coloredFrac: 0.548, meanSat: 0.51 },
    PAGE,
  );
  const stamp = classifyImageRole(
    { left: 182.9, top: 598.2, displayWidth: 140.3, displayHeight: 114.6, areaRatio: 0.0326, coloredFrac: 0.116, meanSat: 0.082 },
    PAGE,
  );
  const signature = classifyImageRole(
    { left: 36.2, top: 609.7, displayWidth: 93.5, displayHeight: 95.6, areaRatio: 0.0178, coloredFrac: 0.03, meanSat: 0.025 },
    PAGE,
  );
  const figure = classifyImageRole(
    { left: 100, top: 400, displayWidth: 400, displayHeight: 300, areaRatio: 0.24 },
    PAGE,
  );
  assert(logo === "logo", `top-band image is a logo (got ${logo})`);
  assert(stamp === "stamp", `coloured square mark is a stamp (got ${stamp})`);
  assert(signature === "signature", `uncoloured compact mark is a signature (got ${signature})`);
  assert(figure === "figure", `large mid-page image is a figure (got ${figure})`);
  console.log("images: logo / stamp / signature / figure roles verified");
}

async function checkPipeline(): Promise<void> {
  const data = await createLongBodyLetterheadPdf();
  const extract = await extractPdf(data);
  const page = extract.pages[0];
  const headerArabic = page.lines.find((line) => /شركة/.test(line.text));
  const headerLatin = page.lines.find((line) => /Sample Trading Company/.test(line.text));
  assert(headerArabic?.direction === "rtl", "Arabic header line marked RTL");
  assert(headerLatin?.direction === "ltr", "English header line marked LTR");
  assert(
    page.lines.some((line) => line.direction === "bidi"),
    "bilingual footer line marked bidi",
  );

  const images = (await extractPdfImages(data)).get(1) ?? [];
  const roles = new Set(images.map((image) => image.role));
  assert(images.length >= 3, "fixture keeps its three images");
  for (const expected of ["logo", "stamp", "signature"] as const) {
    assert(roles.has(expected), `fixture image detected as ${expected} (got ${[...roles].join(", ")})`);
  }
  for (const image of images) {
    assert(typeof image.meanSat === "number", "image carries colour stats");
  }

  const docx = await pdfToDocx(extract, { data });
  assert(docx.length > 0, "conversion still succeeds with role metadata");
  console.log("pipeline: line directions and image roles flow through extraction and Word output");
}

checkDirection();
checkNumerals();
checkRoles();
await checkPipeline();
console.log("\nmixed-script smoke passed");
