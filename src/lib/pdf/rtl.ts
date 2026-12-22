/**
 * Some PDF generators store Arabic-script text in visual (glyph) order using
 * Arabic presentation forms instead of logical order. Copying that text into
 * Word or a searchable layer produces mirrored words. This converts such a
 * line back to logical order so it renders correctly under Word's bidi engine.
 */

const PRESENTATION_FORM = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_SCRIPT =
  /[\u0600-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LETTER_OR_DIGIT = /[A-Za-z0-9\u00C0-\u024F]/;
const IN_TOKEN_PUNCTUATION = /[/\-._:,+@#&%()'"]/;

/** True when the line looks like visual-order text (mostly presentation forms). */
export function isVisualOrder(text: string): boolean {
  let total = 0;
  let forms = 0;
  for (const char of text) {
    if (ARABIC_SCRIPT.test(char)) total += 1;
    if (PRESENTATION_FORM.test(char)) forms += 1;
  }
  if (total === 0 || forms / total < 0.3) return false;

  // Presentation forms alone do not prove visual order: some generators write
  // logical text using shaped glyphs. The definite article ("ال") is the tell —
  // in logical order it starts words, while in visual order it appears as "لا"
  // at the end of a word.
  const normalized = text.normalize("NFKC");
  const words = normalized.split(/[\s،؛؟.,:()/\\-]+/).filter(Boolean);
  let startsWithAl = 0;
  let endsWithLamAlef = 0;
  for (const word of words) {
    if (word.length > 2 && word.startsWith("ال")) startsWithAl += 1;
    if (word.length > 2 && word.endsWith("لا") && word !== "لا") endsWithLamAlef += 1;
  }
  return endsWithLamAlef > startsWithAl;
}

/** Convert a visual-order Arabic line into logical reading order. */
export function toLogicalText(text: string, force = false): string {
  if (!force && !isVisualOrder(text)) {
    // Logical order but shaped glyphs: keep the order, swap in base letters so
    // the text can be edited and searched.
    return PRESENTATION_FORM.test(text) ? text.normalize("NFKC") : text;
  }

  // Decompose each code point separately so ligatures (e.g. lam-alef) expand
  // in their own logical order and are not mirrored when the line reverses.
  const tokens: string[] = [];
  for (const char of Array.from(text)) tokens.push(char.normalize("NFKC"));
  tokens.reverse();

  const chars = Array.from(tokens.join(""));
  const isLtr = (char: string) => LETTER_OR_DIGIT.test(char);
  for (let i = 0; i < chars.length; ) {
    if (!isLtr(chars[i])) {
      i += 1;
      continue;
    }
    let end = i;
    while (
      end < chars.length &&
      (isLtr(chars[end]) || IN_TOKEN_PUNCTUATION.test(chars[end]))
    ) {
      end += 1;
    }
    let runEnd = end;
    while (runEnd > i && !isLtr(chars[runEnd - 1])) runEnd -= 1;
    const run = chars.slice(i, runEnd).reverse();
    chars.splice(i, runEnd - i, ...run);
    i = end;
  }

  return chars.join("").replace(/\s+/g, " ").trim();
}
