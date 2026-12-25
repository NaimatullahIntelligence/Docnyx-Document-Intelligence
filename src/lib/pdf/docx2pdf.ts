import { readFileSync } from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import mammoth from "mammoth";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56;
const BODY_WIDTH = A4[0] - MARGIN * 2;

type StyledRun = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  sup?: boolean;
  sub?: boolean;
};

type ImageRun = { image: { data: Uint8Array; type: "png" | "jpg" } };
type Run = StyledRun | ImageRun;

type TableCell = { runs: Run[]; colspan: number };
type TableRow = { cells: TableCell[]; header: boolean };

type Variant = "body" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "quote";

type Block =
  | { kind: "text"; runs: StyledRun[]; variant: Variant; marker?: string }
  | { kind: "image"; data: Uint8Array; type: "png" | "jpg" }
  | { kind: "table"; rows: TableRow[] };

type Token = { type: "open" | "close" | "text"; name?: string; attrs?: string; text?: string };

const VOID_TAGS = new Set(["img", "br", "hr"]);
const STYLE_TAGS = new Set(["strong", "b", "em", "i", "u", "sup", "sub", "span", "a", "code"]);
const HEADINGS: Record<string, Variant> = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
  h5: "h5",
  h6: "h6",
};

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function tokenize(html: string): Token[] {
  const tokens: Token[] = [];
  const pattern = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*?)(\/?)>/g;
  let last = 0;
  let match: RegExpExecArray | null;

  const pushText = (raw: string) => {
    const text = decodeEntities(raw);
    if (text.trim()) tokens.push({ type: "text", text });
  };

  while ((match = pattern.exec(html))) {
    if (match.index > last) pushText(html.slice(last, match.index));
    const [, closing, rawName, attrs] = match;
    const name = rawName.toLowerCase();
    if (closing) tokens.push({ type: "close", name });
    else tokens.push({ type: "open", name, attrs });
    last = pattern.lastIndex;
  }
  if (last < html.length) pushText(html.slice(last));
  return tokens;
}

function findMatching(tokens: Token[], start: number): number {
  const name = tokens[start].name;
  let depth = 0;
  for (let index = start; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.name !== name) continue;
    if (token.type === "open" && !VOID_TAGS.has(name!)) depth += 1;
    else if (token.type === "close") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return tokens.length;
}

function imageFromToken(token: Token): ImageRun | null {
  const src = /src="([^"]+)"/.exec(token.attrs ?? "")?.[1];
  if (!src) return null;
  const dataUrl = /^data:(image\/(png|jpeg|jpg));base64,(.+)$/i.exec(src);
  if (!dataUrl) return null;
  const type = dataUrl[2].toLowerCase() === "png" ? "png" : "jpg";
  return { image: { type, data: new Uint8Array(Buffer.from(dataUrl[3], "base64")) } };
}

function parseInline(tokens: Token[]): Run[] {
  const runs: Run[] = [];
  const stack: Omit<StyledRun, "text">[] = [{}];
  let pendingSpace = false;

  const pushText = (raw: string) => {
    const text = raw.replace(/\s+/g, " ");
    if (!text) return;
    if (/^ /.test(text)) pendingSpace = true;
    const trimmed = text.replace(/^ /, "").replace(/ $/, "");
    if (!trimmed) {
      if (text.endsWith(" ")) pendingSpace = true;
      return;
    }
    const style = stack[stack.length - 1];
    const prefix = pendingSpace && runs.length > 0 ? " " : "";
    pendingSpace = false;
    runs.push({ text: `${prefix}${trimmed}`, ...style });
    if (text.endsWith(" ")) pendingSpace = true;
  };

  for (const token of tokens) {
    if (token.type === "text") {
      pushText(token.text ?? "");
      continue;
    }
    if (token.type === "open") {
      const name = token.name!;
      if (name === "br") {
        runs.push({ text: "\n" });
        pendingSpace = false;
      } else if (name === "img") {
        const image = imageFromToken(token);
        if (image) runs.push(image);
      } else if (name === "strong" || name === "b" || name === "em" || name === "i" || name === "u" || name === "sup" || name === "sub") {
        stack.push({
          ...stack[stack.length - 1],
          bold: name === "strong" || name === "b" ? true : stack[stack.length - 1].bold,
          italic: name === "em" || name === "i" ? true : stack[stack.length - 1].italic,
          underline: name === "u" ? true : stack[stack.length - 1].underline,
          sup: name === "sup" ? true : stack[stack.length - 1].sup,
          sub: name === "sub" ? true : stack[stack.length - 1].sub,
        });
      } else if (STYLE_TAGS.has(name)) {
        stack.push({ ...stack[stack.length - 1] });
      }
      continue;
    }
    if (token.type === "close" && STYLE_TAGS.has(token.name!) && stack.length > 1) {
      stack.pop();
    }
  }

  return runs;
}

