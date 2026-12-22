/**
 * Minimal Arabic shaper for drawing translated text with a Unicode font.
 *
 * PDF viewers do not apply Arabic contextual joining or the right-to-left
 * direction on their own — the glyphs in the content stream are drawn exactly
 * as written. This maps logical Arabic text to the Arabic Presentation Forms-B
 * glyphs (plus a few Presentation Forms-A letters used by Urdu and Persian),
 * then re-orders the line so it reads right-to-left while embedded Latin and
 * numeric runs keep their left-to-right order.
 *
 * The output is meant to be handed straight to `page.drawText(...)`.
 */

type Form = [isolated: number | null, final: number | null, initial: number | null, medial: number | null];

const FORMS: [number, Form][] = [
  [0x0621, [0xfe80, null, null, null]],
  [0x0622, [0xfe81, 0xfe82, null, null]],
  [0x0623, [0xfe83, 0xfe84, null, null]],
  [0x0624, [0xfe85, 0xfe86, null, null]],
  [0x0625, [0xfe87, 0xfe88, null, null]],
  [0x0626, [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c]],
  [0x0627, [0xfe8d, 0xfe8e, null, null]],
  [0x0628, [0xfe8f, 0xfe90, 0xfe91, 0xfe92]],
  [0x0629, [0xfe93, 0xfe94, null, null]],
  [0x062a, [0xfe95, 0xfe96, 0xfe97, 0xfe98]],
  [0x062b, [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c]],
  [0x062c, [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0]],
  [0x062d, [0xfea1, 0xfea2, 0xfea3, 0xfea4]],
  [0x062e, [0xfea5, 0xfea6, 0xfea7, 0xfea8]],
  [0x062f, [0xfea9, 0xfeaa, null, null]],
  [0x0630, [0xfeab, 0xfeac, null, null]],
  [0x0631, [0xfead, 0xfeae, null, null]],
  [0x0632, [0xfeaf, 0xfeb0, null, null]],
  [0x0633, [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4]],
  [0x0634, [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8]],
  [0x0635, [0xfeb9, 0xfeba, 0xfebb, 0xfebc]],
  [0x0636, [0xfebd, 0xfebe, 0xfebf, 0xfec0]],
  [0x0637, [0xfec1, 0xfec2, 0xfec3, 0xfec4]],
  [0x0638, [0xfec5, 0xfec6, 0xfec7, 0xfec8]],
  [0x0639, [0xfec9, 0xfeca, 0xfecb, 0xfecc]],
  [0x063a, [0xfecd, 0xfece, 0xfecf, 0xfed0]],
  [0x0641, [0xfed1, 0xfed2, 0xfed3, 0xfed4]],
  [0x0642, [0xfed5, 0xfed6, 0xfed7, 0xfed8]],
  [0x0643, [0xfed9, 0xfeda, 0xfedb, 0xfedc]],
  [0x0644, [0xfedd, 0xfede, 0xfedf, 0xfee0]],
  [0x0645, [0xfee1, 0xfee2, 0xfee3, 0xfee4]],
  [0x0646, [0xfee5, 0xfee6, 0xfee7, 0xfee8]],
  [0x0647, [0xfee9, 0xfeea, 0xfeeb, 0xfeec]],
  [0x0648, [0xfeed, 0xfeee, null, null]],
  [0x0649, [0xfeef, 0xfef0, 0xfbe8, 0xfbe9]],
  [0x064a, [0xfef1, 0xfef2, 0xfef3, 0xfef4]],
  [0x0671, [0xfb50, 0xfb51, null, null]],
  [0x0677, [0xfbdd, null, null, null]],
  [0x0679, [0xfb66, 0xfb67, 0xfb68, 0xfb69]],
  [0x067a, [0xfb5e, 0xfb5f, 0xfb60, 0xfb61]],
  [0x067b, [0xfb52, 0xfb53, 0xfb54, 0xfb55]],
  [0x067e, [0xfb56, 0xfb57, 0xfb58, 0xfb59]],
  [0x067f, [0xfb62, 0xfb63, 0xfb64, 0xfb65]],
  [0x0680, [0xfb5a, 0xfb5b, 0xfb5c, 0xfb5d]],
  [0x0683, [0xfb76, 0xfb77, 0xfb78, 0xfb79]],
  [0x0684, [0xfb72, 0xfb73, 0xfb74, 0xfb75]],
  [0x0686, [0xfb7a, 0xfb7b, 0xfb7c, 0xfb7d]],
  [0x0687, [0xfb7e, 0xfb7f, 0xfb80, 0xfb81]],
  [0x0688, [0xfb88, 0xfb89, null, null]],
  [0x068c, [0xfb84, 0xfb85, null, null]],
  [0x068d, [0xfb82, 0xfb83, null, null]],
  [0x068e, [0xfb86, 0xfb87, null, null]],
  [0x0691, [0xfb8c, 0xfb8d, null, null]],
  [0x0698, [0xfb8a, 0xfb8b, null, null]],
  [0x06a4, [0xfb6a, 0xfb6b, 0xfb6c, 0xfb6d]],
  [0x06a6, [0xfb6e, 0xfb6f, 0xfb70, 0xfb71]],
  [0x06a9, [0xfb8e, 0xfb8f, 0xfb90, 0xfb91]],
  [0x06ad, [0xfbd3, 0xfbd4, 0xfbd5, 0xfbd6]],
  [0x06af, [0xfb92, 0xfb93, 0xfb94, 0xfb95]],
  [0x06b1, [0xfb9a, 0xfb9b, 0xfb9c, 0xfb9d]],
  [0x06b3, [0xfb96, 0xfb97, 0xfb98, 0xfb99]],
  [0x06ba, [0xfb9e, 0xfb9f, null, null]],
  [0x06bb, [0xfba0, 0xfba1, 0xfba2, 0xfba3]],
  [0x06be, [0xfbaa, 0xfbab, 0xfbac, 0xfbad]],
  [0x06c0, [0xfba4, 0xfba5, null, null]],
  [0x06c1, [0xfba6, 0xfba7, 0xfba8, 0xfba9]],
  [0x06c5, [0xfbe0, 0xfbe1, null, null]],
  [0x06c6, [0xfbd9, 0xfbda, null, null]],
  [0x06c7, [0xfbd7, 0xfbd8, null, null]],
  [0x06c8, [0xfbdb, 0xfbdc, null, null]],
  [0x06c9, [0xfbe2, 0xfbe3, null, null]],
  [0x06cb, [0xfbde, 0xfbdf, null, null]],
  [0x06cc, [0xfbfc, 0xfbfd, 0xfbfe, 0xfbff]],
  [0x06d0, [0xfbe4, 0xfbe5, 0xfbe6, 0xfbe7]],
  [0x06d2, [0xfbae, 0xfbaf, null, null]],
  [0x06d3, [0xfbb0, 0xfbb1, null, null]],
];

