import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import path from "node:path";
import { readPageFonts, type PdfFontMeta } from "./fonts";
import { colorForRun, extractPageGraphics, isUnderlined } from "./graphics";
import { isVisualOrder, toLogicalText } from "./rtl";
import { directionOf, hasArabicNumerals, type Direction } from "./mixed";
import { repairToUnicode } from "./tounicode";

export type TextItem = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName?: string;
  fontFamily?: string;
  bold?: boolean;
  italic?: boolean;
  /** Fill colour as a 6-digit hex string without "#". */
  color?: string;
};

export type ExtractedRun = {
  text: string;
  fontSize: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  fontFamily?: string;
  superscript?: boolean;
  subscript?: boolean;
  /** True for right-to-left script runs. */
  rtl?: boolean;
  /** True when the run begins a new visual column on the same line. */
  columnBreak?: boolean;
};

export type ExtractedLine = {
  text: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  items: TextItem[];
  runs: ExtractedRun[];
  underline: boolean;
  rtl: boolean;
  /** Inferred script direction of the whole line. */
  direction?: Direction;
  /** True when the line contains Arabic-Indic numerals (٠-٩ / ۰-۹). */
  arabicNumerals?: boolean;
};

export type ExtractedPage = {
  number: number;
  width: number;
  height: number;
  text: string;
  lines: ExtractedLine[];
  rotation: number;
  /** True when the page stores Arabic text in visual glyph order. */
  visualOrder?: boolean;
  /** Thin horizontal rules used for underlines and table borders. */
  thinRects?: { x0: number; y0: number; x1: number; y1: number; color?: string }[];
};

export type ExtractedPdf = {
  pages: ExtractedPage[];
  info: Record<string, unknown>;
  pageCount: number;
  hasText: boolean;
};

const STANDARD_FONT_DIR = path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts/");

