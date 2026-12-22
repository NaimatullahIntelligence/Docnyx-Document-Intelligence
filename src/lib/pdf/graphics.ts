import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

export type ColorSample = { x: number; y: number; color: string };
export type ThinRect = { x0: number; y0: number; x1: number; y1: number; color?: string };

export type PageGraphics = {
  colors: ColorSample[];
  /** Horizontal rules / underlines / table rulings in PDF user space. */
  thinRects: ThinRect[];
};

type OpList = { fnArray: number[]; argsArray: unknown[][] };

function toHex(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.slice(1).toLowerCase();
  return null;
}

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/**
 * Walk the page operator list to recover the fill colour in force at each text
 * run, plus thin horizontal paths (title underlines and table rules).
 */
export async function extractPageGraphics(
  page: { getOperatorList: () => Promise<OpList> },
): Promise<PageGraphics> {
  const list = await page.getOperatorList();
  const colors: ColorSample[] = [];
  const thinRects: ThinRect[] = [];
  let fill = "000000";
  let x = 0;
  let y = 0;
  let transform: Matrix = IDENTITY;
  const stack: Matrix[] = [];

  for (let index = 0; index < list.fnArray.length; index++) {
    const fn = list.fnArray[index];
    const args = list.argsArray[index] as unknown[];

    if (fn === OPS.save) {
      stack.push(transform);
    } else if (fn === OPS.restore) {
      transform = stack.pop() ?? IDENTITY;
    } else if (fn === OPS.transform) {
      transform = multiply(transform, args as Matrix);
    } else if (fn === OPS.setFillRGBColor) {
      const hex = toHex(args?.[0] as string);
      if (hex) fill = hex;
    } else if (fn === OPS.setFillGray) {
      const gray = Number(args?.[0] ?? 0);
      const v = clamp255(gray * 255).toString(16).padStart(2, "0");
      fill = `${v}${v}${v}`;
    } else if (fn === OPS.setFillCMYKColor) {
      const [c = 0, m = 0, yv = 0, k = 0] = (args as number[]) ?? [];
      const r = clamp255(255 * (1 - c) * (1 - k));
      const g = clamp255(255 * (1 - m) * (1 - k));
      const b = clamp255(255 * (1 - yv) * (1 - k));
      fill = [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
    } else if (fn === OPS.setTextMatrix) {
      const matrix = args?.[0] as number[] | Record<string, number> | undefined;
      const read = (key: number) =>
        Array.isArray(matrix) ? matrix[key] : matrix?.[key];
      const e = read(4);
      const f = read(5);
      if (typeof e === "number" && typeof f === "number") {
        x = e;
        y = f;
      }
    } else if (fn === OPS.moveText || fn === OPS.setLeadingMoveText) {
      x += Number(args?.[0] ?? 0);
      y += Number(args?.[1] ?? 0);
    } else if (fn === OPS.showText || fn === OPS.showSpacedText) {
      if (colors.length < 4000) colors.push({ x, y, color: fill });
    } else if (fn === OPS.constructPath) {
      const bounds = args?.[2] as { 0?: number; 1?: number; 2?: number; 3?: number } | undefined;
      if (bounds && typeof bounds[0] === "number") {
        const [ax, ay] = apply(transform, bounds[0], bounds[1] ?? 0);
        const [bx, by] = apply(transform, bounds[2] ?? bounds[0], bounds[3] ?? bounds[1] ?? 0);
        const x0 = Math.min(ax, bx);
        const x1 = Math.max(ax, bx);
        const y0 = Math.min(ay, by);
        const y1 = Math.max(ay, by);
        const width = x1 - x0;
        const height = y1 - y0;
        if ((height <= 2.6 && width >= 8) || (width <= 2.6 && height >= 8)) {
          thinRects.push({ x0, y0, x1, y1, color: fill });
        }
      }
    }
  }

  return { colors, thinRects };
}

export function colorForRun(
  samples: ColorSample[],
  x: number,
  y: number,
  fontSize: number,
): string {
  if (samples.length === 0) return "000000";
  const tolerance = Math.max(2.5, fontSize * 0.5);
  let best: ColorSample | null = null;
  let bestScore = Infinity;
  for (const sample of samples) {
    const dy = Math.abs(sample.y - y);
    if (dy > tolerance) continue;
    const dx = sample.x - x;
    const score = dy * 4 + (dx >= -1 ? dx : 1e4 + Math.abs(dx));
    if (score < bestScore) {
      bestScore = score;
      best = sample;
    }
  }
  if (best) return best.color;
  // No sample on this baseline: use the last colour set before the run.
  for (let i = samples.length - 1; i >= 0; i--) {
    if (samples[i].y <= y + tolerance) return samples[i].color;
  }
  return "000000";
}

export function isUnderlined(
  rects: ThinRect[],
  x: number,
  y: number,
  width: number,
  fontSize: number,
): boolean {
  if (width <= 0) return false;
  return rects.some((rect) => {
    const rectWidth = rect.x1 - rect.x0;
    const rectHeight = rect.y1 - rect.y0;
    if (rectHeight > 2.6 || rectWidth < Math.max(10, width * 0.45)) return false;
    // A letterhead divider spans wider than the text and starts at the margin,
    // so require the rule to sit under the text itself.
    if (rectWidth > width * 1.12 || rect.x0 < x - 4) return false;
    const below = rect.y1 <= y + fontSize * 0.15 && rect.y1 >= y - fontSize * 0.45;
    const overlap = Math.min(rect.x1, x + width) - Math.max(rect.x0, x);
    return below && overlap >= width * 0.45;
  });
}
