import { mergeItemsIntoText, type ExtractedLine, type ExtractedPage } from "./extract";
import { toLogicalText } from "./rtl";

export type TableCell = { text: string; x: number; width: number };
export type TableRow = { cells: TableCell[]; y: number };
export type TableSignals = {
  /** Column starts line up: 1 = perfect, 0 = at the 12pt rejection threshold. */
  alignment: number;
  /** Row baselines follow an even pitch: 1 = perfect, 0 = very irregular. */
  continuity: number;
  /** Page coverage, normalised so a table spanning 60% of the width scores 1. */
  width: number;
  rows: number;
  columns: number;
  /** Final blended confidence, 0.2–0.98. */
  score: number;
};
export type TableMethod = "rules" | "alignment" | "ai";
export type DetectedTable = {
  page: number;
  rows: TableRow[];
  columns: number;
  confidence: number;
  signals?: TableSignals;
  /** How the table was found: ruling lines, column alignment, or AI repair. */
  method?: TableMethod;
  header?: string[];
  /** True when the original page draws ruling lines around the table. */
  bordered: boolean;
};

const MIN_GAP = 9;
const MIN_COLUMNS = 2;
const MAX_COLUMNS = 16;
const MIN_ROWS = 3;
const MAX_COLUMN_DRIFT = 24;

/** Split a line into visual columns using horizontal gaps between text items. */
function splitLineIntoColumns(line: ExtractedLine, visualOrder = false): TableCell[] {
  const cells: { items: ExtractedLine["items"]; x: number; width: number }[] = [];
  let current: { items: ExtractedLine["items"]; x: number; width: number } | null = null;
  for (const item of line.items) {
    if (!current) {
      current = { items: [item], x: item.x, width: item.width };
      continue;
    }
    const gap = item.x - (current.x + current.width);
    if (gap >= MIN_GAP) {
      cells.push(current);
      current = { items: [item], x: item.x, width: item.width };
    } else {
      current.items.push(item);
      current.width = Math.max(current.width, item.x + item.width - current.x);
    }
  }
  if (current) cells.push(current);
  return cells.map((cell) => ({
    x: cell.x,
    width: cell.width,
    text: toLogicalText(mergeItemsIntoText(cell.items), visualOrder),
  }));
}