function isImageRun(run: Run): run is ImageRun {
  return "image" in run;
}

function splitImages(runs: Run[]): { text: StyledRun[]; image: ImageRun | null } {
  // A paragraph that contains an image is split out; images are drawn full width.
  const image = runs.find(isImageRun) ?? null;
  const text = runs.filter((run): run is StyledRun => !isImageRun(run));
  return { text, image };
}

function parseTable(tokens: Token[]): TableRow[] {
  const rows: TableRow[] = [];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== "open" || token.name !== "tr") continue;
    const end = findMatching(tokens, index);
    const rowTokens = tokens.slice(index + 1, end);
    const cells: TableCell[] = [];
    let header = false;

    for (let cellIndex = 0; cellIndex < rowTokens.length; cellIndex++) {
      const cell = rowTokens[cellIndex];
      if (cell.type !== "open" || (cell.name !== "td" && cell.name !== "th")) continue;
      const cellEnd = findMatching(rowTokens, cellIndex);
      const colspan = Number(/colspan="?(\d+)"?/.exec(cell.attrs ?? "")?.[1] ?? "1") || 1;
      if (cell.name === "th") header = true;
      cells.push({ runs: parseInline(rowTokens.slice(cellIndex + 1, cellEnd)), colspan });
      cellIndex = cellEnd;
    }

    if (cells.length > 0) rows.push({ cells, header });
    index = end;
  }
  return rows;
}

function expandParagraph(runs: Run[], variant: Variant, blocks: Block[], marker?: string): void {
  const { text, image } = splitImages(runs);
  if (text.some((run) => run.text.trim().length > 0)) {
    blocks.push({ kind: "text", runs: text, variant, marker });
  }
  if (image) blocks.push({ kind: "image", ...image.image });
}

function parseList(tokens: Token[], ordered: boolean, blocks: Block[]): void {
  let ordinal = 1;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== "open" || token.name !== "li") continue;
    const end = findMatching(tokens, index);
    const runs = parseInline(tokens.slice(index + 1, end));
    expandParagraph(runs, "body", blocks, ordered ? `${ordinal}.` : "•");
    ordinal += 1;
    index = end;
  }
}

function parseBlocks(html: string): Block[] {
  const tokens = tokenize(html);
  const blocks: Block[] = [];

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== "open") continue;

    if (token.name === "img") {
      const image = imageFromToken(token);
      if (image) blocks.push({ kind: "image", ...image.image });
      continue;
    }

    if (token.name === "ul" || token.name === "ol") {
      const end = findMatching(tokens, index);
      parseList(tokens.slice(index + 1, end), token.name === "ol", blocks);
      index = end;
      continue;
    }

    if (token.name === "table") {
      const end = findMatching(tokens, index);
      const rows = parseTable(tokens.slice(index + 1, end));
      if (rows.length > 0) blocks.push({ kind: "table", rows });
      index = end;
      continue;
    }

    if (token.name && (HEADINGS[token.name] || token.name === "p" || token.name === "blockquote")) {
      const end = findMatching(tokens, index);
      const runs = parseInline(tokens.slice(index + 1, end));
      const variant: Variant = HEADINGS[token.name ?? ""] ?? (token.name === "blockquote" ? "quote" : "body");
      expandParagraph(runs, variant, blocks);
      index = end;
    }
  }

  return blocks;
}

type Segment = { text: string; font: PDFFont; size: number; underline?: boolean };
type LaidLine = { segments: Segment[]; width: number; rtl: boolean; size: number };

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;

function hasArabic(text: string): boolean {
  return ARABIC.test(text);
}

class Fonts {
  normal!: PDFFont;
  bold!: PDFFont;
  italic!: PDFFont;
  boldItalic!: PDFFont;
  dejavu!: PDFFont;

  constructor(private readonly doc: PDFDocument) {}

  async load(): Promise<void> {
    this.normal = await this.doc.embedFont(StandardFonts.Helvetica);
    this.bold = await this.doc.embedFont(StandardFonts.HelveticaBold);
    this.italic = await this.doc.embedFont(StandardFonts.HelveticaOblique);
    this.boldItalic = await this.doc.embedFont(StandardFonts.HelveticaBoldOblique);
    const bytes = readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf"));
    this.dejavu = await this.doc.embedFont(bytes, { subset: true });
  }

