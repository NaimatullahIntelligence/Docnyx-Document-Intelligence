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
import { openPdf, type ExtractedLine, type ExtractedPage, type ExtractedPdf } from "./extract";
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

type Rule = { x0: number; y0: number; x1: number; y1: number; color?: string };

/**
 * The letterhead's thin green rules are not underlines, so they are emitted as
 * a paragraph border at the measured position and colour instead.
 */
function dividerBorder(
  page: ExtractedPage,
  lines: ExtractedLine[],
  pageWidth: number,
): { top?: object; bottom?: object } | undefined {
  const rules = ((page.thinRects ?? []) as Rule[]).filter(
    (rule) => rule.x1 - rule.x0 >= pageWidth * 0.7 && Math.abs(rule.y1 - rule.y0) <= 3,
  );
  if (rules.length === 0) return undefined;
  const topY = Math.max(...lines.map((line) => line.y));
  const bottomY = Math.min(...lines.map((line) => line.y));
  const left = Math.min(...lines.map((line) => line.x));
  const right = Math.max(...lines.map((line) => line.x + line.width));

  for (const rule of rules) {
    if (rule.x1 < left - 4 || rule.x0 > right + 4) continue;
    const color = rule.color ?? "000000";
    // Rule sits just below this paragraph.
    if (bottomY - rule.y1 >= -1.5 && bottomY - rule.y1 <= 12) {
      return { bottom: { style: BorderStyle.SINGLE, size: 8, color, space: 1 } };
    }
    // Rule sits just above this paragraph (footer divider).
    if (rule.y0 - topY >= -1.5 && rule.y0 - topY <= 16) {
      return { top: { style: BorderStyle.SINGLE, size: 8, color, space: 1 } };
    }
  }
  return undefined;
}

/**
 * Read the real colour of wide letterhead rules from a rendered page. The
 * fill/stroke state tracked from the operator list can be stale when the rule
 * is painted inside a form, and a wrong rule colour is visible in Word.
 */
async function sampleRuleColors(data: Uint8Array, pages: ExtractedPage[]): Promise<void> {
  const targets = pages
    .map((page) => ({
      page,
      rules: ((page.thinRects ?? []) as Rule[]).filter(
        (rule) => rule.x1 - rule.x0 >= page.width * 0.7 && Math.abs(rule.y1 - rule.y0) <= 3,
      ),
    }))
    .filter((entry) => entry.rules.length > 0);
  if (targets.length === 0) return;

  const doc = await openPdf(data).catch(() => null);
  if (!doc) return;
  try {
    for (const { page, rules } of targets) {
      const pdfPage = await doc.getPage(page.number);
      const scale = 3;
      const viewport = pdfPage.getViewport({ scale });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      await pdfPage.render({ canvasContext: ctx, viewport } as never).promise;
      for (const rule of rules) {
        const x = Math.round((rule.x0 + rule.x1) * 0.5 * scale);
        const centerY = Math.round((page.height - (rule.y0 + rule.y1) * 0.5) * scale);
        let best = "000000";
        let bestScore = -1;
        for (let dy = -3; dy <= 3; dy++) {
          const y = Math.min(viewport.height - 1, Math.max(0, centerY + dy));
          const pixel = ctx.getImageData(Math.min(x, Math.floor(viewport.width) - 1), y, 1, 1).data;
          const score = 765 - (pixel[0] + pixel[1] + pixel[2]);
          if (score > bestScore) {
            bestScore = score;
            best = [pixel[0], pixel[1], pixel[2]]
              .map((value) => value.toString(16).padStart(2, "0"))
              .join("");
          }
        }
        rule.color = best;
      }
      pdfPage.cleanup();
    }
  } finally {
    await doc.cleanup().catch(() => {});
  }
}

function runFont(fontFamily: string | undefined, rtl: boolean): string {
  if (rtl) return ARABIC_FONT;
  return fontFamily === "serif" ? SERIF_FONT : SANS_FONT;
}

/**
 * Measure how wide a line will be with the fonts Word/LibreOffice actually
 * substitute. The source lines were authored for their original fonts; a wider
 * substitute (or a different Arabic face) makes a header wrap and pushes the
 * whole page over its budget. We keep a metric-compatible face per target font
 * (Carlito for Calibri, Liberation Serif for Times New Roman) so the estimate
 * matches the rendered result without needing the proprietary originals.
 */
