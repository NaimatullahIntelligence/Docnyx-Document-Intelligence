import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import path from "node:path";
import { isVisualOrder, toLogicalText } from "./rtl";

export type TextItem = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
};

export type ExtractedLine = {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  items: TextItem[];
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
};

export type ExtractedPdf = {
  pages: ExtractedPage[];
  info: Record<string, unknown>;
  pageCount: number;
  hasText: boolean;
};

const STANDARD_FONT_DIR = path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts/");

export async function openPdf(data: Uint8Array) {
  return getDocument({
    // pdf.js may take ownership of the buffer, so hand it a private copy.
    data: new Uint8Array(data),
    standardFontDataUrl: STANDARD_FONT_DIR,
    verbosity: 0,
    useSystemFonts: false,
  } as Parameters<typeof getDocument>[0]).promise;
}

function groupIntoLines(items: TextItem[]): ExtractedLine[] {
  const sorted = [...items].sort((a, b) => {
    const dy = b.y - a.y;
    if (Math.abs(dy) > 1.5) return dy;
    return a.x - b.x;
  });

  const lines: ExtractedLine[] = [];
  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= 2.2) {
      last.items.push(item);
      last.y = (last.y + item.y) / 2;
      last.fontSize = Math.max(last.fontSize, item.fontSize);
    } else {
      lines.push({ text: "", x: item.x, y: item.y, fontSize: item.fontSize, items: [item] });
    }
  }

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    line.x = line.items[0].x;
    line.text = mergeItemsIntoText(line.items);
  }
  return lines;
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

export async function extractPdf(data: Uint8Array): Promise<ExtractedPdf> {
  const doc = await openPdf(data);
  const pages: ExtractedPage[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items: TextItem[] = content.items
      .filter((item): item is typeof item & { str: string; transform: number[]; width: number; height: number } =>
        "str" in item && typeof item.str === "string",
      )
      .map((item) => ({
        text: item.str,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width,
        height: item.height,
        fontSize: Math.hypot(item.transform[0], item.transform[1]) || item.height || 10,
      }))
      .filter((item) => item.text.trim().length > 0);

    const lines = groupIntoLines(items);
    const rawText = lines.map((l) => l.text).join("\n");
    const visualOrder = isVisualOrder(rawText);
    for (const line of lines) line.text = toLogicalText(line.text, visualOrder);
    pages.push({
      number: i,
      width: viewport.width,
      height: viewport.height,
      text: lines.map((l) => l.text).join("\n"),
      lines,
      rotation: viewport.rotation,
      visualOrder,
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
