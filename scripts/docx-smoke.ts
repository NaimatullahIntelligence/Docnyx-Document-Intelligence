import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { unzipSync } from "fflate";
import mammoth from "mammoth";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { runOperation } from "../src/lib/server/operations";
import { extractPdf, openPdf } from "../src/lib/pdf/extract";
import { pdfToDocx } from "../src/lib/pdf/docx";
import { createLetterheadPdf, createLongBodyLetterheadPdf } from "./fixtures/letterhead";

async function fixture(): Promise<Uint8Array> {
  return createLetterheadPdf();
}

/**
 * Render a DOCX with LibreOffice headless and report its page count. Returns
 * null when LibreOffice is unavailable, so the smoke falls back to structural
 * checks instead of pretending it rendered anything.
 */
async function renderedPages(docx: Uint8Array): Promise<number | null> {
  let dir: string;
  try {
    dir = mkdtempSync(path.join(tmpdir(), "docnyx-pagefit-"));
  } catch {
    return null;
  }
  try {
    execFileSync("soffice", ["--version"], { stdio: "ignore", timeout: 20000 });
  } catch {
    return null;
  }
  const docxPath = path.join(dir, "out.docx");
  writeFileSync(docxPath, docx);
  try {
    execFileSync(
      "soffice",
      [
        "--headless",
        // Isolated profile: the default one may be unwritable in sandboxes,
        // which silently turned this render check into a no-op.
        `-env:UserInstallation=file://${path.join(dir, "lo-profile")}`,
        "--convert-to",
        "pdf",
        "--outdir",
        dir,
        docxPath,
      ],
      { stdio: "ignore", timeout: 180000 },
    );
    const doc = (await openPdf(new Uint8Array(readFileSync(path.join(dir, "out.pdf"))))) as unknown as {
      numPages: number;
      cleanup?: () => Promise<void>;
    };
    const pages = doc.numPages;
    await doc.cleanup?.();
    return pages;
  } catch {
    return null;
  }
}

function paragraphs(xml: string): string[] {
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((match) => match[0]);
}

function textOf(fragment: string): string {
  return [...fragment.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
    .map((match) => match[1])
    .join("");
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

type DecodedPng = { width: number; height: number; colorType: number; data: Buffer };

/**
 * Decode the RGBA PNGs the converter embeds. Pure Node (`zlib`) so the pixel
 * assertions are deterministic and do not depend on a native canvas binding.
 */
function decodePng(buffer: Buffer): DecodedPng {
  const signature = buffer.subarray(0, 8).toString("hex");
  assert(signature === "89504e470d0a1a0a", "embedded image is not a PNG");
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat: Buffer[] = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  assert(bitDepth === 8 && colorType === 6 && interlace === 0, "unexpected PNG format");
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  let cursor = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[cursor++];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const value = raw[cursor++];
      const left = x >= bpp ? out[row + x - bpp] : 0;
      const up = y > 0 ? out[row - stride + x] : 0;
      const upLeft = x >= bpp && y > 0 ? out[row - stride + x - bpp] : 0;
      let result: number;
      switch (filter) {
        case 0:
          result = value;
          break;
        case 1:
          result = value + left;
          break;
        case 2:
          result = value + up;
          break;
        case 3:
          result = value + ((left + up) >> 1);
          break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left);
          const pb = Math.abs(p - up);
          const pc = Math.abs(p - upLeft);
          result = value + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
          break;
        }
        default:
          throw new Error(`unsupported PNG filter ${filter}`);
      }
      out[row + x] = result & 255;
    }
  }
  return { width, height, colorType, data: out };
}

/** Measure how much of an embedded image is actual (opaque, non-white) ink. */
function pixelStats(buffer: Buffer) {
  const { width, height, data } = decodePng(buffer);
  let ink = 0;
  let bottomInk = 0;
  let transparent = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      if (data[p + 3] < 16) {
        transparent++;
        continue;
      }
      const inkPixel = data[p] < 240 || data[p + 1] < 240 || data[p + 2] < 240;
      if (!inkPixel) continue;
      ink++;
      if (y >= height / 2) bottomInk++;
    }
  }
  return {
    width,
    height,
    ratio: ink / (width * height),
    bottomRatio: bottomInk / ((width * height) / 2),
    transparent,
  };
}

function isGreen(hex: string): boolean {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && g > r && g > b;
}

async function rawText(data: Uint8Array): Promise<string> {
  const doc = (await openPdf(data)) as unknown as {
    getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: { str?: string }[] }> }>;
    cleanup?: () => Promise<void>;
  };
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const text = content.items.map((item) => item.str ?? "").join("");
  await doc.cleanup?.();
  return text;
}