  unicode(): PDFFont {
    return this.dejavu;
  }

  pick(run: StyledRun): PDFFont {
    // Standard fonts only cover Latin-1; fall back to the Unicode font otherwise.
    if (/[^\u0000-\u00ff]/.test(run.text)) return this.unicode();
    if (run.bold && run.italic) return this.boldItalic;
    if (run.bold) return this.bold;
    if (run.italic) return this.italic;
    return this.normal;
  }
}

function layoutRuns(runs: StyledRun[], maxWidth: number, baseSize: number, fonts: Fonts): LaidLine[] {
  const lines: LaidLine[] = [];
  let segments: Segment[] = [];
  let width = 0;
  let pendingSpace = false;
  let lineRtl = false;
  let lineSize = baseSize;

  const flush = () => {
    if (segments.length === 0) return;
    lines.push({ segments, width, rtl: lineRtl, size: lineSize });
    segments = [];
    width = 0;
    pendingSpace = false;
    lineRtl = false;
    lineSize = baseSize;
  };

  const append = (text: string, run: StyledRun, size: number, font: PDFFont) => {
    if (!text) return;
    const last = segments[segments.length - 1];
    if (last && last.font === font && last.size === size && last.underline === run.underline) {
      last.text += text;
    } else {
      segments.push({ text, font, size, underline: run.underline });
    }
    width += font.widthOfTextAtSize(text, size);
    if (hasArabic(text)) lineRtl = true;
    lineSize = Math.max(lineSize, size);
  };

  for (const run of runs) {
    if (run.text === "\n") {
      flush();
      continue;
    }
    if (/^\s*$/.test(run.text)) {
      if (segments.length > 0) pendingSpace = true;
      continue;
    }

    const size = run.sup || run.sub ? baseSize * 0.72 : baseSize;
    const font = fonts.pick(run);
    const words = run.text.split(/(\s+)/);

    for (const word of words) {
      if (!word) continue;
      if (/^\s+$/.test(word)) {
        if (segments.length > 0) pendingSpace = true;
        continue;
      }
      const prefix = pendingSpace && segments.length > 0 ? " " : "";
      const candidate = `${prefix}${word}`;
      const candidateWidth = font.widthOfTextAtSize(candidate, size);
      if (width + candidateWidth > maxWidth && segments.length > 0) {
        flush();
        append(word, run, size, font);
      } else {
        append(candidate, run, size, font);
      }
      pendingSpace = false;
    }
  }

  flush();
  return lines;
}

type ParagraphSpec = { size: number; lineHeight: number; bold?: boolean; before: number; after: number };

const SPECS: Record<Variant, ParagraphSpec> = {
  h1: { size: 22, lineHeight: 1.25, bold: true, before: 10, after: 8 },
  h2: { size: 17, lineHeight: 1.3, bold: true, before: 10, after: 6 },
  h3: { size: 14, lineHeight: 1.35, bold: true, before: 8, after: 4 },
  h4: { size: 12.5, lineHeight: 1.4, bold: true, before: 8, after: 4 },
  h5: { size: 11.5, lineHeight: 1.4, bold: true, before: 6, after: 3 },
  h6: { size: 11, lineHeight: 1.4, bold: true, before: 6, after: 3 },
  body: { size: 11, lineHeight: 1.55, before: 0, after: 6 },
  quote: { size: 11, lineHeight: 1.55, before: 4, after: 6 },
};

function tableColumnCount(rows: TableRow[]): number {
  return Math.max(...rows.map((row) => row.cells.reduce((sum, cell) => sum + cell.colspan, 0)));
}

