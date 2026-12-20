import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import mammoth from "mammoth";

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56;

/** Convert a .docx to a text-faithful PDF (layout simplified, flagged in the quality report). */
export async function docxToPdf(data: Uint8Array): Promise<{ pdf: Uint8Array; paragraphs: number }> {
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(data) });
  const paragraphs = value
    .split(/\n{1,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page = doc.addPage(A4);
  let y = A4[1] - MARGIN;

  const newPage = () => {
    page = doc.addPage(A4);
    y = A4[1] - MARGIN;
  };

  for (const paragraph of paragraphs) {
    const isHeading = paragraph.length < 90 && /^[A-Z0-9][^.!?]*$/.test(paragraph);
    const size = isHeading ? 15 : 11;
    const activeFont = isHeading ? bold : font;
    const maxWidth = A4[0] - MARGIN * 2;
    const words = paragraph.split(/\s+/);
    let line = "";

    const flush = () => {
      if (!line) return;
      if (y < MARGIN + 20) newPage();
      page.drawText(line, { x: MARGIN, y, size, font: activeFont, color: rgb(0.08, 0.09, 0.12) });
      y -= size * 1.6;
      line = "";
    };

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (activeFont.widthOfTextAtSize(candidate, size) > maxWidth) {
        flush();
        line = word;
      } else {
        line = candidate;
      }
    }
    flush();
    y -= 4;
  }

  return { pdf: await doc.save({ useObjectStreams: true }), paragraphs: paragraphs.length };
}
