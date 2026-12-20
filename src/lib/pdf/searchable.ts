import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { OcrPageResult } from "@/lib/ocr";

export type SearchablePageInput = {
  number: number;
  image: Buffer;
  words: OcrPageResult["words"];
  text: string;
};

/**
 * Build a searchable PDF: the page image is placed as the visible layer and the
 * recognised words are drawn invisibly on top, positioned using the OCR boxes.
 * A text layer cannot be made selectable by search engines or PDF viewers
 * without this step, so this is what turns a scan into a searchable document.
 */
export async function buildSearchablePdf(
  pages: SearchablePageInput[],
  options: { scale?: number; title?: string } = {},
): Promise<Uint8Array> {
  const scale = options.scale ?? 2;
  const dpi = Math.round(72 * scale);

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const page of pages) {
    const image = await doc.embedJpg(page.image);
    const width = (image.width / dpi) * 72;
    const height = (image.height / dpi) * 72;

    const pdfPage = doc.addPage([width, height]);
    pdfPage.drawImage(image, { x: 0, y: 0, width, height });

    for (const word of page.words) {
      const text = word.text?.trim();
      if (!text || word.confidence < 30) continue;

      const boxWidth = word.bbox.x1 - word.bbox.x0;
      const boxHeight = word.bbox.y1 - word.bbox.y0;
      if (boxWidth <= 0 || boxHeight <= 0) continue;

      const size = (boxHeight / dpi) * 72;
      if (size <= 0.4 || size > 72) continue;

      const x = (word.bbox.x0 / dpi) * 72;
      const y = height - (word.bbox.y1 / dpi) * 72;

      try {
        pdfPage.drawText(text, {
          x,
          y,
          size,
          font,
          color: rgb(0, 0, 0),
          opacity: 0,
        });
      } catch {
        // Standard fonts cannot encode some scripts (for example Arabic); the
        // visible image still carries the content, so this word is skipped.
      }
    }
  }

  doc.setTitle(options.title ?? "Searchable PDF");
  doc.setProducer("DOCNYX");

  return doc.save({ useObjectStreams: true });
}
