import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  Packer,
  Paragraph,
  Tab,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  UnderlineType,
  VerticalPositionRelativeFrom,
  WidthType,
} from "docx";
import type { ExtractedLine, ExtractedPage, ExtractedPdf } from "./extract";
import { extractPdfImages, type PdfImage } from "./images";
import { renderPdfPages } from "./render";
import { detectTables, type DetectedTable } from "./tables";

const RTL_TEXT = /[\u0591-\u07ff\u0860-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const SERIF_FONT = "Times New Roman";
const SANS_FONT = "Calibri";
const ARABIC_FONT = "Arial";

function hasUsefulText(page: ExtractedPage): boolean {
  return (page.text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 20;
}

const ptToTwip = (value: number) => Math.round(value * 20);
const ptToPx = (value: number) => value * (96 / 72);
const ptToEmu = (value: number) => Math.round(value * 12700);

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

type Align = "left" | "center" | "right" | "justify";

function isCenteredLine(line: ExtractedLine, pageWidth: number): boolean {
  const center = line.x + line.width / 2;
  return (
    line.width <= pageWidth * 0.75 &&
    Math.abs(center - pageWidth / 2) <= Math.max(8, pageWidth * 0.035)
  );
}

function alignmentFor(lines: ExtractedLine[], pageWidth: number): Align {
  if (lines.length === 0) return "left";
  if (lines.length === 1 && isCenteredLine(lines[0], pageWidth)) return "center";
  if (lines.every((line) => line.rtl)) return "right";
  if (
    lines.some(
      (line) => line.runs.some((run) => run.rtl) && line.runs.some((run) => !run.rtl),
    )
  ) {
    return "left";
  }

  const contentWidth = Math.max(...lines.map((line) => line.width));
  const full = lines.filter((line) => line.width >= contentWidth * 0.92);
  if (lines.length >= 2 && full.length >= Math.max(2, lines.length - 1)) {
    const leftEdges = lines.map((line) => line.x);
    const spread = Math.max(...leftEdges) - Math.min(...leftEdges);
    if (spread <= Math.max(6, contentWidth * 0.03)) return "justify";
  }
  return "left";
}

function runFont(fontFamily: string | undefined, rtl: boolean): string {
  if (rtl) return ARABIC_FONT;
  return fontFamily === "serif" ? SERIF_FONT : SANS_FONT;
}

function buildRuns(line: ExtractedLine): TextRun[] {
  const runs: TextRun[] = [];
  let sawLtr = false;
  let insertedTab = false;
  for (const run of line.runs) {
    if (!run.text) continue;
    if (run.rtl && sawLtr && !insertedTab) {
      runs.push(new TextRun({ children: [new Tab()] }));
      insertedTab = true;
    }
    if (!run.rtl && run.text.trim().length > 0) sawLtr = true;
    runs.push(
      new TextRun({
        text: run.text,
        bold: run.bold || undefined,
        italics: run.italic || undefined,
        underline: line.underline ? { type: UnderlineType.SINGLE } : undefined,
        color: run.color,
        size: Math.max(2, Math.round((run.fontSize || line.fontSize) * 2)),
        superScript: run.superscript || undefined,
        subScript: run.subscript || undefined,
        rightToLeft: run.rtl || undefined,
        font: run.rtl
          ? { name: ARABIC_FONT, hAnsi: ARABIC_FONT, cs: ARABIC_FONT }
          : { name: runFont(run.fontFamily, false) },
      }),
    );
  }
  if (runs.length === 0) {
    runs.push(new TextRun({ text: line.text, size: Math.max(2, Math.round(line.fontSize * 2)) }));
  }
  return runs;
}

function isContinuation(previous: ExtractedLine, current: ExtractedLine): boolean {
  const gap = previous.y - current.y;
  if (gap <= 0) return false;
  const size = Math.max(previous.fontSize, current.fontSize);
  if (gap > size * 1.62) return false;
  if (Math.abs(previous.fontSize - current.fontSize) > 1.5) return false;
  if (previous.underline || current.underline) return false;
  if (previous.rtl !== current.rtl) return false;
  return true;
}

type TableBlock = { kind: "table"; y: number; table: DetectedTable };
type TextBlock = { kind: "text"; y: number; line: ExtractedLine };
type Block = TextBlock | TableBlock;

const BORDERLESS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const BORDERED = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
};

function tableElement(table: DetectedTable): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: table.bordered ? BORDERED : BORDERLESS,
    rows: table.rows.map(
      (row) =>
        new TableRow({
          children: row.cells.map((cell) => {
            const rtl = RTL_TEXT.test(cell.text);
            return new TableCell({
              children: [
                new Paragraph({
                  bidirectional: rtl || undefined,
                  alignment: rtl ? AlignmentType.START : AlignmentType.START,
                  spacing: { after: 20 },
                  children: [
                    new TextRun({
                      text: cell.text,
                      size: 20,
                      rightToLeft: rtl || undefined,
                      font: rtl
                        ? { name: ARABIC_FONT, hAnsi: ARABIC_FONT, cs: ARABIC_FONT }
                        : undefined,
                    }),
                  ],
                }),
              ],
            });
          }),
        }),
    ),
  });
}

