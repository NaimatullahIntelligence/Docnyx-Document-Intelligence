import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { extractPdf } from "./extract";
import { PdfError } from "./ops";

/**
 * Edit text inside a PDF: find the text with its real position and font
 * size (pdf.js text items), cover the original run, and redraw the run
 * with the replacement in the same place at the same size, matching
 * bold/italic/serif and colour where known.
 *
 * Honest limits (also in the tool copy): this is cover-and-replace, the
 * approach every lightweight editor uses. The original glyphs are covered
 * visually; a determined extractor may still read them, so this is not
 * secure redaction. Replacement text must fit roughly the original width
 * and use Latin characters (the embedded standard fonts have no Arabic
 * glyphs) — Arabic replacement returns a clean error instead of mojibake.
 */
export async function editPdfText(
  bytes: Uint8Array,
  find: string,
  replace: string,
): Promise<{ data: Uint8Array; replacements: number }> {
  if (!find.trim()) throw new PdfError("Type the text you want to find and replace.", "bad_edit");
  if (/[^\u0000-\u00FF]/.test(replace)) {
    throw new PdfError("Replacement text with Arabic or other non-Latin characters is not supported yet — the editor font has no glyphs for it. Latin text works.", "bad_edit");
  }
  const extracted = await extractPdf(bytes, { fontTraits: true });
  const doc = await PDFDocument.load(Buffer.from(bytes), { ignoreEncryption: false, updateMetadata: false });
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifBold: await doc.embedFont(StandardFonts.TimesRomanBold),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
  };
  let replacements = 0;
  for (const extractedPage of extracted.pages) {
    const page = doc.getPage(extractedPage.number - 1);
    for (const line of extractedPage.lines) {
      for (const item of line.items) {
        if (!item.text.includes(find)) continue;
        const updated = item.text.split(find).join(replace);
        const count = item.text.split(find).length - 1;
        // Cover the original run (slightly padded), then redraw in place.
        page.drawRectangle({
          x: item.x - 1,
          y: item.y - item.fontSize * 0.25,
          width: item.width + 2,
          height: item.fontSize * 1.35,
          color: rgb(1, 1, 1),
        });
        const serif = item.fontFamily === "serif";
        const font = serif
          ? item.bold ? fonts.serifBold : item.italic ? fonts.serifItalic : fonts.serif
          : item.bold && item.italic ? fonts.boldItalic
          : item.bold ? fonts.bold
          : item.italic ? fonts.italic
          : fonts.regular;
        const hex = item.color && /^[0-9a-f]{6}$/i.test(item.color) ? item.color : "111827";
        const color = rgb(
          parseInt(hex.slice(0, 2), 16) / 255,
          parseInt(hex.slice(2, 4), 16) / 255,
          parseInt(hex.slice(4, 6), 16) / 255,
        );
        page.drawText(updated, { x: item.x, y: item.y, size: item.fontSize, font, color });
        replacements += count;
      }
    }
  }
  if (replacements === 0) {
    throw new PdfError(`"${find.slice(0, 60)}" was not found as editable text in this PDF. Scanned/image PDFs need OCR first.`, "not_found");
  }
  return { data: await doc.save({ useObjectStreams: true }), replacements };
}

/**
 * Cover every occurrence of the given text with a black box.
 * Visual cover only — the underlying glyphs remain in the file, so this
 * is NOT secure redaction and the tool copy/warning say so plainly.
 */
export async function redactPdfText(
  bytes: Uint8Array,
  find: string,
): Promise<{ data: Uint8Array; redactions: number }> {
  if (!find.trim()) throw new PdfError("Type the text you want to cover.", "bad_edit");
  const extracted = await extractPdf(bytes);
  const doc = await PDFDocument.load(Buffer.from(bytes), { ignoreEncryption: false, updateMetadata: false });
  let redactions = 0;
  for (const extractedPage of extracted.pages) {
    const page = doc.getPage(extractedPage.number - 1);
    for (const line of extractedPage.lines) {
      for (const item of line.items) {
        if (!item.text.includes(find)) continue;
        page.drawRectangle({
          x: item.x - 1,
          y: item.y - item.fontSize * 0.25,
          width: item.width + 2,
          height: item.fontSize * 1.35,
          color: rgb(0, 0, 0),
        });
        redactions += item.text.split(find).length - 1;
      }
    }
  }
  if (redactions === 0) {
    throw new PdfError(`"${find.slice(0, 60)}" was not found as text in this PDF. Scanned/image PDFs need OCR first.`, "not_found");
  }
  return { data: await doc.save({ useObjectStreams: true }), redactions };
}