async function corruptDigitToUnicode(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const context = doc.context;
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const filter = object.dict.get(PDFName.of("Filter"))?.toString() ?? "";
    let contents = Buffer.from(object.contents);
    if (/FlateDecode/.test(filter)) contents = inflateSync(contents);
    let text = contents.toString("latin1");
    if (!/beginbfchar/.test(text)) continue;
    let changed = false;
    text = text.replace(/(<[0-9A-Fa-f]+>)\s*<([0-9A-Fa-f]+)>/g, (match, source: string, dest: string) => {
      let local = false;
      const shifted = (dest.match(/.{4}/g) ?? []).map((unit) => {
        let value = parseInt(unit, 16);
        if (value >= 0x0660 && value <= 0x0669) {
          value = 0x0660 + ((value - 0x0660 + 1) % 10);
          local = true;
        }
        return value.toString(16).padStart(4, "0");
      });
      if (local) changed = true;
      return local ? `${source} <${shifted.join("")}>` : match;
    });
    if (changed) context.assign(ref, context.flateStream(Buffer.from(text, "latin1")));
  }
  return doc.save();
}

async function checkDigitRepair(): Promise<void> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const page = pdf.addPage([300, 100]);
  const font = await pdf.embedFont(
    readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf")),
    { subset: false },
  );
  page.drawText("٩٦٦١٣٨٢٠٤٣١١", { x: 10, y: 50, size: 14, font });
  const clean = await pdf.save();
  const corrupted = await corruptDigitToUnicode(clean);
  const cleanText = await rawText(clean);
  const corruptedText = await rawText(corrupted);
  assert(corruptedText !== cleanText, "digit corruption fixture had no effect");
  const repairedText = (await extractPdf(corrupted)).pages[0].text.replace(/\s/g, "");
  assert(
    repairedText === cleanText.replace(/\s/g, ""),
    "wrong ToUnicode digit table was not repaired from the embedded cmap",
  );
  console.log("ToUnicode: corrupted digit table repaired from embedded cmap");
}

async function checkPageFit(): Promise<void> {
  const data = await createLongBodyLetterheadPdf();
  const pdf = await extractPdf(data);
  assert(pdf.pages.length === 1, "long-body fixture must be one source page");
  const fitted = Buffer.from(await pdfToDocx(pdf, { data }));

  process.env.DISABLE_FIT = "1";
  const unfitted = Buffer.from(await pdfToDocx(pdf, { data }));
  delete process.env.DISABLE_FIT;

  const zip = unzipSync(new Uint8Array(fitted));
  const xml = new TextDecoder().decode(zip["word/document.xml"]);
  const text = (await mammoth.extractRawText({ buffer: fitted })).value;
  const paras = paragraphs(xml);

  const arabicHeader =
    paras.find((paragraph) => textOf(paragraph).includes("شركة النموذج للتجارة المحدودة")) ?? "";
  assert(arabicHeader, "long body: Arabic header missing");
  assert(!/<w:br/.test(arabicHeader), "long body: Arabic header wrapped to a second line");
  const englishHeader =
    paras.find((paragraph) => textOf(paragraph).includes("Sample Trading Company Ltd.")) ?? "";
  assert(englishHeader && !/<w:br/.test(englishHeader), "long body: English header wrapped");
  assert(/P\.O Box 2165/.test(text), "long body: footer lost after page fit");
  assert(
    (text.match(/info@example\.com/gi) ?? []).length === 1,
    "long body: footer email is not present exactly once",
  );
  const sections = (xml.match(/<w:sectPr/g) ?? []).length;
  assert(sections === 1, `long body: expected 1 section, found ${sections}`);
  assert(!/w:type="page"/.test(xml), "long body: unexpected explicit page break");
  console.log("page-fit: long body headers intact, footer present, single section");

  const fittedPages = await renderedPages(fitted);
  if (fittedPages === null) {
    console.log("page-fit: LibreOffice unavailable — visual page count NOT verified");
    return;
  }
  assert(fittedPages === 1, `long body rendered ${fittedPages} pages, expected 1`);
  const unfittedPages = await renderedPages(unfitted);
  if (unfittedPages === null) {
    console.log("page-fit: without-fit comparison could not be rendered");
    return;
  }
  assert(
    unfittedPages > 1,
    `long-body fixture no longer spills without page-fit (${unfittedPages} pages)`,
  );
  console.log(`page-fit: 1 page with fit, ${unfittedPages} without — regression exercised`);
}