const measureCanvas = createCanvas(8, 8);
const measureContext = measureCanvas.getContext("2d");
const METRIC_FONT: Record<string, string> = {
  Calibri: "Carlito",
  "Times New Roman": "Liberation Serif",
  Arial: "Arial",
};
let measureAvailable = true;

function measureRunsWidth(line: ExtractedLine, sizeScale = 1): number {
  if (!measureAvailable) return 0;
  let width = 0;
  try {
    for (const run of line.runs) {
      if (!run.text.trim()) continue;
      const size = Math.max(1, (run.fontSize || line.fontSize) * sizeScale);
      const family = METRIC_FONT[runFont(run.fontFamily, Boolean(run.rtl))] ?? runFont(run.fontFamily, Boolean(run.rtl));
      measureContext.font = `${run.bold ? "bold " : ""}${size}px "${family}"`;
      width += measureContext.measureText(run.text).width;
    }
  } catch {
    measureAvailable = false;
    return 0;
  }
  return width;
}

/**
 * Scale a line down (never below 92% of the source size) so it fits the
 * available text width and does not wrap. Returns 1 when it already fits or
 * when metrics are unavailable.
 */
function fitScale(line: ExtractedLine, availableWidthPt: number): number {
  const width = measureRunsWidth(line);
  if (!width || width <= availableWidthPt) return 1;
  return Math.min(1, Math.max(0.92, availableWidthPt / width));
}

