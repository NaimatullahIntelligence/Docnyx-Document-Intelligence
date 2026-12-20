import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
  AlignmentType,
} from "docx";
import type { ExtractedPdf } from "./extract";

/**
 * Rebuild a Word document from extracted PDF text.
 * Headings are inferred from relative font size; spacing and line order preserved.
 */
export async function pdfToDocx(pdf: ExtractedPdf): Promise<Uint8Array> {
  const sizes = pdf.pages.flatMap((p) => p.lines.map((l) => l.fontSize)).filter((s) => s > 0);
  const sorted = [...sizes].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 10;
  const headingThreshold = Math.max(median * 1.25, median + 2);

  const children: Paragraph[] = [];

  for (const page of pdf.pages) {
    if (pdf.pages.length > 1) {
      children.push(
        new Paragraph({
          text: "",
          children: [new TextRun({ text: `Page ${page.number}`, italics: true, size: 16, color: "888888" })],
          spacing: { before: 240, after: 120 },
        }),
      );
    }

    for (const line of page.lines) {
      const isHeading = line.fontSize >= headingThreshold && line.text.length < 120;
      children.push(
        new Paragraph({
          text: line.text,
          heading: isHeading ? HeadingLevel.HEADING_2 : undefined,
          alignment: AlignmentType.LEFT,
          spacing: { after: 120 },
          children: isHeading ? undefined : [new TextRun({ text: line.text, size: 22 })],
        }),
      );
    }
  }

  const doc = new Document({
    creator: "DOCNYX",
    title: pdf.info?.Title ? String(pdf.info.Title) : "Converted document",
    sections: [{ children }],
  });

  return Packer.toBuffer(doc);
}

export function pdfToHtml(pdf: ExtractedPdf): string {
  const sizes = pdf.pages.flatMap((p) => p.lines.map((l) => l.fontSize)).filter((s) => s > 0);
  const sorted = [...sizes].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 10;
  const headingThreshold = Math.max(median * 1.25, median + 2);
  const escape = (s: string) =>
    s.replace(/&/g, String.fromCharCode(38) + "amp;")
      .replace(/</g, String.fromCharCode(38) + "lt;")
      .replace(/>/g, String.fromCharCode(38) + "gt;");

  const body = pdf.pages
    .map(
      (page) =>
        `<section class="page" id="page-${page.number}">` +
        page.lines
          .map((line) => {
            const tag = line.fontSize >= headingThreshold ? "h2" : "p";
            return `<${tag}>${escape(line.text)}</${tag}>`;
          })
          .join("\n") +
        `</section>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escape(String(pdf.info?.Title ?? "Document"))}</title>
<style>
  body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 2rem; color: #111; background: #fff; }
  .page { max-width: 820px; margin: 0 auto 3rem; }
  h2 { font-size: 1.25rem; margin: 1.5rem 0 .5rem; }
  p { margin: 0 0 .35rem; line-height: 1.55; }
  @media print { .page { page-break-after: always; } }
</style>
</head>
<body>
${body}
</body>
</html>`;
}
