import type { ExtractedPdf } from "./extract";
import { PdfError } from "./ops";

/**
 * PDF to PowerPoint as structured clean slides (pptxgenjs): one slide per
 * PDF page, first line as the title, remaining lines as bullets. This is a
 * rebuild, not a pixel-perfect copy of the page design.
 */
export async function pdfToPptx(
  pdf: ExtractedPdf,
): Promise<{ data: Uint8Array; slides: number }> {
  const pages = pdf.pages.filter((page) => page.lines.some((line) => line.text.trim()));
  if (pages.length === 0) {
    throw new PdfError(
      "No selectable text was found in this PDF. Scanned pages need OCR first.",
      "no_text",
    );
  }
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "DOCNYX_16x9", width: 13.333, height: 7.5 });
  pptx.layout = "DOCNYX_16x9";
  pptx.title = "DOCNYX presentation";

  for (const page of pages) {
    const lines = page.lines.map((line) => line.text.trim()).filter(Boolean);
    const [title, ...body] = lines;
    const slide = pptx.addSlide();
    slide.background = { color: "FAF7F0" };
    slide.addText(title, {
      x: 0.6,
      y: 0.4,
      w: 12.1,
      h: 0.9,
      fontSize: 30,
      bold: true,
      color: "0E1B2C",
      rtlMode: /[\u0600-\u06ff]/.test(title),
    });
    slide.addShape("rect", { x: 0.6, y: 1.35, w: 1.6, h: 0.05, fill: { color: "C6A15B" } });
    if (body.length > 0) {
      slide.addText(
        body.slice(0, 14).map((line) => ({
          text: line,
          options: { bullet: true, breakLine: true, rtlMode: /[\u0600-\u06ff]/.test(line) },
        })),
        { x: 0.7, y: 1.7, w: 11.9, h: 5.2, fontSize: 18, color: "222222", lineSpacingMultiple: 1.25 },
      );
    }
    slide.addText(`Page ${page.number}`, {
      x: 11.9,
      y: 7.0,
      w: 0.9,
      h: 0.3,
      fontSize: 10,
      color: "888888",
      align: "right",
    });
  }

  const data = (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
  return { data: new Uint8Array(data), slides: pages.length };
}
