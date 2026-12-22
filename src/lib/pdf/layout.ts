/**
 * RTL/LTR layout arbitration for edited output.
 *
 * The mixed-script analysis pass reports per-line direction, but rewritten text
 * (a translation, an edited paragraph) needs an actual layout decision: which
 * base direction the line or paragraph takes, and where it should sit on the
 * page. These are pure functions so the PDF editor and the Word builder can
 * share the same rules and so the behaviour is testable without a document.
 */

import { scriptProfile } from "./mixed";

export type BaseDirection = "rtl" | "ltr";
export type TextAlignment = "left" | "right" | "center";

export type LayoutDecision = {
  /** Base direction the text should be laid out in. */
  direction: BaseDirection;
  /** Where the text should sit inside its measured band. */
  alignment: TextAlignment;
  /** True when the text mixes strong RTL and LTR runs. */
  bidi: boolean;
  /** Strong right-to-left letter count used for the vote. */
  rtl: number;
  /** Strong left-to-right letter count used for the vote. */
  ltr: number;
};

/** Default alignment that mirrors the base direction. */
export function defaultAlignment(direction: BaseDirection): TextAlignment {
  return direction === "rtl" ? "right" : "left";
}

function decide(rtl: number, ltr: number): BaseDirection {
  // Digits and punctuation are weak and never vote. A tie defaults to LTR,
  // matching `directionOf`, so a neutral line does not flip the page.
  return rtl > ltr ? "rtl" : "ltr";
}

/**
 * Decide a single rewritten line from its own content.
 *
 * A source alignment of `center` is preserved (a centred heading stays centred
 * when its translation changes direction); otherwise alignment follows the
 * translation's base direction, so an English→Arabic rewrite that ends up
 * left-heavy stays left-aligned even if a few Arabic words are present.
 */
export function arbitrateTextLayout(
  text: string,
  options: { sourceAlignment?: TextAlignment } = {},
): LayoutDecision {
  const { rtl, ltr } = scriptProfile(text);
  const direction = decide(rtl, ltr);
  const alignment =
    options.sourceAlignment === "center" ? "center" : defaultAlignment(direction);
  return {
    direction,
    alignment,
    bidi: rtl > 0 && ltr > 0,
    rtl,
    ltr,
  };
}

/**
 * Decide a paragraph from the combined votes of its lines so a single short
 * mixed line cannot invert the whole block. A paragraph keeps centre alignment
 * only when every line was centred; otherwise it mirrors its base direction.
 */
export function arbitrateParagraphLayout(
  lines: { text: string; sourceAlignment?: TextAlignment }[],
): LayoutDecision {
  let rtl = 0;
  let ltr = 0;
  let centered = 0;
  for (const line of lines) {
    const profile = scriptProfile(line.text);
    rtl += profile.rtl;
    ltr += profile.ltr;
    if (line.sourceAlignment === "center") centered += 1;
  }
  const direction = decide(rtl, ltr);
  const alignment: TextAlignment =
    lines.length > 0 && centered === lines.length ? "center" : defaultAlignment(direction);
  return { direction, alignment, bidi: rtl > 0 && ltr > 0, rtl, ltr };
}

type ParagraphLine = { x: number; y: number; width: number; fontSize: number };

/**
 * Group already-ordered lines into paragraphs by baseline gap. Consecutive
 * lines closer than `maxGapRatio` times the larger font size belong together;
 * a larger gap starts a new block. Lines are returned sorted top to bottom,
 * which is also the order they should be redrawn in.
 */
export function groupIntoParagraphs<T extends ParagraphLine>(
  lines: T[],
  options: { maxGapRatio?: number } = {},
): T[][] {
  const ratio = options.maxGapRatio ?? 1.6;
  const sorted = [...lines].sort((a, b) => b.y - a.y);
  const groups: T[][] = [];
  let current: T[] = [];
  for (const line of sorted) {
    const previous = current[current.length - 1];
    const gap = previous ? previous.y - line.y : 0;
    const limit = (Math.max(previous?.fontSize ?? 0, line.fontSize) || 10) * ratio;
    if (!previous || gap <= limit) {
      current.push(line);
    } else {
      groups.push(current);
      current = [line];
    }
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

/**
 * True when the measured line is centred on the page, mirroring the Word
 * builder's rule. Used to keep centred headings centred after a rewrite.
 */
export function isCenteredLine(
  line: { x: number; width: number },
  pageWidth: number,
): boolean {
  if (pageWidth <= 0) return false;
  const center = line.x + line.width / 2;
  return (
    line.width <= pageWidth * 0.75 &&
    Math.abs(center - pageWidth / 2) <= Math.max(8, pageWidth * 0.035)
  );
}
