import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { chatJson } from "@/lib/ai/provider";
import { shapeArabic } from "./arabic";
import type { ExtractedLine, ExtractedPdf } from "./extract";
import {
  arbitrateParagraphLayout,
  arbitrateTextLayout,
  groupIntoParagraphs,
  isCenteredLine,
  type TextAlignment,
} from "./layout";
import { loadUnicodeFont } from "./searchable";

const ARABIC_GLYPH = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;

export class TranslatePdfError extends Error {
  constructor(message: string, readonly code: "no_text" | "no_font" | "parse_failed") {
    super(message);
  }
}

export type LayoutTranslateStats = {
  translated: number;
  kept: number;
  pages: number;
  /** Rewritten lines laid out right-to-left. */
  rtl: number;
  /** Rewritten lines laid out left-to-right. */
  ltr: number;
  /** Rewritten lines kept centred on their source axis. */
  centered: number;
};

export type LayoutTranslateOutput = {
  pdf: Uint8Array;
  stats: LayoutTranslateStats;
};

/** Semantically trivial lines are never sent to the model and stay untouched. */
function isTranslatable(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  if (!/[\p{L}\p{N}]/u.test(trimmed)) return false;
  if (/^[\d\s.,:/()%+\-–—]+$/u.test(trimmed)) return false;
  return true;
}

function hexToRgb(hex: string | undefined): { r: number; g: number; b: number } {
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return { r: 0, g: 0, b: 0 };
  const value = parseInt(hex, 16);
  const r = ((value >> 16) & 0xff) / 255;
  const g = ((value >> 8) & 0xff) / 255;
  const b = (value & 0xff) / 255;
  // Very light source text would be invisible once redrawn; fall back to black.
  if (0.2126 * r + 0.7152 * g + 0.0722 * b > 0.85) return { r: 0, g: 0, b: 0 };
  return { r, g, b };
}

function lineColor(line: ExtractedLine): { r: number; g: number; b: number } {
  const item = line.items.find((entry) => entry.color);
  return hexToRgb(item?.color);
}

function cleanTranslation(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, " ").trim();
}

/**
 * Redraws a source PDF with each line replaced by its translation, keeping the
 * original page, images, rules and placement. Only the text bands that were
 * actually translated are covered, so everything else stays vector-crisp.
 */