function hasRuling(
  page: ExtractedPage,
  left: number,
  right: number,
  top: number,
  bottom: number,
): boolean {
  const rects = page.thinRects ?? [];
  return rects.some((rect) => {
    const width = rect.x1 - rect.x0;
    const height = rect.y1 - rect.y0;
    const y = (rect.y0 + rect.y1) / 2;
    const horizontal = width > (right - left) * 0.5 && height <= 2.6;
    return (
      horizontal &&
      y >= bottom - 4 &&
      y <= top + 4 &&
      rect.x0 <= right + 4 &&
      rect.x1 >= left - 4
    );
  });
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Scores how much the geometry supports a real table: ruling lines, evenly
 * spaced rows, consistent column starts and a width that spans the page.
 */
function confidenceSignals(
  rows: TableRow[],
  columns: number,
  maxDeviation: number,
  pageWidth: number,
  tableWidth: number,
  bordered: boolean,
): TableSignals {
  const alignment = Math.max(0, 1 - maxDeviation / 12);
  const ys = rows.map((row) => row.y).sort((a, b) => b - a);
  const gaps = ys.slice(1).map((y, index) => ys[index] - y).filter((gap) => gap > 0);
  const pitch = median(gaps);
  const jitter =
    gaps.length > 0 ? gaps.reduce((sum, gap) => sum + Math.abs(gap - pitch), 0) / gaps.length : 0;
  const continuity = pitch > 0 ? Math.max(0, 1 - jitter / (pitch * 0.4)) : 0.4;
  const width = Math.min(1, tableWidth / Math.max(pageWidth, 1) / 0.6);

  let score = 0.3 + 0.2 * alignment + 0.12 * continuity + 0.06 * width;
  if (bordered) score += 0.32;
  if (columns > 10) score -= 0.05;
  score = Math.min(0.98, Math.max(0.2, score));

  return {
    alignment: round(alignment),
    continuity: round(continuity),
    width: round(width),
    rows: rows.length,
    columns,
    score: round(score),
  };
}

type RawRow = {
  cells: TableCell[];
  y: number;
  fontSize: number;
  /** Text that belongs to the row but sits on a wrapped second line. */
  extra?: TableCell[];
};

function medianFontSize(rows: RawRow[]): number {
  const sizes = rows.map((row) => row.fontSize).filter((size) => size > 0).sort((a, b) => a - b);
  if (sizes.length === 0) return 10;
  return sizes[Math.floor(sizes.length / 2)];
}

/**
 * Cluster cell start positions into shared columns. Unlike requiring an equal
 * cell count on every row, this keeps tables that contain blank cells (a row
 * simply has fewer cells) and cells that drift a few points between rows.
 */
function clusterColumns(rows: RawRow[]): { centers: number[]; counts: number[]; tolerance: number } {
  const tolerance = Math.max(8, medianFontSize(rows) * 1.4);
  const starts = rows.flatMap((row) => row.cells.map((cell) => cell.x)).sort((a, b) => a - b);
  const centers: number[] = [];
  const counts: number[] = [];

  for (const start of starts) {
    const index = centers.length - 1;
    if (index >= 0 && start - centers[index] <= tolerance) {
      centers[index] = (centers[index] * counts[index] + start) / (counts[index] + 1);
      counts[index] += 1;
    } else {
      centers.push(start);
      counts.push(1);
    }
  }

  return { centers, counts, tolerance };
}

function nearestColumn(centers: number[], x: number): number {
  let nearest = 0;
  let best = Infinity;
  for (let index = 0; index < centers.length; index++) {
    const distance = Math.abs(centers[index] - x);
    if (distance < best) {
      best = distance;
      nearest = index;
    }
  }
  return nearest;
}

/**
 * Collect consecutive multi-cell lines into table blocks. A single-cell line
 * close below a row and inside the table's span is a wrapped continuation of
 * that row rather than the end of the table.
 */
function collectBlocks(bodyLines: ExtractedLine[], page: ExtractedPage): RawRow[][] {
  const blocks: RawRow[][] = [];
  let block: RawRow[] = [];
  let pitch = 0;
  let tableLeft = Infinity;
  let tableRight = -Infinity;

  const reset = () => {
    block = [];
    pitch = 0;
    tableLeft = Infinity;
    tableRight = -Infinity;
  };

  const flush = () => {
    if (block.length >= MIN_ROWS) blocks.push(block);
    reset();
  };

  for (const line of bodyLines) {
    const cells = splitLineIntoColumns(line, page.visualOrder).filter((cell) => cell.text.length > 0);
    const previous = block[block.length - 1];
    const maxGap = Math.max(24, (pitch || line.fontSize * 1.8) * 2);

    if (cells.length >= MIN_COLUMNS && cells.length <= MAX_COLUMNS) {
      if (previous && previous.y - line.y > maxGap) flush();
      if (block.length === 0) {
        tableLeft = line.x;
        tableRight = line.x + line.width;
      } else {
        const gap = block[block.length - 1].y - line.y;
        if (previous && gap > 0) pitch = pitch ? (pitch * 3 + gap) / 4 : gap;
        tableLeft = Math.min(tableLeft, line.x);
        tableRight = Math.max(tableRight, line.x + line.width);
      }
      block.push({ cells, y: line.y, fontSize: line.fontSize });
      continue;
    }

    const single = cells.length === 1 ? cells[0] : null;
    const withinSpan =
      single !== null && single.x >= tableLeft - 8 && single.x <= tableRight + 8;
    const near = Boolean(previous) && previous!.y - line.y > 0 && previous!.y - line.y <= maxGap;
    if (single && withinSpan && near) {
      previous!.extra = [...(previous!.extra ?? []), single];
      continue;
    }

    flush();
  }

  flush();
  return blocks;
}

export function detectTables(pages: ExtractedPage[]): DetectedTable[] {
  const tables: DetectedTable[] = [];

  for (const page of pages) {
    const bodyLines = page.lines.filter(
      (line) => line.y >= page.height * 0.12 && line.y <= page.height * 0.9,
    );

    for (const rawRows of collectBlocks(bodyLines, page)) {
      const { centers, counts } = clusterColumns(rawRows);
      if (centers.length < MIN_COLUMNS || centers.length > MAX_COLUMNS) continue;
      // Ignore a "column" that only appears once inside a multi-row block.
      const solid = centers.filter((_, index) => counts[index] >= Math.min(2, rawRows.length));
      if (solid.length < MIN_COLUMNS) continue;

      let maxDeviation = 0;
      const mapped: TableRow[] = [];
      for (const row of rawRows) {
        const values = new Array<string>(centers.length).fill("");
        const place = (cell: TableCell) => {
          const index = nearestColumn(centers, cell.x);
          maxDeviation = Math.max(maxDeviation, Math.abs(centers[index] - cell.x));
          values[index] = values[index] ? `${values[index]} ${cell.text}` : cell.text;
        };
        row.cells.forEach(place);
        (row.extra ?? []).forEach(place);
        mapped.push({
          y: row.y,
          cells: values.map((text, index) => ({ text, x: centers[index], width: 0 })),
        });
      }

      if (maxDeviation > MAX_COLUMN_DRIFT) continue;

      // Every block needs mostly multi-cell rows or it is just spaced prose.
      const multiCellRows = mapped.filter(
        (row) => row.cells.filter((cell) => cell.text.length > 0).length >= MIN_COLUMNS,
      ).length;
      if (multiCellRows < Math.max(MIN_ROWS, Math.ceil(mapped.length * 0.6))) continue;

      const columns = centers.length;
      const cells = rawRows.flatMap((row) => row.cells);
      const left = Math.min(...cells.map((cell) => cell.x));
      const right = Math.max(...cells.map((cell) => cell.x + cell.width));
      const top = Math.max(...mapped.map((row) => row.y));
      const bottom = Math.min(...mapped.map((row) => row.y));
      const bordered = hasRuling(page, left, right, top, bottom);

      const header = mapped[0].cells.map((cell) => cell.text);
      const signals = confidenceSignals(
        mapped,
        columns,
        maxDeviation,
        page.width,
        right - left,
        bordered,
      );
      tables.push({
        page: page.number,
        rows: mapped,
        columns,
        confidence: signals.score,
        signals,
        method: bordered ? "rules" : "alignment",
        header,
        bordered,
      });
    }
  }

  return tables;
}

export function tablesToMatrix(table: DetectedTable): string[][] {
  return table.rows.map((row) => row.cells.map((cell) => cell.text));
}
