import type { OcrExportPage } from "./exports";

export type OcrTable = {
  page: number;
  rows: string[][];
  columns: number;
  confidence: number;
};

type BoxWord = {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

type Row = {
  y: number;
  height: number;
  cells: { text: string; x: number }[];
};

const MIN_COLUMNS = 2;
const MIN_ROWS = 2;
const MAX_COLUMNS = 16;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function groupWordsIntoRows(words: BoxWord[]): { y: number; height: number; words: BoxWord[] }[] {
  const sorted = [...words].sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
  const heights = sorted.map((word) => word.y1 - word.y0).filter((value) => value > 0);
  const tolerance = Math.max(4, median(heights) * 0.6);
  const rows: { y: number; height: number; words: BoxWord[] }[] = [];

  for (const word of sorted) {
    const center = (word.y0 + word.y1) / 2;
    const last = rows[rows.length - 1];
    if (last && Math.abs(center - last.y) <= tolerance) {
      last.words.push(word);
      last.y = (last.y * (last.words.length - 1) + center) / last.words.length;
      last.height = Math.max(last.height, word.y1 - word.y0);
    } else {
      rows.push({ y: center, height: word.y1 - word.y0, words: [word] });
    }
  }

  return rows;
}

const ARABIC_LETTER = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g;
const LATIN_LETTER = /[A-Za-z]/g;

/**
 * Word boxes are laid out left-to-right, which puts the words of a
 * right-to-left cell in reverse reading order. Restore logical order for
 * RTL-dominant cells by reversing the word sequence (the words themselves are
 * already logical from the recogniser).
 */
function orientCellText(text: string): string {
  const arabic = (text.match(ARABIC_LETTER) ?? []).length;
  const latin = (text.match(LATIN_LETTER) ?? []).length;
  if (arabic === 0 || arabic < latin) return text;
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return text;
  return words.reverse().join(" ");
}

function splitRowIntoColumns(
  row: { height: number; words: BoxWord[] },
  medianHeight: number,
): { text: string; x: number }[] {
  const ordered = [...row.words].sort((a, b) => a.x0 - b.x0);
  const threshold = Math.max(8, medianHeight * 1.8);
  const cells: { text: string; x: number }[] = [];
  let current: { text: string; x: number; end: number } | null = null;

  for (const word of ordered) {
    if (!current) {
      current = { text: word.text, x: word.x0, end: word.x1 };
      continue;
    }
    const gap = word.x0 - current.end;
    if (gap > threshold) {
      cells.push({ text: current.text, x: current.x });
      current = { text: word.text, x: word.x0, end: word.x1 };
    } else {
      current.text = `${current.text} ${word.text}`;
      current.end = Math.max(current.end, word.x1);
    }
  }
  if (current) cells.push({ text: current.text, x: current.x });
  return cells.map((cell) => ({
    text: orientCellText(cell.text.replace(/\s+/g, " ").trim()),
    x: cell.x,
  }));
}

/** Cluster cell start positions into shared table columns. */
function alignRows(rows: Row[], tolerance: number): { rows: string[][]; columns: number } {
  const starts = rows.flatMap((row) => row.cells.map((cell) => cell.x)).sort((a, b) => a - b);
  const columns: number[] = [];
  for (const start of starts) {
    const last = columns[columns.length - 1];
    if (last === undefined || Math.abs(start - last) > tolerance) {
      columns.push(start);
    } else {
      columns[columns.length - 1] = (last * 2 + start) / 3;
    }
  }

  const matrix = rows.map((row) => {
    const values = new Array<string>(columns.length).fill("");
    for (const cell of row.cells) {
      let nearest = 0;
      let best = Infinity;
      for (let index = 0; index < columns.length; index++) {
        const distance = Math.abs(columns[index] - cell.x);
        if (distance < best) {
          best = distance;
          nearest = index;
        }
      }
      values[nearest] = values[nearest] ? `${values[nearest]} ${cell.text}` : cell.text;
    }
    return values;
  });

  const filled = matrix.reduce((count, row) => count + row.filter(Boolean).length, 0);
  return { rows: matrix, columns: Math.max(columns.length, filled > 0 ? 1 : 0) };
}

function detectPageTables(page: OcrExportPage): OcrTable[] {
  const words: BoxWord[] = (page.words ?? [])
    .filter((word) => word.text.trim().length > 0 && word.bbox)
    .map((word) => ({
      text: word.text.trim(),
      x0: word.bbox.x0,
      y0: word.bbox.y0,
      x1: word.bbox.x1,
      y1: word.bbox.y1,
    }));
  if (words.length < MIN_COLUMNS * MIN_ROWS) return [];

  const grouped = groupWordsIntoRows(words);
  const medianHeight = median(
    words.map((word) => word.y1 - word.y0).filter((value) => value > 0),
  );
  const columnTolerance = Math.max(8, medianHeight * 1.4);

  const candidates: Row[] = [];
  for (const row of grouped) {
    const cells = splitRowIntoColumns(row, medianHeight);
    candidates.push({ y: row.y, height: row.height, cells });
  }

  const tables: OcrTable[] = [];
  let block: Row[] = [];

  const flush = () => {
    if (block.length >= MIN_ROWS) {
      const aligned = alignRows(block, columnTolerance);
      const columns = Math.max(...aligned.rows.map((row) => row.filter(Boolean).length));
      const nonEmptyCells = aligned.rows.reduce(
        (count, row) => count + row.filter(Boolean).length,
        0,
      );
      if (columns >= MIN_COLUMNS && columns <= MAX_COLUMNS) {
        const density = nonEmptyCells / (aligned.rows.length * aligned.columns);
        const consistency =
          aligned.rows.filter((row) => row.filter(Boolean).length >= MIN_COLUMNS).length /
          aligned.rows.length;
        tables.push({
          page: page.number,
          rows: aligned.rows,
          columns: aligned.columns,
          confidence: Math.min(
            1,
            density * 0.4 + consistency * 0.4 + Math.min(aligned.rows.length / 8, 1) * 0.2,
          ),
        });
      }
    }
    block = [];
  };

  for (const row of candidates) {
    const columns = row.cells.filter((cell) => cell.text.length > 0).length;
    if (columns >= MIN_COLUMNS && columns <= MAX_COLUMNS) {
      block.push(row);
    } else {
      flush();
    }
  }
  flush();

  return tables;
}

/** Finds table-like blocks across pages from OCR word boxes. */
export function detectOcrTables(pages: OcrExportPage[]): OcrTable[] {
  return pages.flatMap((page) => detectPageTables(page));
}

export function ocrTablesToSheet(table: OcrTable): (string | number)[][] {
  return table.rows.map((row) => {
    const values: (string | number)[] = row.map((cell) => {
      if (!cell) return "";
      // Preserve numeric cells as numbers when they are unambiguous.
      const numeric = cell.replace(/,/g, "");
      if (/^-?\d+(\.\d+)?$/.test(numeric) && numeric.length <= 15) {
        return Number(numeric);
      }
      return cell;
    });
    return values;
  });
}