export async function buildLayoutTranslatedPdf(
  source: Uint8Array,
  extracted: ExtractedPdf,
  translations: Map<string, string>,
): Promise<LayoutTranslateOutput> {
  if (!extracted.hasText) {
    throw new TranslatePdfError(
      "This PDF has no text layer to translate. Run it through OCR first, then translate the searchable PDF.",
      "no_text",
    );
  }

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(Buffer.from(source), { ignoreEncryption: false, updateMetadata: false });
  } catch (error) {
    throw new TranslatePdfError(
      error instanceof Error ? error.message : "This PDF could not be parsed.",
      "parse_failed",
    );
  }

  const fontBytes = loadUnicodeFont();
  let unicodeFont: PDFFont | null = null;
  let latinFont: PDFFont;
  if (fontBytes) {
    doc.registerFontkit(fontkit);
    unicodeFont = await doc.embedFont(fontBytes, { subset: true });
    latinFont = unicodeFont;
  } else {
    latinFont = await doc.embedFont(StandardFonts.Helvetica);
  }

  let translated = 0;
  let kept = 0;
  let rtlLines = 0;
  let ltrLines = 0;
  let centeredLines = 0;

  for (const page of extracted.pages) {
    const pdfPage = doc.getPages()[page.number - 1];
    if (!pdfPage) continue;

    // Arbitrate alignment per paragraph so a short mixed line cannot invert the
    // whole block; each line still takes its own base direction for shaping.
    const paragraphAlignment = new Map<ExtractedLine, TextAlignment>();
    for (const group of groupIntoParagraphs(page.lines)) {
      const decision = arbitrateParagraphLayout(
        group.map((line) => ({
          text: translations.get(line.text) ?? line.text,
          sourceAlignment: isCenteredLine(line, page.width) ? "center" : undefined,
        })),
      );
      for (const line of group) paragraphAlignment.set(line, decision.alignment);
    }

    for (const line of page.lines) {
      if (!isTranslatable(line.text)) continue;
      const replacement = translations.get(line.text);
      const text = replacement ? cleanTranslation(replacement) : "";
      if (!text || text === line.text.trim()) {
        kept += 1;
        continue;
      }

      const size = line.fontSize || 10;
      const width = Math.max(line.width, size * 0.6);
      const bandTop = line.y + size * 0.94;
      const bandBottom = line.y - size * 0.3;

      // Cover the source glyphs with a solid band, then draw the translation in
      // the same place. A tiny horizontal pad hides line-edge anti-aliasing.
      pdfPage.drawRectangle({
        x: line.x - 0.75,
        y: bandBottom,
        width: width + 1.5,
        height: bandTop - bandBottom,
        color: rgb(1, 1, 1),
      });

      const containsArabic = ARABIC_GLYPH.test(text);
      if (containsArabic && !unicodeFont) {
        // Without a Unicode font an Arabic translation would render as blanks.
        throw new TranslatePdfError(
          "Arabic text needs the bundled Unicode font, but it was not found.",
          "no_font",
        );
      }
      const decision = arbitrateTextLayout(text, {
        sourceAlignment: isCenteredLine(line, page.width) ? "center" : undefined,
      });
      const alignment = paragraphAlignment.get(line) ?? decision.alignment;
      const font = containsArabic ? (unicodeFont as PDFFont) : latinFont;
      const shaped = containsArabic ? shapeArabic(text) : text;

      let fontSize = size;
      let drawnWidth = font.widthOfTextAtSize(shaped, fontSize);
      const maxWidth = Math.max(width, 1);
      if (drawnWidth > maxWidth) {
        fontSize = Math.max(4, (fontSize * maxWidth) / drawnWidth);
        drawnWidth = font.widthOfTextAtSize(shaped, fontSize);
      }
      let x = line.x;
      if (alignment === "right") x = line.x + Math.max(width - drawnWidth, 0);
      else if (alignment === "center") x = line.x + Math.max((width - drawnWidth) / 2, 0);
      const color = lineColor(line);

      pdfPage.drawText(shaped, {
        x,
        y: line.y,
        size: fontSize,
        font,
        color: rgb(color.r, color.g, color.b),
      });
      translated += 1;
      if (decision.direction === "rtl") rtlLines += 1;
      else ltrLines += 1;
      if (alignment === "center") centeredLines += 1;
    }
  }

  const bytes = await doc.save({ useObjectStreams: true });
  return {
    pdf: bytes,
    stats: {
      translated,
      kept,
      pages: extracted.pages.length,
      rtl: rtlLines,
      ltr: ltrLines,
      centered: centeredLines,
    },
  };
}

export type LinesTranslateResult = {
  translations: string[];
  provider: string;
  /** Lines the provider did not return cleanly; they keep their source text. */
  failed: number;
  error?: string;
};

/**
 * Translates a flat list of document lines, one translation per line, so the
 * caller can map the result back onto the source geometry. Duplicate lines are
 * translated once.
 */
export async function translateLinesWithAi(
  lines: string[],
  targetName: string,
  options: { batchSize?: number } = {},
): Promise<LinesTranslateResult> {
  const unique = [...new Set(lines.filter((line) => isTranslatable(line)))];
  const map = new Map<string, string>();
  const batchSize = options.batchSize ?? 40;
  let provider = "";
  let failed = 0;
  let error: string | undefined;

  for (let start = 0; start < unique.length; start += batchSize) {
    const chunk = unique.slice(start, start + batchSize);
    const result = await chatJson<{ lines?: unknown }>(
      [
        {
          role: "system",
          content:
            `You translate document lines into ${targetName}. Return JSON ` +
            `{"lines": [ ... ]} with exactly ${chunk.length} strings in the same order as the input. ` +
            "Never merge or split lines. Keep numbers, dates, email addresses, phone numbers and currency codes exactly as written. " +
            "If a line is already in the target language or is only numbers or punctuation, return it unchanged. No commentary.",
        },
        { role: "user", content: JSON.stringify(chunk) },
      ],
      { temperature: 0.1, maxTokens: 2000 },
    );

    const returned = Array.isArray(result.data?.lines) ? (result.data!.lines as unknown[]) : null;
    if (!result.ok || !returned || returned.length !== chunk.length) {
      failed += chunk.length;
      error ??= result.error ?? "The provider returned an incomplete translation.";
      continue;
    }
    if (result.provider) provider = result.provider;
    chunk.forEach((source, index) => {
      const value = returned[index];
      map.set(source, typeof value === "string" && value.trim() ? value : source);
    });
  }

  return {
    translations: lines.map((line) => map.get(line) ?? line),
    provider,
    failed,
    error,
  };
}