/**
 * Rebuild a Word document that keeps the PDF's content: styled editable text
 * (bold, italic, colour, underline, superscript), reconstructed paragraphs with
 * their alignment, real Word tables, and anchored images at their measured page
 * positions. Scanned pages without a text layer become full-page images.
 */
export async function pdfToDocx(
  pdf: ExtractedPdf,
  options: { data?: Uint8Array; includeImages?: boolean } = {},
): Promise<Uint8Array> {
  const includeImages = options.includeImages !== false;
  const first = pdf.pages[0];
  const pageWidthPt = first?.width ?? 595;
  const pageHeightPt = first?.height ?? 842;

  const margins = (() => {
    const lefts = pdf.pages.flatMap((page) => page.lines.map((line) => line.x));
    const rights = pdf.pages.flatMap((page) => page.lines.map((line) => line.x + line.width));
    const left = lefts.length ? Math.min(...lefts) : 54;
    const right = rights.length ? pageWidthPt - Math.max(...rights) : 54;
    const clamp = (value: number) => Math.max(18, Math.min(90, value));
    return { left: clamp(left), right: clamp(right) };
  })();
  const marginPt = Math.min(margins.left, margins.right);
  const contentWidthPt = pageWidthPt - marginPt * 2;
  const contentWidthTwip = ptToTwip(contentWidthPt);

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

  const tablesByPage = new Map<number, DetectedTable[]>();
  for (const table of detectTables(pdf.pages)) {
    const list = tablesByPage.get(table.page) ?? [];
    list.push(table);
    tablesByPage.set(table.page, list);
  }

  const children: (Paragraph | Table)[] = [];
  let firstBlockOnPage = true;

  for (const page of pdf.pages) {
    firstBlockOnPage = true;
    const breakFor = () => {
      const value = firstBlockOnPage && children.length > 0;
      firstBlockOnPage = false;
      return value;
    };

    if (renderedScans.has(page.number)) {
      const scan = renderedScans.get(page.number)!;
      const prepared = await shrinkImage(scan, 1300, 1800);
      const fit = Math.min(1, ptToPx(contentWidthPt) / prepared.width);
      children.push(
        new Paragraph({
          pageBreakBefore: breakFor(),
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: "png",
              data: prepared.data,
              transformation: {
                width: Math.max(1, Math.round(prepared.width * fit)),
                height: Math.max(1, Math.round(prepared.height * fit)),
              },
            }),
          ],
        }),
      );
      continue;
    }

    const consumed = new Set<number>();
    const tableBlocks: TableBlock[] = [];
    for (const table of tablesByPage.get(page.number) ?? []) {
      const rowYs = table.rows.map((row) => row.y);
      page.lines.forEach((line, index) => {
        if (rowYs.some((y) => Math.abs(line.y - y) <= 3)) consumed.add(index);
      });
      tableBlocks.push({
        kind: "table",
        y: Math.max(...rowYs),
        table,
      });
    }

    const blocks: Block[] = [
      ...page.lines
        .filter((line, index) => line.text.trim().length > 0 && !consumed.has(index))
        .map((line) => ({ kind: "text" as const, y: line.y, line })),
      ...tableBlocks,
    ].sort((a, b) => b.y - a.y || a.kind.localeCompare(b.kind));

    const images = includeImages ? imagesByPage.get(page.number) ?? [] : [];
    let firstParagraphOnPage = true;

    let pending: ExtractedLine[] = [];
    let nextY: number | null = null;

    const flush = (nextTop: number | null) => {
      if (pending.length === 0) return;
      const lines = pending;
      pending = [];
      const last = lines[lines.length - 1];
      const gap = nextTop === null ? last.fontSize * 1.6 : last.y - nextTop;
      const after = Math.max(0, Math.min(720, ptToTwip(gap - last.fontSize * 1.25)));
      const alignment = alignmentFor(lines, pageWidthPt);
      const lineGaps: number[] = [];
      for (let i = 1; i < lines.length; i++) lineGaps.push(lines[i - 1].y - lines[i].y);
      lineGaps.sort((a, b) => a - b);
      const medianGap = lineGaps[Math.floor(lineGaps.length / 2)];
      const baseSize = Math.max(...lines.map((line) => line.fontSize));
      const lineValue = medianGap
        ? Math.max(200, Math.min(420, Math.round((medianGap / baseSize) * 240)))
        : 276;

      const runs: (TextRun | ImageRun)[] = [];
      if (firstParagraphOnPage && images.length > 0) {
        for (const image of images) {
          runs.push(new ImageRun({
            type: "png",
            data: image.data,
            transformation: {
              width: Math.max(1, Math.round(ptToPx(image.displayWidth))),
              height: Math.max(1, Math.round(ptToPx(image.displayHeight))),
            },
            floating: {
              horizontalPosition: {
                relative: HorizontalPositionRelativeFrom.PAGE,
                offset: ptToEmu(Math.max(0, image.left)),
              },
              verticalPosition: {
                relative: VerticalPositionRelativeFrom.PAGE,
                offset: ptToEmu(Math.max(0, image.top)),
              },
              behindDocument: true,
              allowOverlap: true,
              wrap: { type: TextWrappingType.NONE },
            },
          }));
        }
      }

      const joinWithBreaks = alignment !== "justify";
      lines.forEach((line, index) => {
        if (index > 0) {
          runs.push(
            joinWithBreaks
              ? new TextRun({ break: 1 })
              : new TextRun({ text: " ", size: Math.round(line.fontSize * 2) }),
          );
        }
        runs.push(...buildRuns(line));
      });

      const bilingual = lines.some(
        (line) => line.runs.some((run) => run.rtl) && line.runs.some((run) => !run.rtl),
      );
      children.push(
        new Paragraph({
          pageBreakBefore: firstParagraphOnPage ? breakFor() : undefined,
          bidirectional: lines.every((line) => line.rtl) || undefined,
          alignment: (() => {
            const bidi = lines.every((line) => line.rtl);
            if (alignment === "center") return AlignmentType.CENTER;
            if (alignment === "right") return bidi ? AlignmentType.START : AlignmentType.END;
            if (alignment === "justify") return AlignmentType.BOTH;
            return AlignmentType.START;
          })(),
          tabStops: bilingual
            ? [{ type: "right" as const, position: contentWidthTwip }]
            : undefined,
          spacing: {
            after,
            line: lineValue,
            lineRule: LineRuleType.AUTO,
          },
          children: runs.length > 0 ? runs : [new TextRun({ text: "" })],
        }),
      );
      firstParagraphOnPage = false;
    };

    for (const block of blocks) {
      if (block.kind === "table") {
        flush(block.y + 8);
        if (breakFor()) children.push(new Paragraph({ pageBreakBefore: true, text: "" }));
        children.push(tableElement(block.table));
        continue;
      }
      const line = block.line;
      if (pending.length > 0 && !isContinuation(pending[pending.length - 1], line)) {
        flush(line.y);
      }
      pending.push(line);
    }
    flush(null);

    if (pending.length === 0 && firstParagraphOnPage) {
      // Blank page: keep the page break and any floating images alive.
      const runs: ImageRun[] = images.map(
        (image) =>
          new ImageRun({
            type: "png",
            data: image.data,
            transformation: {
              width: Math.max(1, Math.round(ptToPx(image.displayWidth))),
              height: Math.max(1, Math.round(ptToPx(image.displayHeight))),
            },
            floating: {
              horizontalPosition: {
                relative: HorizontalPositionRelativeFrom.PAGE,
                offset: ptToEmu(Math.max(0, image.left)),
              },
              verticalPosition: {
                relative: VerticalPositionRelativeFrom.PAGE,
                offset: ptToEmu(Math.max(0, image.top)),
              },
              behindDocument: true,
              allowOverlap: true,
              wrap: { type: TextWrappingType.NONE },
            },
          }),
      );
      children.push(
        new Paragraph({
          pageBreakBefore: breakFor(),
          children: runs.length > 0 ? runs : [new TextRun({ text: "" })],
        }),
      );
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
              top: ptToTwip(Math.max(36, marginPt)),
              right: ptToTwip(Math.max(36, margins.right)),
              bottom: ptToTwip(Math.max(36, marginPt)),
              left: ptToTwip(Math.max(36, margins.left)),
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
