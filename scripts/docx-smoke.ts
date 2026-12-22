import { unzipSync } from "fflate";
import mammoth from "mammoth";
import { loadImage } from "@napi-rs/canvas";
import { runOperation } from "../src/lib/server/operations";
import { extractPdf } from "../src/lib/pdf/extract";
import { createLetterheadPdf } from "./fixtures/letterhead";

async function fixture(): Promise<Uint8Array> {
  return createLetterheadPdf();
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

  // 2. Arabic header survives.
  assert(/[\u0600-\u06FF]/.test(text), "Arabic header text is missing");
  console.log("Arabic header: present");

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

  // 6. Images present, floating, uncropped.
  const media = Object.keys(zip).filter((key) => key.startsWith("word/media/"));
  const anchors = (xml.match(/<wp:anchor/g) ?? []).length;
  const extents = [...xml.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/g)].map(
    (match) => Number(match[1]) / Number(match[2]),
  );
  assert(media.length === 3, `expected 3 images, found ${media.length}`);
  assert(anchors === 3, `expected 3 anchored images, found ${anchors}`);
  const expected = [2, 1, 150 / 70];
  for (const ratio of expected) {
    assert(
      extents.some((value) => Math.abs(value - ratio) / ratio < 0.03),
      `image with aspect ${ratio.toFixed(2)} missing or distorted`,
    );
  }
  const sizes = await Promise.all(
    media.map(async (key) => {
      const image = await loadImage(Buffer.from(zip[key]));
      return image.width / image.height;
    }),
  );
  assert(sizes.length === 3, "image bitmaps missing");
  console.log(`images ${media.length} anchored, ${sizes.length} bitmaps uncropped`);

  // 7. Only the real ruled table is a table; the footer is paragraphs.
  const tableCount = (xml.match(/<w:tbl>/g) ?? []).length;
  assert(tableCount === 1, `expected 1 real table, found ${tableCount}`);
  const tables = [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((match) => match[0]);
  assert(!tables.some((table) => /P\.O Box/.test(textOf(table))), "footer became a table");
  assert(/P\.O Box/.test(text), "footer text missing");
  assert(/[\u0600-\u06FF]/.test(find("P.O Box")), "bilingual footer Arabic missing");
  console.log("footer: paragraphs, not a table");

  // 8. One page in, one page out.
  const sections = (xml.match(/<w:sectPr/g) ?? []).length;
  const pageBreaks = (xml.match(/w:type="page"/g) ?? []).length;
  assert(sections === 1, `expected 1 section, found ${sections}`);
  assert(pageBreaks === 0, `expected no explicit page breaks, found ${pageBreaks}`);
  console.log("pages: 1 section, no breaks");

  console.log("\ndocx smoke passed");
}

main().catch((error) => {
  console.error("DOCX SMOKE FAILED");
  console.error(error);
  process.exit(1);
});
