/**
 * Helpers for Arabic/English mixed documents: script direction, Arabic-Indic
 * numerals, and geometric role detection for logos, stamps and signatures.
 *
 * These are pure functions so the extraction and Word pipelines can share the
 * same rules, and so the behaviour is testable without a PDF.
 */

/** Strong right-to-left letters (digits and punctuation excluded on purpose). */
const RTL_LETTER =
  /[\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
/** Strong left-to-right letters. */
const LTR_LETTER = /[A-Za-z\u00C0-\u024F]/;
/** Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits. */
const ARABIC_INDIC_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/;

const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0;

export type Direction = "rtl" | "ltr" | "bidi" | "neutral";

export type ScriptProfile = {
  /** Strong right-to-left letters. */
  rtl: number;
  /** Strong left-to-right letters. */
  ltr: number;
  /** ASCII digits. */
  latinDigits: number;
  /** Arabic-Indic and Extended Arabic-Indic digits. */
  arabicDigits: number;
  /** True when the text contains at least one Arabic-Indic digit. */
  hasArabicNumerals: boolean;
};

export function scriptProfile(text: string): ScriptProfile {
  let rtl = 0;
  let ltr = 0;
  let latinDigits = 0;
  let arabicDigits = 0;
  for (const char of text) {
    if (RTL_LETTER.test(char)) rtl += 1;
    else if (LTR_LETTER.test(char)) ltr += 1;
    else if (char >= "0" && char <= "9") latinDigits += 1;
    else if (ARABIC_INDIC_DIGIT.test(char)) arabicDigits += 1;
  }
  return { rtl, ltr, latinDigits, arabicDigits, hasArabicNumerals: arabicDigits > 0 };
}

/**
 * Classify a line's direction. Digits are weak and never decide direction, so
 * `+966-13-8204311` inside an Arabic footer keeps the surrounding line RTL.
 */
export function directionOf(text: string): Direction {
  const { rtl, ltr } = scriptProfile(text);
  const strong = rtl + ltr;
  if (strong === 0) return "neutral";
  const minority = Math.min(rtl, ltr);
  if (rtl > 0 && ltr > 0 && minority / strong >= 0.2) return "bidi";
  return rtl > ltr ? "rtl" : "ltr";
}

/** Map Arabic-Indic and Extended Arabic-Indic digits to ASCII 0-9. */
export function normaliseArabicNumerals(text: string): string {
  let out = "";
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) {
      out += String(code - ARABIC_INDIC_ZERO);
    } else if (code >= EXTENDED_ARABIC_INDIC_ZERO && code <= EXTENDED_ARABIC_INDIC_ZERO + 9) {
      out += String(code - EXTENDED_ARABIC_INDIC_ZERO);
    } else {
      out += char;
    }
  }
  return out;
}

export function hasArabicNumerals(text: string): boolean {
  return ARABIC_INDIC_DIGIT.test(text);
}

export type ImageRole = "logo" | "stamp" | "signature" | "figure";

export type ImageGeometry = {
  left: number;
  top: number;
  displayWidth: number;
  displayHeight: number;
  areaRatio: number;
  /** Fraction of opaque pixels with noticeable colour (stamps are usually ink-coloured). */
  coloredFrac?: number;
  /** Mean saturation of opaque pixels, 0-1. */
  meanSat?: number;
};

export type PageSize = { width: number; height: number };

/**
 * Classify an embedded image by where it sits and how it looks.
 *
 * - logo: small image in the top band (letterheads)
 * - stamp: roughly square, in the lower half, and coloured (seal ink)
 * - signature: lower half, not coloured, and compact (ink on white)
 * - figure: anything else (photos, diagrams, scans)
 *
 * Colouring is optional; without it the stamp/signature split falls back to
 * geometry alone, which is deliberately conservative.
 */
export function classifyImageRole(image: ImageGeometry, page: PageSize): ImageRole {
  const topRatio = image.top / Math.max(1, page.height);
  const widthRatio = image.displayWidth / Math.max(1, page.width);
  const aspect = image.displayWidth / Math.max(1, image.displayHeight);

  if (topRatio < 0.2 && widthRatio <= 0.5 && image.areaRatio <= 0.06) return "logo";

  if (topRatio >= 0.45) {
    const colored = (image.coloredFrac ?? 0) >= 0.06 || (image.meanSat ?? 0) >= 0.05;
    const square = aspect >= 0.7 && aspect <= 1.6;
    if (colored && square && image.areaRatio >= 0.004 && image.areaRatio <= 0.12) return "stamp";
    if (!colored && image.areaRatio <= 0.06) return "signature";
  }

  return "figure";
}
