import { Document, Packer, Paragraph, TextRun } from "docx";
import type { OcrParagraph } from "@/lib/ocr";

export type OcrDocxPage = {
  number: number;
  text: string;
  confidence?: number;
  paragraphs?: OcrParagraph[];
};

const RTL_TEXT = /[\u0591-\u07ff\u0860-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;

function pageParagraphs(page: OcrDocxPage): string[] {
  const structured = (page.paragraphs ?? [])
    .map((paragraph) => paragraph.text.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (structured.length > 0) return structured;

  return page.text
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

/**
 * Build an editable Word document from OCR output. Each page becomes a Word
 * page, visual paragraphs are kept as separate paragraphs and right-to-left
 * scripts (Arabic, Hebrew, Persian, Urdu) are marked bidirectional so Word
 * shapes and orders them correctly.
 */
export async function buildOcrDocx(
  pages: OcrDocxPage[],
  options: { title?: string } = {},
): Promise<Uint8Array> {
  const children: Paragraph[] = [];
  const multiPage = pages.length > 1;

  for (const [index, page] of pages.entries()) {
    const firstOnPage = index > 0;
    let pageHasContent = false;

    if (multiPage) {
      children.push(
        new Paragraph({
          pageBreakBefore: firstOnPage,
          children: [
            new TextRun({ text: `Page ${page.number}`, italics: true, size: 16, color: "888888" }),
          ],
          spacing: { before: firstOnPage ? 0 : 120, after: 120 },
        }),
      );
      pageHasContent = true;
    }

    const paragraphs = pageParagraphs(page);
    for (const [paraIndex, text] of paragraphs.entries()) {
      const rtl = RTL_TEXT.test(text);
      children.push(
        new Paragraph({
          pageBreakBefore: firstOnPage && !pageHasContent && paraIndex === 0,
          bidirectional: rtl,
          children: [new TextRun({ text, size: 22 })],
          spacing: { after: 120 },
        }),
      );
      pageHasContent = true;
    }

    if (!pageHasContent) {
      children.push(new Paragraph({ pageBreakBefore: firstOnPage, text: "" }));
    }
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: "" }));
  }

  const doc = new Document({
    creator: "DOCNYX",
    title: options.title || "OCR document",
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}