async function main() {
  const data = await fixture();
  const pdf = await extractPdf(data);
  const sourceChars = pdf.pages.map((page) => page.text.replace(/\s/g, "")).join("").length;

  const result = await runOperation("pdfToDocx", [{ name: "letterhead.pdf", mime: "application/pdf", data }]);
  const docx = Buffer.from(result.outputs[0].data, "base64");
  const zip = unzipSync(new Uint8Array(docx));
  const xml = new TextDecoder().decode(zip["word/document.xml"]);
  const text = (await mammoth.extractRawText({ buffer: docx })).value;
  const outputChars = text.replace(/\s/g, "").length;
  const coverage = (outputChars / sourceChars) * 100;

  const paras = paragraphs(xml);
  const find = (needle: string) => paras.find((p) => textOf(p).includes(needle)) ?? "";

  // 1. No content loss.
  assert(coverage >= 99, `character coverage ${coverage.toFixed(1)}% is below 99%`);
  console.log(`coverage ${coverage.toFixed(1)}% (${sourceChars} -> ${outputChars})`);

  // 2. Bilingual header: Arabic line present, both company names on one line
  //    each at their real point size (half-points), in the letterhead green.
  const arabicHeader = find("شركة النموذج للتجارة");
  assert(arabicHeader, "Arabic header text is missing");
  assert(textOf(arabicHeader).trim() === "شركة النموذج للتجارة", "Arabic header wrapped or merged");
  assert(/<w:sz w:val="30"\/>/.test(arabicHeader), "Arabic header is not 15pt (30 half-points)");
  assert(/<w:color w:val="649b3f"\/>/.test(arabicHeader), "Arabic header lost its green colour");
  const englishHeader = find("Sample Trading Company Ltd.");
  assert(englishHeader, "English header text is missing");
  assert(
    textOf(englishHeader).trim() === "Sample Trading Company Ltd.",
    "English header wrapped or merged",
  );
  assert(!/<w:br/.test(englishHeader), "English header contains a manual line break");
  assert(/<w:sz w:val="26"\/>/.test(englishHeader), "English header is not 13pt (26 half-points)");
  console.log("header: Arabic and English each on one line, correct size");

  // 3. Title centred, bold and underlined.
  const title = find("TO WHOM IT MAY CONCERN");
  assert(title, "title line missing");
  assert(/w:jc w:val="center"/.test(title), "title is not centred");
  assert(/<w:b\/>/.test(title), "title is not bold");
  assert(/<w:u /.test(title), "title is not underlined");
  console.log("title: centred, bold, underlined");

  // 4. Bold inline body runs preserved.
  const body = find("Mr. Naimatullah");
  assert(body, "body line missing");
  assert(/<w:b\/>/.test(body), "bold inline name run lost");
  const boldCount = (xml.match(/<w:b\/>/g) ?? []).length;
  assert(boldCount >= 3, `expected multiple bold runs, found ${boldCount}`);
  console.log(`bold runs ${boldCount}`);

  // 5. Superscript stays inline with its date.
  const date = find("17");
  assert(date && /w:vertAlign w:val="superscript"/.test(date), "superscript run missing");
  assert(/May 2026/.test(textOf(date)), "superscript broke onto its own paragraph");
  console.log("superscript: inline");

  // 6. Images present, floating, uncropped, and carrying real pixels in their
  //    lower half (the RGBA decode bug used to blank everything below ~25%).
  const media = Object.keys(zip).filter((key) => key.startsWith("word/media/"));
  const anchors = (xml.match(/<wp:anchor/g) ?? []).length;
  const extents = [...xml.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/g)].map(
    (match) => Number(match[1]) / Number(match[2]),
  );
  assert(media.length === 3, `expected 3 images, found ${media.length}`);
  assert(anchors === 3, `expected 3 anchored images, found ${anchors}`);
  const expected = [2, 1, 150 / 70];
  let mediaIndex = 0;
  for (const key of media) {
    const stats = pixelStats(Buffer.from(zip[key]));
    mediaIndex++;
    assert(stats.transparent === 0, `${key} has transparent pixels — decode was partial`);
    assert(stats.ratio > 0.03, `${key} is nearly blank (ink ${(stats.ratio * 100).toFixed(1)}%)`);
    assert(
      stats.bottomRatio > 0.02,
      `${key} has no ink in its lower half (bottom ${(stats.bottomRatio * 100).toFixed(1)}%)`,
    );
    const aspect = stats.width / stats.height;
    assert(
      expected.some((ratio) => Math.abs(aspect - ratio) / ratio < 0.03),
      `${key} aspect ${aspect.toFixed(2)} does not match source`,
    );
  }
  for (const ratio of expected) {
    assert(
      extents.some((value) => Math.abs(value - ratio) / ratio < 0.03),
      `image with aspect ${ratio.toFixed(2)} missing or distorted`,
    );
  }
  console.log(`images ${media.length} anchored, ${mediaIndex} with full pixel content`);

  // 7. Letterhead divider rules survive as coloured paragraph borders.
  const headerBorder = /<w:pBdr>[\s\S]*?<\/w:pBdr>/.exec(englishHeader)?.[0] ?? "";
  assert(/<w:bottom /.test(headerBorder), "header divider (bottom border) missing");
  const headerColor = /<w:bottom [^>]*w:color="([0-9a-fA-F]{6})"/.exec(headerBorder)?.[1] ?? "";
  assert(isGreen(headerColor), `header divider colour ${headerColor || "none"} is not green`);
  const footerParagraph = find("P.O Box 2165");
  const footerBorder = /<w:pBdr>[\s\S]*?<\/w:pBdr>/.exec(footerParagraph)?.[0] ?? "";
  assert(/<w:top /.test(footerBorder), "footer divider (top border) missing");
  const footerColor = /<w:top [^>]*w:color="([0-9a-fA-F]{6})"/.exec(footerBorder)?.[1] ?? "";
  assert(isGreen(footerColor), `footer divider colour ${footerColor || "none"} is not green`);
  console.log(`dividers: header #${headerColor}, footer #${footerColor}`);

  // 8. Bilingual footer keeps its LTR tokens intact and only once.
  assert(/P\.O Box 2165/.test(text), "footer P.O. Box missing");
  assert(/[\u0600-\u06FF]/.test(footerParagraph), "bilingual footer Arabic missing");
  const emails = (text.match(/info@example\.com/gi) ?? []).length;
  assert(emails === 1, `footer email appeared ${emails} times`);
  assert(
    (footerParagraph.match(/info@example\.com/gi) ?? []).length === 1,
    "footer email is not inside the bilingual footer line exactly once",
  );
  assert(/\+966-13-8204311/.test(text), "footer phone number lost");
  assert(/\+966-13-8204312/.test(text), "footer fax number lost");
  // The email must be a separate LTR token, not glued onto the Arabic label.
  const footerText = textOf(footerParagraph);
  assert(
    !/[\u0600-\u06FF]info@example\.com|info@example\.com[\u0600-\u06FF]/.test(footerText),
    "footer email and Arabic label are glued together (missing run separator)",
  );
  console.log("footer: phone, fax and a single, separately-spaced email preserved");

  // 8a. The Arabic label survives and the email is an LTR run, not part of the
  //     right-to-left cluster (which is how it was getting dropped/scrambled).
  assert(/المملكة العربية السعودية/.test(footerText), "footer Arabic place label missing");
  const footerRuns = [...footerParagraph.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)].map((match) => match[0]);
  const emailRun = footerRuns.find((run) => /info@example\.com/.test(textOf(run)));
  assert(emailRun, "footer email run missing");
  assert(!/<w:rtl\/>/.test(emailRun), "footer email run is right-to-left");
  console.log("footer: Arabic label and left-to-right email run verified");

  // 8b. Page-anchored images must live in their own non-bidirectional
  //     paragraph; RTL paragraphs mirror page-relative offsets in Word and
  //     LibreOffice, which flips the whole letterhead.
  const anchorParagraphs = paras.filter((paragraph) => /<wp:anchor/.test(paragraph));
  assert(anchorParagraphs.length > 0, "anchored image paragraphs are missing");
  assert(
    anchorParagraphs.reduce((sum, paragraph) => sum + (paragraph.match(/<wp:anchor/g) ?? []).length, 0) ===
      anchors,
    "not every anchored image lives in a dedicated image paragraph",
  );
  assert(
    anchorParagraphs.every((paragraph) => !/<w:bidi\/>/.test(paragraph)),
    "anchored images live in a bidirectional paragraph (offsets will be mirrored)",
  );
  assert(
    anchorParagraphs.every((paragraph) => textOf(paragraph).trim() === ""),
    "anchored images share a paragraph with body text",
  );
  console.log("images: anchored in dedicated left-to-right paragraphs");

  // 9. Only the real ruled table is a table.
  const tableCount = (xml.match(/<w:tbl>/g) ?? []).length;
  assert(tableCount === 1, `expected 1 real table, found ${tableCount}`);
  const tables = [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((match) => match[0]);
  assert(!tables.some((table) => /P\.O Box/.test(textOf(table))), "footer became a table");
  console.log("footer: paragraphs, not a table");

  // 10. One page in, one page out.
  const sections = (xml.match(/<w:sectPr/g) ?? []).length;
  const pageBreaks = (xml.match(/w:type="page"/g) ?? []).length;
  assert(sections === 1, `expected 1 section, found ${sections}`);
  assert(pageBreaks === 0, `expected no explicit page breaks, found ${pageBreaks}`);
  console.log("pages: 1 section, no breaks");

  // 11. A wrong embedded ToUnicode digit table is repaired from the font cmap.
  await checkDigitRepair();

  // 12. Page-fit budgeting: a long one-page letter must stay one page, and the
  //     fixture must actually spill without the fit pass so it keeps testing it.
  await checkPageFit();

  console.log("\ndocx smoke passed");
}

main().catch((error) => {
  console.error("DOCX SMOKE FAILED");
  console.error(error);
  process.exit(1);
});
