import { mergeItemsIntoText, type ExtractedLine, type ExtractedPage } from "./extract";
import { toLogicalText } from "./rtl";

export type TableCell = { text: string; x: number; width: number };
export type TableRow = { cells: TableCell[]; y: number };
export type DetectedTable = {
  page: number;
  rows: TableRow[];
  columns: number;
  confidence: number;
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
      if (columns > 0) {
        for (let column = 0; column < columns; column++) {
          const xs = rows.map((row) => row.cells[column].x);
          if (Math.max(...xs) - Math.min(...xs) > 12) {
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
      tables.push({
        page: page.number,
        rows,
        columns,
        confidence: bordered ? 0.9 : 0.7,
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
