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
const MIN_ROWS = 3;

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

export function detectTables(pages: ExtractedPage[]): DetectedTable[] {
  const tables: DetectedTable[] = [];

  for (const page of pages) {
    const bodyLines = page.lines.filter(
      (line) => line.y >= page.height * 0.12 && line.y <= page.height * 0.9,
    );
    const blocks: TableRow[][] = [];
    let block: TableRow[] = [];
    let expected: number | null = null;

    const close = () => {
      if (block.length >= MIN_ROWS) blocks.push(block);
      block = [];
      expected = null;
    };

    for (const line of bodyLines) {
      const cells = splitLineIntoColumns(line, page.visualOrder);
      const usable =
        cells.length >= MIN_COLUMNS &&
        cells.every((cell) => cell.text.length > 0) &&
        cells.length <= 16;
      if (usable) {
        if (expected === null) {
          expected = cells.length;
          block = [{ cells, y: line.y }];
        } else if (cells.length === expected) {
          block.push({ cells, y: line.y });
        } else {
          close();
          expected = cells.length;
          block = [{ cells, y: line.y }];
        }
      } else {
        close();
      }
    }
    close();

    for (const rows of blocks) {
      const columns = rows[0].cells.length;
      if (rows.some((row) => row.cells.length !== columns)) continue;
      // Column starts must line up across rows (within 12pt).
      let maxDeviation = 0;
      if (columns > 0) {
        for (let column = 0; column < columns; column++) {
          const xs = rows.map((row) => row.cells[column].x);
          maxDeviation = Math.max(maxDeviation, Math.max(...xs) - Math.min(...xs));
          if (maxDeviation > 12) {
            rows.length = 0;
            break;
          }
        }
      }
      if (rows.length < MIN_ROWS) continue;

      const left = Math.min(...rows.flatMap((row) => row.cells.map((cell) => cell.x)));
      const right = Math.max(...rows.flatMap((row) => row.cells.map((cell) => cell.x + cell.width)));
      const top = Math.max(...rows.map((row) => row.y));
      const bottom = Math.min(...rows.map((row) => row.y));
      const bordered = hasRuling(page, left, right, top, bottom);
      if (!bordered && rows.length < MIN_ROWS) continue;

      const header = rows[0].cells.map((cell) => cell.text);
      const signals = confidenceSignals(rows, columns, maxDeviation, page.width, right - left, bordered);
      tables.push({
        page: page.number,
        rows,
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
