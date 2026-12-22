import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { ExtractedPage, ExtractedPdf } from "./extract";
import { extractPdfImages, type PdfImage } from "./images";
import { renderPdfPages } from "./render";
import { detectTables, type DetectedTable } from "./tables";

const RTL_TEXT = /[\u0591-\u07ff\u0860-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const ALNUM = /[\p{L}\p{N}]/u;

function hasUsefulText(page: ExtractedPage): boolean {
  return (page.text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 20;
}

async function shrinkImage(
  buffer: Buffer,
  maxWidth = 1400,
  maxHeight = 1900,
): Promise<{ data: Buffer; width: number; height: number }> {
  const image = await loadImage(buffer);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  if (scale === 1) return { data: buffer, width, height };
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image as never, 0, 0, width, height);
  return { data: Buffer.from(await canvas.encode("png")), width, height };
}

type Block =
  | { kind: "text"; top: number; left: number; line: ExtractedPage["lines"][number] }
  | { kind: "image"; top: number; left: number; image: PdfImage }
  | { kind: "table"; top: number; left: number; table: DetectedTable };

/**
 * Rebuild a Word document that keeps the PDF's content, not just its text:
 * editable text in reading order, embedded photos/logos/stamps, and a
 * rendered page image for scanned pages that have no text layer.
 */
export async function pdfToDocx(
  pdf: ExtractedPdf,
  options: { data?: Uint8Array; includeImages?: boolean } = {},
): Promise<Uint8Array> {
  const includeImages = options.includeImages !== false;
  const first = pdf.pages[0];
  const pageWidthPt = first?.width ?? 595;
  const pageHeightPt = first?.height ?? 842;
  const marginPt = 36;
  const contentWidthPx = (pageWidthPt - marginPt * 2) * (96 / 72);
  const contentHeightPx = (pageHeightPt - marginPt * 2) * (96 / 72);

  const imagesByPage = includeImages && options.data
    ? await extractPdfImages(options.data).catch(() => new Map<number, PdfImage[]>())
    : new Map<number, PdfImage[]>();

  const scanPages = pdf.pages.filter((page) => !hasUsefulText(page)).map((page) => page.number);
  const renderedScans = new Map<number, Buffer>();
  if (includeImages && options.data && scanPages.length > 0) {
    const rendered = await renderPdfPages(options.data, {
      dpi: 140,
      format: "png",
      pages: scanPages,
    }).catch(() => []);
    for (const page of rendered) renderedScans.set(page.number, page.buffer);
  }

  const sizes = pdf.pages.flatMap((page) => page.lines.map((line) => line.fontSize)).filter((size) => size > 0);
  const sorted = [...sizes].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 10;
  const headingThreshold = Math.max(median * 1.25, median + 2);

  const tablesByPage = new Map<number, DetectedTable[]>();
  for (const table of detectTables(pdf.pages)) {
    const list = tablesByPage.get(table.page) ?? [];
    list.push(table);
    tablesByPage.set(table.page, list);
  }

  const children: (Paragraph | Table)[] = [];
  let firstBlockOnPage = true;

  const addPageBreak = (): boolean => {
    const breakBefore = firstBlockOnPage && children.length > 0;
    firstBlockOnPage = false;
    return breakBefore;
  };

  for (const page of pdf.pages) {
    firstBlockOnPage = true;

    if (renderedScans.has(page.number)) {
      const scan = renderedScans.get(page.number)!;
      const prepared = await shrinkImage(scan, 1300, 1800);
      const fit = Math.min(
        contentWidthPx / prepared.width,
        contentHeightPx / prepared.height,
        1,
      );
      const width = Math.max(1, Math.round(prepared.width * fit));
      const height = Math.max(1, Math.round(prepared.height * fit));
      children.push(
        new Paragraph({
          pageBreakBefore: addPageBreak(),
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: "png",
              data: prepared.data,
              transformation: { width, height },
            }),
          ],
        }),
      );
      continue;
    }

    const consumed = new Set<number>();
    const tableBlocks: Block[] = [];
    for (const table of tablesByPage.get(page.number) ?? []) {
      const rowYs = table.rows.map((row) => row.y);
      page.lines.forEach((line, index) => {
        if (rowYs.some((y) => Math.abs(line.y - y) <= 2.5)) consumed.add(index);
      });
      tableBlocks.push({
        kind: "table",
        top: page.height - Math.max(...rowYs),
        left: 0,
        table,
      });
    }

    const blocks: Block[] = page.lines
      .filter((line, index) => line.text.trim().length > 0 && !consumed.has(index))
      .map((line) => ({
        kind: "text" as const,
        top: page.height - line.y,
        left: line.x,
        line,
      }));
    blocks.push(...tableBlocks);

    if (includeImages) {
      for (const image of imagesByPage.get(page.number) ?? []) {
        if (image.areaRatio > 0.75) continue;
        if (image.areaRatio < 0.0015 && image.displayWidth < 24) continue;
        blocks.push({ kind: "image", top: image.top, left: image.left, image });
      }
    }
    blocks.sort((a, b) => a.top - b.top || a.left - b.left);

    if (blocks.length === 0) {
      children.push(new Paragraph({ pageBreakBefore: addPageBreak(), text: "" }));
      continue;
    }

    for (const block of blocks) {
      if (block.kind === "text") {
        const line = block.line;
        const isHeading = line.fontSize >= headingThreshold && line.text.length < 120;
        const size = Math.max(14, Math.min(48, Math.round(line.fontSize * 2)));
        const rtl = RTL_TEXT.test(line.text);
        children.push(
          new Paragraph({
            pageBreakBefore: addPageBreak(),
            heading: isHeading ? HeadingLevel.HEADING_2 : undefined,
            bidirectional: rtl,
            alignment: RTL_TEXT.test(line.text) ? AlignmentType.RIGHT : AlignmentType.LEFT,
            spacing: { after: isHeading ? 120 : 20, line: 264 },
            children: isHeading
              ? undefined
              : [new TextRun({ text: line.text, size })],
          }),
        );
      } else if (block.kind === "table") {
        const table = block.table;
        const rows = table.rows.map(
          (row) =>
            new TableRow({
              children: row.cells.map(
                (cell) =>
                  new TableCell({
                    children: [
                      new Paragraph({
                        bidirectional: RTL_TEXT.test(cell.text),
                        alignment: RTL_TEXT.test(cell.text)
                          ? AlignmentType.RIGHT
                          : AlignmentType.LEFT,
                        spacing: { after: 20 },
                        children: [new TextRun({ text: cell.text, size: 20 })],
                      }),
                    ],
                  }),
              ),
            }),
        );
        if (addPageBreak()) {
          children.push(new Paragraph({ pageBreakBefore: true, text: "" }));
        }
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        );
      } else {
        const image = block.image;
        const prepared = await shrinkImage(image.data);
        const targetWidth = Math.min(contentWidthPx, image.displayWidth * (96 / 72));
        const ratio = prepared.height / prepared.width;
        let width = Math.max(1, Math.round(targetWidth));
        let height = Math.max(1, Math.round(width * ratio));
        if (height > contentHeightPx * 0.75) {
          height = Math.round(contentHeightPx * 0.75);
          width = Math.max(1, Math.round(height / ratio));
        }
        const fraction = image.left / pageWidthPt;
        const alignment =
          fraction < 0.22
            ? AlignmentType.LEFT
            : fraction > 0.55
              ? AlignmentType.RIGHT
              : AlignmentType.CENTER;
        children.push(
          new Paragraph({
            pageBreakBefore: addPageBreak(),
            alignment,
            spacing: { after: 80 },
            children: [
              new ImageRun({
                type: "png",
                data: prepared.data,
                transformation: { width, height },
              }),
            ],
          }),
        );
      }
    }
  }

  if (children.length === 0) children.push(new Paragraph({ text: "" }));

  const doc = new Document({
    creator: "DOCNYX",
    title: pdf.info?.Title ? String(pdf.info.Title) : "Converted document",
    sections: [
      {
        properties: {
          page: {
            size: {
              width: Math.round(pageWidthPt * 20),
              height: Math.round(pageHeightPt * 20),
              orientation: pageWidthPt > pageHeightPt ? "landscape" : "portrait",
            },
            margin: {
              top: Math.round(marginPt * 20),
              right: Math.round(marginPt * 20),
              bottom: Math.round(marginPt * 20),
              left: Math.round(marginPt * 20),
            },
          },
        },
        children,
      },
    ],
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
