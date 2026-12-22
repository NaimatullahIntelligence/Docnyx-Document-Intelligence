import { createCanvas, loadImage } from "@napi-rs/canvas";

/**
 * Detects stamps and signatures in an OCR image, where the page is a single
 * raster and there are no embedded image objects to classify. Colour ink is a
 * strong stamp signal; a signature is a wide, isolated dark mark in the lower
 * part of the page that does not sit in a row of printed words.
 *
 * Coordinates are normalised to the page (0–1) so they survive scaling and
 * rotation between the render used for OCR and the original page.
 */
export type DetectedMark = {
  kind: "stamp" | "signature";
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  /** Mean HSV-style saturation of the mark's ink (0–1). */
  saturation: number;
};

type Region = {
  cells: number[];
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  pixels: number;
  saturationSum: number;
  luminanceSum: number;
};

type Grid = {
  width: number;
  height: number;
  cell: number;
  cols: number;
  rows: number;
  colour: Uint8Array;
  dark: Uint8Array;
  colourPixels: Uint32Array;
  colourSaturation: Float64Array;
  darkPixels: Uint32Array;
  darkLuminance: Float64Array;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function buildGrid(pixels: Uint8ClampedArray, width: number, height: number): Grid {
  const cell = Math.max(6, Math.round(Math.max(width, height) / 120));
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const cells = cols * rows;
  const colourPixels = new Uint32Array(cells);
  const colourSaturation = new Float64Array(cells);
  const darkPixels = new Uint32Array(cells);
  const darkLuminance = new Float64Array(cells);

  for (let y = 0; y < height; y += 1) {
    const rowBase = Math.floor(y / cell) * cols;
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const r = pixels[offset];
      const g = pixels[offset + 1];
      const b = pixels[offset + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const saturation = max === 0 ? 0 : (max - min) / max;
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      const index = rowBase + Math.floor(x / cell);

      // Ignore near-white paper and near-black print; keep coloured ink only.
      if (max - min >= 45 && max >= 80 && luminance >= 25 && min <= 235) {
        colourPixels[index] += 1;
        colourSaturation[index] += saturation;
      }
      if (luminance < 100) {
        darkPixels[index] += 1;
        darkLuminance[index] += luminance;
      }
    }
  }

  const colour = new Uint8Array(cells);
  const dark = new Uint8Array(cells);
  for (let index = 0; index < cells; index += 1) {
    if (colourPixels[index] >= Math.max(6, cell * cell * 0.06)) colour[index] = 1;
    if (darkPixels[index] >= Math.max(6, cell * cell * 0.08)) dark[index] = 1;
  }

  return {
    width,
    height,
    cell,
    cols,
    rows,
    colour,
    dark,
    colourPixels,
    colourSaturation,
    darkPixels,
    darkLuminance,
  };
}

function components(mask: Uint8Array, cols: number, rows: number): Region[] {
  const seen = new Uint8Array(mask.length);
  const found: Region[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    const cells: number[] = [];
    let minCol = cols;
    let maxCol = -1;
    let minRow = rows;
    let maxRow = -1;
    while (stack.length > 0) {
      const index = stack.pop() as number;
      cells.push(index);
      const col = index % cols;
      const row = Math.floor(index / cols);
      if (col < minCol) minCol = col;
      if (col > maxCol) maxCol = col;
      if (row < minRow) minRow = row;
      if (row > maxRow) maxRow = row;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const next = nr * cols + nc;
          if (mask[next] && !seen[next]) {
            seen[next] = 1;
            stack.push(next);
          }
        }
      }
    }
    found.push({
      cells,
      minCol,
      maxCol,
      minRow,
      maxRow,
      pixels: 0,
      saturationSum: 0,
      luminanceSum: 0,
    });
  }
  return found;
}

function regionBox(grid: Grid, region: Region) {
  const x0 = region.minCol * grid.cell;
  const y0 = region.minRow * grid.cell;
  const x1 = Math.min(grid.width, (region.maxCol + 1) * grid.cell);
  const y1 = Math.min(grid.height, (region.maxRow + 1) * grid.cell);
  return { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0 };
}

export type MarkDetectionOptions = {
  /** Recognised words, used to rule out printed text rows as signatures. */
  words?: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }[];
  /** Dimensions the words were measured against (defaults to the image size). */
  pageWidth?: number;
  pageHeight?: number;
};

function normaliseWords(
  words: MarkDetectionOptions["words"],
  pageWidth: number,
  pageHeight: number,
): { x0: number; y0: number; x1: number; y1: number }[] {
  if (!words || words.length === 0 || pageWidth <= 0 || pageHeight <= 0) return [];
  return words
    .filter((word) => /[\p{L}\p{N}]/u.test(word.text) && word.bbox)
    .map((word) => ({
      x0: clamp(word.bbox.x0 / pageWidth, 0, 1),
      y0: clamp(word.bbox.y0 / pageHeight, 0, 1),
      x1: clamp(word.bbox.x1 / pageWidth, 0, 1),
      y1: clamp(word.bbox.y1 / pageHeight, 0, 1),
    }));
}

function overlapArea(
  a: { x0: number; y0: number; x1: number; y1: number },
  b: { x0: number; y0: number; x1: number; y1: number },
): number {
  const width = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const height = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  return width * height;
}

function centeredOnText(
  box: { x0: number; y0: number; x1: number; y1: number },
  words: { x0: number; y0: number; x1: number; y1: number }[],
): boolean {
  if (words.length === 0) return false;
  const area = Math.max((box.x1 - box.x0) * (box.y1 - box.y0), 1e-9);
  let covered = 0;
  for (const word of words) covered += overlapArea(box, word);
  return covered / area > 0.35;
}