const RTL_CHAR = /[\u0591-\u07ff\u0860-\u08ff\u0600-\u06ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const PRESENTATION = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;

export type ExtractOptions = {
  /** Read real bold/italic font traits (needed for styled Word output). */
  fontTraits?: boolean;
};

export async function openPdf(data: Uint8Array, options: ExtractOptions = {}) {
  return getDocument({
    // pdf.js may take ownership of the buffer, so hand it a private copy.
    data: new Uint8Array(data),
    standardFontDataUrl: STANDARD_FONT_DIR,
    verbosity: 0,
    useSystemFonts: false,
    // Retaining embedded font data is what makes bold/italic readable, but it
    // costs memory, so only conversions that need it opt in.
    fontExtraProperties: options.fontTraits === true,
  } as Parameters<typeof getDocument>[0]).promise;
}

function bboxOf(item: TextItem): { top: number; bottom: number } {
  const size = item.fontSize || 10;
  return { top: item.y + size * 0.78, bottom: item.y - size * 0.22 };
}

function logicalItemText(item: TextItem, visual: boolean): string {
  if (visual) return toLogicalText(item.text, true);
  return PRESENTATION.test(item.text) ? item.text.normalize("NFKC") : item.text;
}

function isNumericText(text: string): boolean {
  return /^[0-9\u0660-\u0669\u06f0-\u06f9\s.,:/-]+$/.test(text.trim());
}

const ARABIC_LETTER =
  /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function hasArabicLetter(text: string): boolean {
  return ARABIC_LETTER.test(text);
}

function isRtlText(text: string): boolean {
  let rtl = 0;
  let latin = 0;
  for (const char of text) {
    // Arabic-Indic digits are weak characters: they read left-to-right even
    // inside right-to-left text, so they must not flip a run's direction.
    if (ARABIC_LETTER.test(char)) rtl += 1;
    if (/[A-Za-z\u00C0-\u024F]/.test(char)) latin += 1;
  }
  return rtl > 0 && rtl >= latin;
}

type Bucket = {
  items: TextItem[];
  top: number;
  bottom: number;
  fontSize: number;
};

function groupIntoLines(items: TextItem[], visualOrder: boolean, thinRects: { x0: number; y0: number; x1: number; y1: number; color?: string }[]): ExtractedLine[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const buckets: Bucket[] = [];

  for (const item of sorted) {
    const box = bboxOf(item);
    let placed = false;
    for (let i = buckets.length - 1; i >= Math.max(0, buckets.length - 8); i--) {
      const bucket = buckets[i];
      const overlap = Math.min(box.top, bucket.top) - Math.max(box.bottom, bucket.bottom);
      const minHeight = Math.max(
        1,
        Math.min(box.top - box.bottom, bucket.top - bucket.bottom),
      );
      const centerDelta = Math.abs(
        (box.top + box.bottom) / 2 - (bucket.top + bucket.bottom) / 2,
      );
      const tolerance = Math.max(2, Math.min(item.fontSize, bucket.fontSize) * 0.4);
      if (overlap >= minHeight * 0.45 || centerDelta <= tolerance) {
        bucket.items.push(item);
        bucket.top = Math.max(bucket.top, box.top);
        bucket.bottom = Math.min(bucket.bottom, box.bottom);
        bucket.fontSize = Math.max(bucket.fontSize, item.fontSize);
        placed = true;
        break;
      }
    }
    if (!placed) {
      buckets.push({ items: [item], top: box.top, bottom: box.bottom, fontSize: item.fontSize });
    }
  }

  const lines: ExtractedLine[] = [];
  for (const bucket of buckets) {
    const line = buildLine(bucket.items, visualOrder, thinRects);
    if (line) lines.push(line);
  }
  lines.sort((a, b) => b.y - a.y || a.x - b.x);
  return lines;
}

type StyledItem = {
  item: TextItem;
  rtl: boolean;
  superscript: boolean;
  subscript: boolean;
};

function makeRun(text: string, entry: StyledItem, baseSize: number, rtl: boolean): ExtractedRun {
  const item = entry.item;
  return {
    text,
    fontSize: item.fontSize || baseSize,
    bold: item.bold || undefined,
    italic: item.italic || undefined,
    color: item.color && item.color !== "000000" ? item.color : undefined,
    fontFamily: item.fontFamily,
    superscript: entry.superscript || undefined,
    subscript: entry.subscript || undefined,
    rtl: rtl || undefined,
  };
}

/**
 * Rebuild the right-hand (Arabic) side of a bilingual line. PDF generators
 * place right-to-left words in visual order but keep embedded LTR tokens
 * (numbers, emails, phone prefixes) left-to-right, so the items are reversed
 * as a whole while those LTR tokens are kept intact and re-joined.
 */
function assembleRtlSegment(
  segment: StyledItem[],
  visualOrder: boolean,
  baseSize: number,
): { text: string; runs: ExtractedRun[] } {
  type Atom = { text: string; entry: StyledItem; rtl: boolean };
  const atoms: Atom[] = [];
  let ltr: StyledItem[] = [];
  const flushLtr = () => {
    if (ltr.length === 0) return;
    atoms.push({
      text: ltr.map((entry) => logicalItemText(entry.item, visualOrder)).join(""),
      entry: ltr[0],
      rtl: false,
    });
    ltr = [];
  };

  for (const entry of segment) {
    if (hasArabicLetter(entry.item.text)) {
      flushLtr();
      atoms.push({ text: logicalItemText(entry.item, visualOrder), entry, rtl: true });
    } else {
      ltr.push(entry);
    }
  }
  flushLtr();

  // A trailing colon sits on the right of an LTR token in visual order but
  // belongs before it in logical order (e.g. "email :" -> ": email").
  for (const atom of atoms) {
    if (atom.rtl) continue;
    const match = atom.text.match(/^(.+?)\s*([:،])\s*$/);
    if (match) atom.text = `${match[2]} ${match[1]}`;
  }

  atoms.reverse();
  return {
    text: atoms.map((atom) => atom.text).join(" ").trim(),
    // Bake the inter-atom separator into the runs themselves; Word concatenates
    // run text directly, so a missing space here glues an LTR email/phone onto
    // the neighbouring Arabic word.
    runs: atoms.map((atom, index) =>
      makeRun(
        index < atoms.length - 1 ? `${atom.text} ` : atom.text,
        atom.entry,
        baseSize,
        atom.rtl,
      ),
    ),
  };
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

function dedupeEmails(runs: ExtractedRun[], text: string): string {
  const seenInRuns = new Set<string>();
  for (const run of runs) {
    run.text = run.text.replace(EMAIL_PATTERN, (match) => {
      const key = match.toLowerCase();
      if (seenInRuns.has(key)) return "";
      seenInRuns.add(key);
      return match;
    });
  }
  const seenInText = new Set<string>();
  return text
    .replace(EMAIL_PATTERN, (match) => {
      const key = match.toLowerCase();
      if (seenInText.has(key)) return "";
      seenInText.add(key);
      return match;
    })
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function buildLine(
  items: TextItem[],
  visualOrder: boolean,
  thinRects: { x0: number; y0: number; x1: number; y1: number; color?: string }[],
): ExtractedLine | null {
  const usable = items.filter((item) => item.text.length > 0);
  if (usable.length === 0) return null;

  // Weighted baseline: the dominant text size wins over stray superscripts.
  const weight = new Map<number, number>();
  for (const item of usable) {
    const key = Math.round(item.y * 2) / 2;
    weight.set(key, (weight.get(key) ?? 0) + item.text.length);
  }
  let baseY = usable[0].y;
  let bestWeight = -1;
  for (const [key, value] of weight) {
    if (value > bestWeight) {
      bestWeight = value;
      baseY = key;
    }
  }
  const baseSize = Math.max(...usable.map((item) => item.fontSize || 10));
  const baselineSorted = [...usable].sort((a, b) => a.x - b.x);

  const enriched = baselineSorted.map((item) => {
    const rtl = isRtlText(item.text);
    const raised = item.y - baseY > Math.max(1.4, baseSize * 0.16);
    const lowered = baseY - item.y > Math.max(1.4, baseSize * 0.16);
    const smaller = (item.fontSize || baseSize) < baseSize * 0.94;
    return {
      item,
      rtl,
      superscript: smaller && raised,
      subscript: smaller && lowered,
    };
  });

  // Bilingual lines (an English block on the left, an Arabic block on the
  // right) need the right block reversed as a unit so embedded numbers and
  // emails inside it are not scrambled by the per-item direction heuristic.
  let splitAt = -1;
  let splitGap = 0;
  for (let i = 1; i < enriched.length; i++) {
    const previous = enriched[i - 1].item;
    const current = enriched[i].item;
    const gap = current.x - (previous.x + previous.width);
    if (gap < baseSize * 2.5 || gap <= splitGap) continue;
    const left = enriched.slice(0, i);
    const right = enriched.slice(i);
    if (!left.some((entry) => hasArabicLetter(entry.item.text)) &&
        right.some((entry) => hasArabicLetter(entry.item.text))) {
      splitAt = i;
      splitGap = gap;
    }
  }

  let runs: ExtractedRun[] = [];
  let lineText = "";

  if (splitAt > 0) {
    const left = enriched.slice(0, splitAt);
    const right = enriched.slice(splitAt);
    const leftRuns: ExtractedRun[] = [];
    let leftText = "";
    let previousEnd: number | null = null;
    for (const entry of left) {
      const text = logicalItemText(entry.item, visualOrder);
      if (!text) continue;
      if (previousEnd !== null && entry.item.x - previousEnd > Math.max(1, entry.item.fontSize * 0.18)) {
        if (leftText && !leftText.endsWith(" ")) {
          leftText += " ";
          if (leftRuns.length > 0) leftRuns[leftRuns.length - 1].text += " ";
        }
      }
      leftText += text;
      previousEnd = entry.item.x + entry.item.width;
      const last = leftRuns[leftRuns.length - 1];
      const styleKey = [entry.item.fontName, entry.item.bold, entry.item.color, entry.item.fontSize].join("|");
      if (last && (last as ExtractedRun & { key?: string }).key === styleKey) last.text += text;
      else leftRuns.push({ ...makeRun(text, entry, baseSize, false), key: styleKey } as ExtractedRun & { key: string });
    }
    const rightPart = assembleRtlSegment(right, visualOrder, baseSize);
    if (leftRuns.length > 0 && rightPart.runs.length > 0) {
      leftRuns[leftRuns.length - 1].text += " ";
    }
    runs = [...leftRuns, ...rightPart.runs];
    lineText = [leftText.trim(), rightPart.text].filter(Boolean).join(" ");
    lineText = dedupeEmails(runs, lineText);
  }

  const clusters: typeof enriched[] = [];
  for (const entry of enriched) {
    const last = clusters[clusters.length - 1];
    if (last && last[0].rtl === entry.rtl) last.push(entry);
    else clusters.push([entry]);
  }

  let previousRight: number | null = null;

  for (const cluster of splitAt > 0 ? [] : clusters) {
    const rtl = cluster[0].rtl;
    const ordered = rtl ? [...cluster].sort((a, b) => b.item.x - a.item.x) : [...cluster];
    if (rtl) {
      // Numbers read left-to-right even inside right-to-left text.
      for (let i = 0; i < ordered.length; ) {
        if (isNumericText(ordered[i].item.text)) {
          let j = i;
          while (j < ordered.length && isNumericText(ordered[j].item.text)) j += 1;
          if (j - i > 1) ordered.splice(i, j - i, ...ordered.slice(i, j).reverse());
          i = j;
        } else {
          i += 1;
        }
      }
    }
    const clusterLeft = Math.min(...cluster.map((entry) => entry.item.x));
    if (previousRight !== null) {
      const gap = clusterLeft - previousRight;
      const separator = gap > baseSize * 2 ? " " : "";
      if (separator) {
        lineText += separator;
        if (runs.length > 0) runs[runs.length - 1].text += separator;
      }
    }

    let previousEdge: number | null = null;
    for (const entry of ordered) {
      const item = entry.item;
      const text = logicalItemText(item, visualOrder);
      if (!text) continue;
      const edge = rtl ? item.x : item.x + item.width;
      let space = false;
      if (previousEdge !== null) {
        const gap = rtl ? previousEdge - (item.x + item.width) : item.x - previousEdge;
        space = gap > Math.max(1, item.fontSize * 0.18);
      }
      const piece = (space ? " " : "") + text;
      lineText += piece;
      previousEdge = edge;

      const last = runs[runs.length - 1];
      const styleKey = [
        item.fontName ?? "",
        item.bold ? "b" : "",
        item.italic ? "i" : "",
        entry.superscript ? "sup" : entry.subscript ? "sub" : "",
        entry.rtl ? "rtl" : "ltr",
        item.color ?? "",
        Math.round((item.fontSize || baseSize) * 10),
      ].join("|");
      if (last && (last as ExtractedRun & { key?: string }).key === styleKey) {
        last.text += piece;
      } else {
        runs.push({
          text: piece,
          fontSize: item.fontSize || baseSize,
          bold: item.bold || undefined,
          italic: item.italic || undefined,
          color: item.color && item.color !== "000000" ? item.color : undefined,
          fontFamily: item.fontFamily,
          superscript: entry.superscript || undefined,
          subscript: entry.subscript || undefined,
          rtl: entry.rtl || undefined,
          key: styleKey,
        } as ExtractedRun & { key: string });
      }
    }
    previousRight = Math.max(...cluster.map((entry) => entry.item.x + entry.item.width));
  }

  if (splitAt <= 0) lineText = dedupeEmails(runs, lineText);

  // Never lose an address that exists in the source line: the direction
  // heuristics can drop an email that sits between Arabic glyphs, so re-attach
  // any source address missing from the rebuilt text exactly once.
  const sourceEmails = new Map<string, string>();
  for (const item of usable) {
    for (const match of item.text.matchAll(EMAIL_PATTERN)) {
      sourceEmails.set(match[0].toLowerCase(), match[0]);
    }
  }
  if (sourceEmails.size > 0) {
    const present = lineText.toLowerCase();
    for (const [key, email] of sourceEmails) {
      if (present.includes(key)) continue;
      lineText += `${lineText ? " " : ""}${email}`;
      runs.push({ text: `${runs.length ? " " : ""}${email}`, fontSize: baseSize, rtl: false });
    }
  }

  const left = Math.min(...usable.map((item) => item.x));
  const right = Math.max(...usable.map((item) => item.x + item.width));
  const width = right - left;
  const underline = isUnderlined(thinRects, left, baseY, width, baseSize);

  const text = lineText.trim();
  return {
    text,
    x: left,
    y: baseY,
    width,
    fontSize: baseSize,
    items: baselineSorted,
    runs,
    underline,
    rtl: clusters.every((cluster) => cluster[0].rtl),
    direction: directionOf(text),
    arabicNumerals: hasArabicNumerals(text) || undefined,
  };
}

/** Join items on a line, inserting spaces when there is a horizontal gap. */
export function mergeItemsIntoText(items: TextItem[]): string {
  let out = "";
  let prevEnd: number | null = null;
  for (const item of items) {
    if (prevEnd !== null) {
      const gap = item.x - prevEnd;
      const space = gap > item.fontSize * 0.18 || gap > 1.2;
      if (space && !out.endsWith(" ")) out += " ";
    }
    out += item.text;
    prevEnd = item.x + item.width;
  }
  return out.replace(/\s+/g, " ").trim();
}

export async function extractPdf(data: Uint8Array, options: ExtractOptions = {}): Promise<ExtractedPdf> {
  const prepared = await repairToUnicode(data).catch(() => data);
  const doc = await openPdf(prepared, options);
  const pages: ExtractedPage[] = [];
  const fontMeta = new Map<string, PdfFontMeta>();

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    // Evaluating the operator list resolves the page's font objects so their
    // real bold/italic traits can be read. Do this before text extraction so
    // the same font objects are reused.
    if (options.fontTraits) await page.getOperatorList().catch(() => undefined);
    const content = await page.getTextContent();
    const styles = (content as unknown as { styles?: Record<string, { fontFamily?: string }> }).styles ?? {};
    const graphics = await extractPageGraphics(page as never).catch(() => ({ colors: [], thinRects: [] }));
    const textItems = content.items.filter(
      (item): item is typeof item & { str: string; fontName?: string } =>
        "str" in item && typeof item.str === "string",
    );
    if (options.fontTraits) {
      const pageFontNames = textItems.map((item) => item.fontName).filter(Boolean) as string[];
      const missingFonts = pageFontNames.filter((name) => !fontMeta.has(name));
      if (missingFonts.length > 0) {
        for (const [name, meta] of readPageFonts(page, missingFonts)) fontMeta.set(name, meta);
      }
    }

    const items: TextItem[] = textItems
      .filter((item): item is typeof item & { str: string; transform: number[]; width: number; height: number; fontName?: string } =>
        "str" in item && typeof item.str === "string",
      )
      .map((item) => {
        const fontSize = Math.hypot(item.transform[0], item.transform[1]) || item.height || 10;
        const font = item.fontName ? fontMeta.get(item.fontName) : undefined;
        const family =
          font?.serif
            ? "serif"
            : (item.fontName ? styles[item.fontName]?.fontFamily : undefined) ?? "sans-serif";
        return {
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
          width: item.width,
          height: item.height,
          fontSize,
          fontName: item.fontName,
          fontFamily: family,
          bold: font?.bold,
          italic: font?.italic,
          color: colorForRun(graphics.colors, item.transform[4], item.transform[5], fontSize),
        };
      })
      .filter((item) => item.text.trim().length > 0);

    const visualOrder = isVisualOrder(items.map((item) => item.text).join(" "));
    const lines = groupIntoLines(items, visualOrder, graphics.thinRects);
    pages.push({
      number: i,
      width: viewport.width,
      height: viewport.height,
      text: lines.map((line) => line.text).join("\n"),
      lines,
      rotation: viewport.rotation,
      visualOrder,
      thinRects: graphics.thinRects,
    });
  }

  const meta = (await doc.getMetadata().catch(() => null))?.info ?? {};
  const info = Object.fromEntries(
    Object.entries(meta as Record<string, unknown>).filter(([, v]) => typeof v !== "object" || v === null),
  ) as Record<string, unknown>;

  const hasText = pages.some((p) => p.text.trim().length > 20);
  await doc.cleanup();

  return { pages, info, pageCount: pages.length, hasText };
}