const FORM_BY_BASE = new Map<number, Form>(FORMS);
const TATWEEL = 0x0640;

const LAM_ALEF: Record<number, [isolated: number, final: number]> = {
  0x0622: [0xfef5, 0xfef6],
  0x0623: [0xfef7, 0xfef8],
  0x0625: [0xfef9, 0xfefa],
  0x0627: [0xfefb, 0xfefc],
};

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u0870-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;

/** True when the string contains Arabic-script letters or presentation forms. */
export function containsArabic(text: string): boolean {
  return ARABIC.test(text);
}

function isMark(cp: number): boolean {
  return (
    (cp >= 0x0610 && cp <= 0x061a) ||
    (cp >= 0x064b && cp <= 0x065f) ||
    cp === 0x0670 ||
    (cp >= 0x06d6 && cp <= 0x06ed) ||
    (cp >= 0x08d3 && cp <= 0x08ff)
  );
}

function isLtr(cp: number): boolean {
  return (
    (cp >= 0x30 && cp <= 0x39) ||
    (cp >= 0x41 && cp <= 0x5a) ||
    (cp >= 0x61 && cp <= 0x7a) ||
    (cp >= 0x00c0 && cp <= 0x024f) ||
    (cp >= 0x0660 && cp <= 0x0669) ||
    (cp >= 0x06f0 && cp <= 0x06f9) ||
    // Punctuation that belongs inside Latin tokens (emails, URLs, dates).
    "-._:@/+#'\"&%()".includes(String.fromCodePoint(cp))
  );
}

type Unit = {
  /** Base code point used for joining, or null for neutral / non-Arabic text. */
  base: number | null;
  /** Code points emitted for this unit when it is not a lam-alef ligature. */
  chars: number[];
  /** Set when a lam + alef pair has been folded into one ligature. */
  ligature?: { alef: number; marks: number[] };
  arabic: boolean;
  ltr: boolean;
};