function stampMarks(grid: Grid): { marks: DetectedMark[]; boxes: { x0: number; y0: number; x1: number; y1: number }[] } {
  const marks: DetectedMark[] = [];
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const pageArea = grid.width * grid.height;

  for (const region of components(grid.colour, grid.cols, grid.rows)) {
    let coloured = 0;
    let saturationSum = 0;
    for (const index of region.cells) {
      coloured += grid.colourPixels[index];
      saturationSum += grid.colourSaturation[index];
    }
    if (coloured === 0) continue;
    const box = regionBox(grid, region);
    const areaRatio = (box.width * box.height) / pageArea;
    const aspect = box.width / Math.max(box.height, 1);
    const density = coloured / Math.max(box.width * box.height, 1);
    const saturation = saturationSum / coloured;

    if (coloured < Math.max(40, pageArea * 0.0004)) continue;
    if (box.width < grid.width * 0.02 || box.height < grid.height * 0.01) continue;
    if (areaRatio > 0.3 || aspect < 0.35 || aspect > 3) continue;
    if (density < 0.06 || saturation < 0.22) continue;

    const confidence = clamp(
      0.4 + 0.3 * Math.min(1, density / 0.2) + 0.2 * Math.min(1, (saturation - 0.2) / 0.4),
      0.3,
      0.95,
    );
    boxes.push({ x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 });
    marks.push({
      kind: "stamp",
      x: round(box.x0 / grid.width),
      y: round(box.y0 / grid.height),
      width: round(box.width / grid.width),
      height: round(box.height / grid.height),
      confidence: round(confidence),
      saturation: round(saturation),
    });
  }
  return { marks, boxes };
}

function signatureMarks(
  grid: Grid,
  stampBoxes: { x0: number; y0: number; x1: number; y1: number }[],
  wordBoxes: { x0: number; y0: number; x1: number; y1: number }[],
): DetectedMark[] {
  const regions = components(grid.dark, grid.cols, grid.rows).map((region) => {
    let dark = 0;
    let luminanceSum = 0;
    for (const index of region.cells) {
      dark += grid.darkPixels[index];
      luminanceSum += grid.darkLuminance[index];
    }
    const box = regionBox(grid, region);
    return { region, box, dark, luminance: dark > 0 ? luminanceSum / dark : 255 };
  });

  const marks: DetectedMark[] = [];
  for (const candidate of regions) {
    const { box, dark } = candidate;
    const centerY = (box.y0 + box.y1) / 2;
    const aspect = box.width / Math.max(box.height, 1);
    const density = dark / Math.max(box.width * box.height, 1);

    if (centerY < grid.height * 0.45) continue;
    if (box.width > grid.width * 0.6 || box.width < grid.width * 0.06) continue;
    if (box.height > grid.height * 0.15) continue;
    if (aspect < 2.2 || density < 0.05 || density > 0.55) continue;
    if (dark < 60) continue;
    if (candidate.luminance > 95) continue;

    const overlapsStamp = stampBoxes.some(
      (stamp) =>
        box.x0 < stamp.x1 &&
        box.x1 > stamp.x0 &&
        box.y0 < stamp.y1 &&
        box.y1 > stamp.y0,
    );
    if (overlapsStamp) continue;

    const normalBox = {
      x0: box.x0 / grid.width,
      y0: box.y0 / grid.height,
      x1: box.x1 / grid.width,
      y1: box.y1 / grid.height,
    };
    if (centeredOnText(normalBox, wordBoxes)) continue;

    // A signature sits on its own. If several small marks share this baseline it
    // is a printed row of words, not handwriting.
    const tolerance = Math.max(grid.cell * 1.5, grid.height * 0.012);
    const rowMates = regions.filter((other) => {
      if (other === candidate) return false;
      const otherCenter = (other.box.y0 + other.box.y1) / 2;
      return (
        Math.abs(otherCenter - centerY) <= tolerance &&
        other.box.width < grid.width * 0.3 &&
        other.dark >= 40
      );
    }).length;
    if (rowMates >= 3) continue;

    const confidence = clamp(
      0.35 + 0.25 * Math.min(1, density / 0.3) + 0.2 * Math.min(1, (aspect - 2) / 4),
      0.3,
      0.7,
    );
    if (confidence < 0.45) continue;

    marks.push({
      kind: "signature",
      x: round(box.x0 / grid.width),
      y: round(box.y0 / grid.height),
      width: round(box.width / grid.width),
      height: round(box.height / grid.height),
      confidence: round(confidence),
      saturation: 0.04,
    });
  }
  return marks;
}

export async function detectPageMarks(
  buffer: Buffer,
  options: MarkDetectionOptions = {},
): Promise<DetectedMark[]> {
  try {
    const image = await loadImage(buffer);
    const longest = Math.max(image.width, image.height);
    const scale = longest > 1600 ? 1600 / longest : 1;
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image as never, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const grid = buildGrid(pixels, width, height);
    const words = normaliseWords(
      options.words,
      options.pageWidth ?? image.width,
      options.pageHeight ?? image.height,
    );

    const stamps = stampMarks(grid);
    const signatures = signatureMarks(grid, stamps.boxes, words);
    return [...stamps.marks, ...signatures].sort(
      (a, b) => b.width * b.height - a.width * a.height,
    );
  } catch {
    return [];
  }
}

export function summarizeMarks(marks: DetectedMark[]): { stamps: number; signatures: number } {
  let stamps = 0;
  let signatures = 0;
  for (const mark of marks) {
    if (mark.kind === "stamp") stamps += 1;
    else signatures += 1;
  }
  return { stamps, signatures };
}