export async function docxToPdf(
  data: Uint8Array,
): Promise<{ pdf: Uint8Array; paragraphs: number; images: number; tables: number }> {
  const { value: html } = await mammoth.convertToHtml(
    { buffer: Buffer.from(data) },
    {
      convertImage: mammoth.images.imgElement(async (image) => ({
        src: `data:${image.contentType};base64,${await image.read("base64")}`,
      })),
    },
  );

  const blocks = parseBlocks(html);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fonts = new Fonts(doc);
  await fonts.load();

  let page: PDFPage = doc.addPage(A4);
  let cursor = A4[1] - MARGIN;
  const ink = rgb(0.09, 0.1, 0.13);

  const newPage = () => {
    page = doc.addPage(A4);
    cursor = A4[1] - MARGIN;
  };
  const ensure = (height: number) => {
    if (cursor - height < MARGIN) newPage();
  };

  const drawLine = (line: LaidLine, x: number, maxWidth: number) => {
    let drawX = line.rtl ? x + maxWidth - line.width : x;
    for (const segment of line.segments) {
      const baseline = cursor - line.size * 0.82 - (segment.size < line.size ? line.size * 0.28 : 0);
      page.drawText(segment.text, { x: drawX, y: baseline, size: segment.size, font: segment.font, color: ink });
      if (segment.underline) {
        page.drawLine({
          start: { x: drawX, y: baseline - segment.size * 0.12 },
          end: { x: drawX + segment.font.widthOfTextAtSize(segment.text, segment.size), y: baseline - segment.size * 0.12 },
          thickness: 0.6,
          color: ink,
        });
      }
      drawX += segment.font.widthOfTextAtSize(segment.text, segment.size);
    }
    cursor -= line.size * 1.42;
  };

  const drawTextBlock = (runs: StyledRun[], variant: Variant, marker?: string) => {
    const spec = SPECS[variant];
    cursor -= spec.before;
    const indent = marker ? 18 : 0;
    const styled = variant !== "body" && spec.bold && !marker
      ? runs.map((run) => ({ ...run, bold: true }))
      : runs;
    const lines = layoutRuns(styled, BODY_WIDTH - indent, spec.size, fonts);
    if (lines.length === 0) return;
    ensure(spec.size * 1.6);
    lines.forEach((line, index) => {
      ensure(line.size * 1.6);
      if (marker && index === 0) {
        page.drawText(marker, { x: MARGIN, y: cursor - spec.size * 0.82, size: spec.size, font: fonts.normal, color: ink });
      }
      drawLine(line, MARGIN + indent, BODY_WIDTH - indent);
    });
    cursor -= spec.after;
  };

  const drawImage = async (block: { data: Uint8Array; type: "png" | "jpg" }) => {
    const image = block.type === "png" ? await doc.embedPng(Uint8Array.from(block.data)) : await doc.embedJpg(Uint8Array.from(block.data));
    const scale = Math.min(1, BODY_WIDTH / image.width, 600 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ensure(height + 8);
    page.drawImage(image, { x: MARGIN, y: cursor - height, width, height });
    cursor -= height + 10;
  };

  const drawTable = (rows: TableRow[]) => {
    const columns = Math.max(1, tableColumnCount(rows));
    const columnWidth = BODY_WIDTH / columns;
    const fontSize = 9;
    const padding = 4;
    const lineHeight = fontSize * 1.42;

    for (const row of rows) {
      const cellLayouts = row.cells.map((cell) => {
        const width = columnWidth * cell.colspan - padding * 2;
        const styled = row.header
          ? cell.runs.filter((run): run is StyledRun => !isImageRun(run)).map((run) => ({ ...run, bold: true }))
          : cell.runs.filter((run): run is StyledRun => !isImageRun(run));
        const lines = layoutRuns(styled, width, fontSize, fonts);
        return { cell, width, lines: lines.length > 0 ? lines : [{ segments: [], width: 0, rtl: false, size: fontSize }] };
      });
      const rowHeight = Math.max(...cellLayouts.map((layout) => layout.lines.length)) * lineHeight + padding * 2;
      ensure(rowHeight);
      const top = cursor;
      let x = MARGIN;

      for (const layout of cellLayouts) {
        const cellWidth = columnWidth * layout.cell.colspan;
        page.drawRectangle({
          x,
          y: top - rowHeight,
          width: cellWidth,
          height: rowHeight,
          borderColor: rgb(0.72, 0.74, 0.78),
          borderWidth: 0.6,
          color: row.header ? rgb(0.95, 0.96, 0.98) : undefined,
        });
        layout.lines.forEach((line, index) => {
          const baseline = top - padding - fontSize * 0.82 - index * lineHeight;
          let drawX = line.rtl ? x + cellWidth - padding - line.width : x + padding;
          for (const segment of line.segments) {
            page.drawText(segment.text, { x: drawX, y: baseline, size: segment.size, font: segment.font, color: ink });
            drawX += segment.font.widthOfTextAtSize(segment.text, segment.size);
          }
        });
        x += cellWidth;
      }
      cursor -= rowHeight;
    }
    cursor -= 10;
  };

  let paragraphs = 0;
  let images = 0;
  let tables = 0;
  for (const block of blocks) {
    if (block.kind === "text") {
      drawTextBlock(block.runs, block.variant, block.marker);
      paragraphs += 1;
    } else if (block.kind === "image") {
      await drawImage(block);
      images += 1;
    } else {
      drawTable(block.rows);
      tables += 1;
      paragraphs += block.rows.length;
    }
  }

  return { pdf: await doc.save({ useObjectStreams: true }), paragraphs, images, tables };
}