function canJoinRight(base: number): boolean {
  if (base === TATWEEL) return true;
  const form = FORM_BY_BASE.get(base);
  return Boolean(form && (form[1] !== null || form[3] !== null));
}

function canJoinLeft(base: number): boolean {
  if (base === TATWEEL) return true;
  const form = FORM_BY_BASE.get(base);
  return Boolean(form && (form[2] !== null || form[3] !== null));
}

function buildUnits(text: string): Unit[] {
  const units: Unit[] = [];
  for (const char of Array.from(text)) {
    const cp = char.codePointAt(0) ?? 0;
    if (isMark(cp) && units.length > 0) {
      units[units.length - 1].chars.push(cp);
      continue;
    }
    units.push({
      base: FORM_BY_BASE.has(cp) || cp === TATWEEL ? cp : null,
      chars: [cp],
      arabic: FORM_BY_BASE.has(cp) || cp === TATWEEL,
      ltr: isLtr(cp),
    });
  }

  // Fold lam + alef into the single mandatory ligature used in Arabic words.
  const merged: Unit[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const unit = units[i];
    const next = units[i + 1];
    if (
      unit.base === 0x0644 &&
      !unit.ligature &&
      next &&
      next.base !== null &&
      LAM_ALEF[next.base] &&
      next.chars[0] === next.base
    ) {
      merged.push({
        base: 0x0644,
        chars: [],
        ligature: { alef: next.base, marks: next.chars.slice(1) },
        arabic: true,
        ltr: false,
      });
      i += 1;
      continue;
    }
    merged.push(unit);
  }
  return merged;
}

function shapeUnit(unit: Unit, joinsPrevious: boolean, joinsNext: boolean): string {
  if (unit.ligature) {
    const [isolated, final] = LAM_ALEF[unit.ligature.alef];
    const cp = joinsPrevious ? final : isolated;
    return [cp, ...unit.ligature.marks].map((code) => String.fromCodePoint(code)).join("");
  }
  if (unit.base !== null && unit.arabic) {
    if (unit.base === TATWEEL) return String.fromCodePoint(...unit.chars);
    const form = FORM_BY_BASE.get(unit.base);
    if (!form) return String.fromCodePoint(...unit.chars);
    const index = joinsPrevious && joinsNext ? 3 : joinsPrevious ? 1 : joinsNext ? 2 : 0;
    const cp = form[index] ?? form[0] ?? unit.base;
    return [cp, ...unit.chars.slice(1)].map((code) => String.fromCodePoint(code)).join("");
  }
  return String.fromCodePoint(...unit.chars);
}

/**
 * Convert logical Arabic text into visual, presentation-form text that a PDF
 * font can draw directly. Latin words, ASCII digits and Arabic-Indic digits
 * keep reading left-to-right; punctuation is mirrored where it acts as part of
 * the surrounding run.
 */
export function shapeArabic(text: string): string {
  if (!containsArabic(text)) return text;

  const units = buildUnits(text);
  const shaped: string[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const unit = units[i];
    const previous = units[i - 1];
    const next = units[i + 1];
    const joinsPrevious = Boolean(
      previous &&
        previous.arabic &&
        previous.base !== null &&
        canJoinLeft(previous.base) &&
        ((unit.ligature && canJoinRight(0x0644)) ||
          (unit.base !== null && canJoinRight(unit.base))),
    );
    const joinsNext = Boolean(
      next &&
        next.arabic &&
        next.base !== null &&
        unit.base !== null &&
        canJoinLeft(unit.base) &&
        canJoinRight(next.base),
    );
    shaped.push(shapeUnit(unit, joinsPrevious, joinsNext && !unit.ligature));
  }

  // Right-to-left lines are emitted in reverse unit order, with embedded
  // left-to-right runs reversed back so digits and Latin words read correctly.
  const ltrFlags = units.map((unit) => unit.ltr);
  const visual = shaped.slice().reverse();
  const flags = ltrFlags.slice().reverse();
  for (let i = 0; i < visual.length; ) {
    if (!flags[i]) {
      i += 1;
      continue;
    }
    let end = i;
    while (end < visual.length && flags[end]) end += 1;
    const run = visual.slice(i, end).reverse();
    for (let j = 0; j < run.length; j += 1) visual[i + j] = run[j];
    i = end;
  }
  return visual.join("");
}
