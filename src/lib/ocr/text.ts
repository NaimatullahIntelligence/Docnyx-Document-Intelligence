const ALNUM = /[\p{L}\p{N}]/gu;
const JUNK_TOKEN = /^[;:,.'"`|_~*\\]+$/;

export type NativeTextAssessment = {
  /** Text with empty and symbol-only lines removed. */
  text: string;
  lines: string[];
  useful: boolean;
  characters: number;
  alphanumeric: number;
  ratio: number;
};

function cleanLine(line: string): string {
  return line
    .replace(/[ \t]+/g, " ")
    .trim()
    .split(" ")
    .filter((token) => token.length > 0 && !(JUNK_TOKEN.test(token) && !/[\p{L}\p{N}]/u.test(token)))
    .join(" ")
    .trim();
}

/**
 * Decides whether a PDF page's embedded text layer is real text or a junk
 * layer (for example a scan whose OCR only produced ";;;;;;;"). Junk layers
 * should be re-OCR'd instead of trusted.
 */
export function assessNativeText(raw: string): NativeTextAssessment {
  const lines = raw
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => line.length > 0)
    .filter((line) => (line.match(ALNUM)?.length ?? 0) > 0);
  const text = lines.join("\n");
  const visible = text.replace(/\s+/g, "");
  const alphanumeric = visible.match(ALNUM)?.length ?? 0;
  const ratio = visible.length > 0 ? alphanumeric / visible.length : 0;
  return {
    text,
    lines,
    useful: alphanumeric >= 8 && ratio >= 0.35,
    characters: visible.length,
    alphanumeric,
    ratio: Number(ratio.toFixed(2)),
  };
}

/** Measures how much real text a recognition result contains. */
export function alphanumericCount(text: string): number {
  return text.match(ALNUM)?.length ?? 0;
}
