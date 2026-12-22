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
};

const MIN_GAP = 9;
const MIN_COLUMNS = 2;
const MIN_ROWS = 2;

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
  return cells.map((c) => ({
    x: c.x,
    width: c.width,
    text: toLogicalText(mergeItemsIntoText(c.items), visualOrder),
  }));
}

export function detectTables(pages: ExtractedPage[]): DetectedTable[] {
  const tables: DetectedTable[] = [];

  for (const page of pages) {
    const blocks: TableRow[][] = [];
    let block: TableRow[] = [];
    let expected: number | null = null;

    for (const line of page.lines) {
      const cells = splitLineIntoColumns(line, page.visualOrder);
      if (cells.length >= MIN_COLUMNS && cells.every((c) => c.text.length > 0)) {
        if (expected === null) expected = cells.length;
        const similar = Math.abs(cells.length - expected) <= 1;
        if (similar) {
          block.push({ cells, y: line.y });
          expected = expected ?? cells.length;
        } else {
          if (block.length >= MIN_ROWS) blocks.push(block);
          block = [{ cells, y: line.y }];
          expected = cells.length;
        }
      } else {
        if (block.length >= MIN_ROWS) blocks.push(block);
        block = [];
        expected = null;
      }
    }
    if (block.length >= MIN_ROWS) blocks.push(block);

    for (const rows of blocks) {
      const columns = Math.max(...rows.map((r) => r.cells.length));
      const header = rows[0].cells.map((c) => c.text);
      const consistency =
        rows.reduce((acc, r) => acc + r.cells.length, 0) / (rows.length * columns);
      tables.push({
        page: page.number,
        rows,
        columns,
        confidence: Math.min(1, consistency * 0.7 + Math.min(rows.length / 8, 1) * 0.3),
        header,
      });
    }
  }

  return tables;
}

export function tablesToMatrix(table: DetectedTable): string[][] {
  return table.rows.map((row) => {
    const values = row.cells.map((c) => c.text);
    while (values.length < table.columns) values.push("");
    return values;
  });
}
