export type PdfFontMeta = {
  baseFont: string;
  bold: boolean;
  italic: boolean;
  serif: boolean;
};

type FontFaceLike = {
  bold?: boolean;
  italic?: boolean;
  fallbackName?: string;
  name?: string;
  data?: { name?: string } | null;
};

/**
 * Read the real font traits from the fonts pdf.js resolved for a page.
 *
 * pdf.js only exposes a generic family on each text item, but once the
 * operator list has been evaluated the page's font objects carry the
 * authoritative `bold`/`italic` flags and a serif/sans-serif fallback.
 * `fontName` is `g_d{docId}_f{fontId}` where `fontId` is per document, so
 * looking fonts up by pdf.js name avoids guessing from PDF font-dictionary
 * order (which shifts page to page and process to process).
 */
export function readPageFonts(page: unknown, names: Iterable<string>): Map<string, PdfFontMeta> {
  const result = new Map<string, PdfFontMeta>();
  const commonObjs = (page as { commonObjs?: { get: (name: string) => unknown } }).commonObjs;
  if (!commonObjs) return result;

  for (const name of new Set(names)) {
    let font: FontFaceLike;
    try {
      font = commonObjs.get(name) as FontFaceLike;
    } catch {
      continue;
    }
    if (!font) continue;
    const fallback = font.fallbackName ?? "";
    const baseFont = font.data?.name ?? font.name ?? "";
    result.set(name, {
      baseFont,
      bold: Boolean(font.bold) || /bold|black|heavy|semibold|demibold/i.test(baseFont),
      italic: Boolean(font.italic) || /italic|oblique/i.test(baseFont),
      serif:
        (/serif/i.test(fallback) && !/sans-serif/i.test(fallback)) ||
        /times|georgia|garamond|cambria|bookman|palatino/i.test(baseFont),
    });
  }
  return result;
}
