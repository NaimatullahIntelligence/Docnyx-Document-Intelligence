import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AlignmentType, Document, ImageRun, Packer, Paragraph, TextRun } from "docx";
import type { OcrParagraph } from "@/lib/ocr";

export type OcrDocxPage = {
  number: number;
  text: string;
  confidence?: number;
  paragraphs?: OcrParagraph[];
};

export type OcrDocxImage = { data: Buffer };

async function preparePageImage(
  buffer: Buffer,
  maxWidth = 1200,
  maxHeight = 1600,
): Promise<{ data: Buffer; width: number; height: number }> {
  const image = await loadImage(buffer);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  if (scale === 1 && buffer.subarray(0, 4).toString("hex") === "89504e47") {
    return { data: buffer, width, height };
  }
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image as never, 0, 0, width, height);
  return { data: Buffer.from(await canvas.encode("png")), width, height };
}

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
  options: { title?: string; images?: Map<number, OcrDocxImage[]> } = {},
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
            new TextRun({
              text: (options.images?.get(page.number)?.length ?? 0) > 0
                ? `Page ${page.number} — images and editable text`
                : `Page ${page.number}`,
              italics: true,
              size: 16,
              color: "888888",
            }),
          ],
          spacing: { before: firstOnPage ? 0 : 120, after: 120 },
        }),
      );
      pageHasContent = true;
    }

    const images = options.images?.get(page.number) ?? [];
    for (const [imageIndex, image] of images.entries()) {
      const prepared = await preparePageImage(image.data);
      const ratio = prepared.height / prepared.width;
      let width = 520;
      let height = Math.round(width * ratio);
      if (height > 660) {
        height = 660;
        width = Math.round(height / ratio);
      }
      children.push(
        new Paragraph({
          pageBreakBefore: firstOnPage && !pageHasContent && imageIndex === 0,
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new ImageRun({
              type: "png",
              data: prepared.data,
              transformation: { width, height },
            }),
          ],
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