function buildRuns(line: ExtractedLine, sizeScale = 1): TextRun[] {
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
        size: Math.max(2, Math.round((run.fontSize || line.fontSize) * sizeScale * 2)),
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
    runs.push(new TextRun({ text: line.text, size: Math.max(2, Math.round(line.fontSize * sizeScale * 2)) }));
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

function floatingImage(image: PdfImage): ImageRun {
  const role = image.role && image.role !== "figure" ? image.role : undefined;
  return new ImageRun({
    type: "png",
    data: image.data,
    altText: role
      ? {
          title: role,
          description: `${role} placed from the source page`,
          name: role,
        }
      : undefined,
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
  });
}

/**
 * Anchored images live in their own left-to-right paragraph on purpose. Word
 * and LibreOffice mirror page-relative horizontal offsets when the containing
 * paragraph is bidirectional, which flipped every letterhead image to the
 * wrong side of the page (logo overlapping the Arabic header, signature over
 * the printed name). A dedicated LTR paragraph keeps the offsets intact while
 * the text paragraphs stay bidirectional.
 */
function imageParagraph(images: PdfImage[], pageBreakBefore: boolean): Paragraph {
  return new Paragraph({
    pageBreakBefore: pageBreakBefore || undefined,
    spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
    children: [...images.map(floatingImage), new TextRun({ text: "", size: 2 })],
  });
}

type ParagraphSpec = {
  kind: "paragraph";
  lines: ExtractedLine[];
  alignment: Align;
  afterTwip: number;
  lineTwip: number;
  exact: boolean;
  baseSize: number;
  keepNext: boolean;
  indentTwip: number;
  availablePt: number;
  scales: number[];
  pageBreakBefore: boolean;
  border: object | undefined;
  bilingual: boolean;
  bidi: boolean;
};

type FlowItem =
  | ParagraphSpec
  | { kind: "raw"; node: Paragraph | Table; heightPt: number };

/** Natural height of one visual line in points for a paragraph spec. */
function naturalLineHeight(spec: ParagraphSpec): number {
  if (spec.exact) return Math.max(spec.baseSize, spec.lineTwip / 20);
  return Math.max(spec.baseSize, (spec.lineTwip / 240) * 1.2 * spec.baseSize);
}

/** Height of the minimum (fully compressed) line in points. */
function minimumLineHeight(spec: ParagraphSpec): number {
  return spec.exact ? spec.baseSize : 1.2 * spec.baseSize;
}

function paragraphHeight(spec: ParagraphSpec, afterScale: number, lineScale: number): number {
  const natural = naturalLineHeight(spec);
  const min = Math.min(natural, minimumLineHeight(spec));
  const lineHeight = min + (natural - min) * lineScale;
  let visualLines = 0;
  spec.lines.forEach((line, index) => {
    const width = measureRunsWidth(line, spec.scales[index] ?? 1);
    const available = spec.availablePt;
    visualLines += width > 0 && width > available ? Math.max(1, Math.ceil(width / available)) : 1;
  });
  return visualLines * lineHeight + (spec.afterTwip / 20) * afterScale;
}

/**
 * Fit each reconstructed page to the usable height of the Word page. The main
 * failure mode is a longer letter whose reflowed content (wrapped source lines,
 * accumulated block spacing) exceeds one page and spills the footer onto a
 * second page. Spacing is compressed first (never below 40% of the measured
 * value), then line height toward single spacing; font size is left to the
 * width fit so headers never shrink twice.
 */
function fitPage(flow: FlowItem[], usableHeightPt: number): { afterScale: number; lineScale: number } {
  const paragraphs = flow.filter((item): item is ParagraphSpec => item.kind === "paragraph");
  if (paragraphs.length === 0) return { afterScale: 1, lineScale: 1 };
  if (process.env.DISABLE_FIT === "1") return { afterScale: 1, lineScale: 1 };
  const total = (afterScale: number, lineScale: number) =>
    flow.reduce(
      (sum, item) =>
        sum + (item.kind === "paragraph" ? paragraphHeight(item, afterScale, lineScale) : item.heightPt),
      0,
    );
  if (process.env.DEBUG_FIT) {
    console.error(
      `[fit] estimated ${total(1, 1).toFixed(1)}pt vs usable ${usableHeightPt.toFixed(1)}pt, floor ${total(0.4, 0).toFixed(1)}pt`,
    );
  }
  // Safety margin: renderers substitute fonts with slightly taller metrics
  // than the estimate (LibreOffice vs Word), which used to spill the footer
  // onto page 2 even when the estimate fit exactly. Fit to 94% of the usable
  // height so a one-page letter stays one page in both renderers.
  const targetHeightPt = usableHeightPt * 0.94;
  if (total(1, 1) <= targetHeightPt + 0.5) return { afterScale: 1, lineScale: 1 };

  let afterScale = 1;
  for (let candidate = 1; candidate >= 0.4; candidate -= 0.05) {
    afterScale = candidate;
    if (total(candidate, 1) <= targetHeightPt + 0.5) return { afterScale, lineScale: 1 };
  }
  afterScale = 0.4;
  for (let candidate = 1; candidate >= 0; candidate -= 0.05) {
    if (total(afterScale, candidate) <= targetHeightPt + 0.5) {
      return { afterScale, lineScale: candidate };
    }
  }
  return { afterScale, lineScale: 0 };
}

function materializeParagraph(spec: ParagraphSpec, afterScale: number, lineScale: number): Paragraph {
  let lineValue: number;
  let lineRule: (typeof LineRuleType)[keyof typeof LineRuleType];
  if (spec.exact) {
    const natural = naturalLineHeight(spec);
    const min = Math.min(natural, minimumLineHeight(spec));
    const fitted = min + (natural - min) * lineScale;
    lineValue = Math.max(1, Math.round(fitted * 20));
    lineRule = LineRuleType.EXACT;
  } else {
    const minMultiplier = 240;
    lineValue = Math.max(minMultiplier, Math.round(minMultiplier + (spec.lineTwip - minMultiplier) * lineScale));
    lineRule = LineRuleType.AUTO;
  }

  const runs: TextRun[] = [];
  const joinWithBreaks = spec.alignment !== "justify";
  spec.lines.forEach((line, index) => {
    const scale = spec.scales[index] ?? 1;
    if (index > 0) {
      runs.push(
        joinWithBreaks
          ? new TextRun({ break: 1 })
          : new TextRun({ text: " ", size: Math.round(line.fontSize * scale * 2) }),
      );
    }
    runs.push(...buildRuns(line, scale));
  });

  return new Paragraph({
    pageBreakBefore: spec.pageBreakBefore || undefined,
    bidirectional: spec.bidi || undefined,
    keepNext: spec.keepNext || undefined,
    border: spec.border as never,
    alignment: (() => {
      if (spec.alignment === "center") return AlignmentType.CENTER;
      if (spec.alignment === "right") return spec.bidi ? AlignmentType.START : AlignmentType.END;
      if (spec.alignment === "justify") return AlignmentType.BOTH;
      return AlignmentType.START;
    })(),
    indent: spec.indentTwip > 0 ? { left: spec.indentTwip } : undefined,
    tabStops: spec.bilingual
      ? [{ type: "right" as const, position: ptToTwip(spec.availablePt) }]
      : undefined,
    spacing: {
      after: Math.max(0, Math.round(spec.afterTwip * afterScale)),
      line: lineValue,
      lineRule,
    },
    children: runs.length > 0 ? runs : [new TextRun({ text: "" })],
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
  const topMarginPt = Math.max(36, marginPt);
  const bottomMarginPt = Math.max(24, Math.min(36, marginPt));
  const textWidthPt =
    pageWidthPt - Math.max(36, margins.left) - Math.max(36, margins.right);
  const usableHeightPt = pageHeightPt - topMarginPt - bottomMarginPt;

  if (options.data) await sampleRuleColors(options.data, pdf.pages).catch(() => undefined);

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

  for (const page of pdf.pages) {
    let breakAvailable = children.length > 0;
    const takeBreak = () => {
      if (!breakAvailable) return false;
      breakAvailable = false;
      return true;
    };

    if (renderedScans.has(page.number)) {
      const scan = renderedScans.get(page.number)!;
      const prepared = await shrinkImage(scan, 1300, 1800);
      const fit = Math.min(1, ptToPx(textWidthPt) / prepared.width);
      children.push(
        new Paragraph({
          pageBreakBefore: takeBreak() || undefined,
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
    const rightEdgePt = pageWidthPt - Math.max(36, margins.right);
    // Reserve the logo's horizontal extent so a right-aligned Arabic header can
    // never start over it, even when a wider substitute font is used.
    let logoRightPt = 0;
    for (const image of images) {
      if (image.top <= pageHeightPt * 0.22 && image.left < pageWidthPt * 0.5) {
        logoRightPt = Math.max(logoRightPt, image.left + image.displayWidth);
      }
    }
    const headerWidthPt = Math.max(
      60,
      rightEdgePt - Math.max(Math.max(36, margins.left), logoRightPt > 0 ? logoRightPt + 6 : 0),
    );

    const flow: FlowItem[] = [];

    // Emit page-anchored images first, in a non-bidirectional paragraph, so
    // their page-relative offsets are honoured instead of mirrored.
    if (images.length > 0) {
      flow.push({ kind: "raw", node: imageParagraph(images, takeBreak()), heightPt: 2 });
    }

    let pending: ExtractedLine[] = [];
    let firstFlush = true;

    const flush = (nextTop: number | null) => {
      if (pending.length === 0) return;
      const lines = pending;
      pending = [];
      const last = lines[lines.length - 1];
      const gap = nextTop === null ? last.fontSize * 1.6 : last.y - nextTop;
      // Large gaps (header to body, company name to signature block, body to
      // footer) are real layout and must not be clamped to a small value, or
      // the whole lower page drifts upward and page-anchored images collide
      // with the reflowed text.
      const after = Math.max(0, Math.min(2400, ptToTwip(gap - last.fontSize * 1.25)));
      const alignment = alignmentFor(lines, pageWidthPt);
      const lineGaps: number[] = [];
      for (let i = 1; i < lines.length; i++) lineGaps.push(lines[i - 1].y - lines[i].y);
      lineGaps.sort((a, b) => a - b);
      const medianGap = lineGaps[Math.floor(lineGaps.length / 2)];
      const baseSize = Math.max(...lines.map((line) => line.fontSize));
      const minSize = Math.min(...lines.map((line) => line.fontSize));
      // Use the measured baseline pitch as an exact line height when the
      // paragraph is single-size; auto spacing multiplies by the font's natural
      // leading and drifts the page downward over many lines.
      const uniformSize = baseSize - minSize < 1;
      const exactLine =
        uniformSize && medianGap !== undefined && medianGap >= 6 && medianGap <= 32;
      const lineValue = exactLine
        ? ptToTwip(medianGap)
        : medianGap
          ? Math.max(200, Math.min(420, Math.round((medianGap / baseSize) * 240)))
          : 276;

      // Fit each source line's width so a wider substitute font does not wrap
      // it (a wrapped header both breaks the letterhead and overflows the page).
      // Header lines also reserve their measured left indent so an English
      // company name stays clear of the logo, exactly as in the source.
      const leftMarginPt = Math.max(36, margins.left);
      const singleHeader = lines.length === 1 && lines[0].y >= pageHeightPt * 0.85;
      const rtlHeader = singleHeader && Boolean(lines[0].rtl);
      const indentTwip =
        singleHeader && !rtlHeader && lines[0].x - leftMarginPt > 4
          ? ptToTwip(lines[0].x - leftMarginPt)
          : 0;
      const ltrHeaderAvailable = Math.max(60, textWidthPt - indentTwip / 20);
      const availableFor = (line: ExtractedLine, rtl: boolean) =>
        line.y >= pageHeightPt * 0.85
          ? rtl
            ? headerWidthPt
            : ltrHeaderAvailable
          : textWidthPt;
      const scales = lines.map((line) => fitScale(line, availableFor(line, Boolean(line.rtl))));
      const availablePt = singleHeader
        ? rtlHeader
          ? headerWidthPt
          : ltrHeaderAvailable
        : textWidthPt;

      const bilingual = lines.some(
        (line) => line.runs.some((run) => run.rtl) && line.runs.some((run) => !run.rtl),
      );
      // Keep the sign-off block (company line, name, title) and the footer
      // together so page-fit compression or a reflow cannot split them.
      const lowestY = Math.min(...lines.map((line) => line.y));
      const joined = lines.map((line) => line.text).join(" ");
      const signoffText =
        /for and on behalf of|sincerely|project manager|general manager/i.test(joined) ||
        /^_{3,}$/.test(lines[0].text.trim());
      // Keep only the short sign-off/footer lines together; never pin a long
      // body paragraph to the next block, or it jumps wholesale to page two.
      const keepNext = lines.length <= 2 && (lowestY < pageHeightPt * 0.3 || signoffText);

      flow.push({
        kind: "paragraph",
        lines,
        alignment,
        afterTwip: after,
        lineTwip: lineValue,
        exact: exactLine,
        baseSize,
        keepNext,
        indentTwip,
        availablePt,
        scales,
        pageBreakBefore: firstFlush ? takeBreak() : false,
        border: dividerBorder(page, lines, pageWidthPt),
        bilingual,
        bidi: lines.every((line) => line.rtl),
      });
      firstFlush = false;
    };

    for (const block of blocks) {
      if (block.kind === "table") {
        flush(block.y + 8);
        if (takeBreak()) {
          flow.push({ kind: "raw", node: new Paragraph({ pageBreakBefore: true, text: "" }), heightPt: 0 });
        }
        const rowYs = block.table.rows.map((row) => row.y);
        const heightPt = Math.max(...rowYs) - Math.min(...rowYs) + 24;
        flow.push({ kind: "raw", node: tableElement(block.table), heightPt });
        continue;
      }
      const line = block.line;
      if (pending.length > 0 && !isContinuation(pending[pending.length - 1], line)) {
        flush(line.y);
      }
      pending.push(line);
    }
    flush(null);

    if (flow.length === 0) {
      // Blank page: keep the page break and any floating images alive.
      const runs: ImageRun[] = images.map(floatingImage);
      flow.push({
        kind: "raw",
        node: new Paragraph({
          pageBreakBefore: takeBreak() || undefined,
          children: runs.length > 0 ? runs : [new TextRun({ text: "" })],
        }),
        heightPt: 0,
      });
    }

    const { afterScale, lineScale } = fitPage(flow, usableHeightPt);
    for (const item of flow) {
      children.push(
        item.kind === "paragraph" ? materializeParagraph(item, afterScale, lineScale) : item.node,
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
              top: ptToTwip(topMarginPt),
              right: ptToTwip(Math.max(36, margins.right)),
              // The footer often sits inside the measured side margin; keep a
              // slimmer bottom margin so it stays on page one instead of being
              // pushed onto a second page.
              bottom: ptToTwip(bottomMarginPt),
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
