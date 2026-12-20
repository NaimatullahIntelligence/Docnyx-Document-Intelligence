import * as XLSX from "xlsx";

export type ColumnType = "number" | "date" | "text" | "empty";

export type ColumnProfile = {
  name: string;
  type: ColumnType;
  count: number;
  missing: number;
  unique: number;
  numbers?: {
    sum: number;
    mean: number;
    median: number;
    min: number;
    max: number;
    stdDev: number;
  };
  topValues?: { value: string; count: number }[];
};

export type Anomaly = {
  row: number;
  column: string;
  value: number;
  zScore: number;
};

export type SheetAnalysis = {
  name: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnProfile[];
  anomalies: Anomaly[];
  duplicateRows: { row: number; count: number }[];
  missingTotal: number;
  completeness: number;
  timeSeries?: { label: string; value: number }[];
};

export type WorkbookAnalysis = {
  fileName: string;
  sheets: SheetAnalysis[];
  totals: { rows: number; columns: number; numericCells: number; missingCells: number };
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?$|^\d{1,2}\/\d{1,2}\/\d{4}$/;

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

export function parseSheetFile(data: Uint8Array, fileName: string): { name: string; rows: string[][] }[] {
  const buffer = Buffer.from(data);
  const isCsv = /\.csv$/i.test(fileName) || buffer[0] !== 0x50 || buffer[1] !== 0x4b;

  if (isCsv) {
    return [{ name: fileName.replace(/\.csv$/i, "") || "Sheet1", rows: parseCsv(buffer.toString("utf8")) }];
  }

  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  return workbook.SheetNames.map((name) => ({
    name,
    rows: XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], {
      header: 1,
      blankrows: false,
      defval: "",
      raw: false,
    }).map((row) => row.map((cell) => (cell === null || cell === undefined ? "" : String(cell)))),
  }));
}

function detectType(values: string[]): ColumnType {
  const filled = values.filter((value) => value.trim() !== "");
  if (filled.length === 0) return "empty";

  const numeric = filled.filter((value) => value !== "" && !Number.isNaN(Number(value.replace(/[,\s$€£%]/g, ""))));
  if (numeric.length / filled.length > 0.8) return "number";

  const dates = filled.filter((value) => DATE_PATTERN.test(value.trim()) && !Number.isNaN(Date.parse(value)));
  if (dates.length / filled.length > 0.8) return "date";

  return "text";
}

function toNumber(value: string): number | null {
  const cleaned = value.replace(/[,\s$€£]/g, "").replace(/%$/, "");
  if (cleaned === "") return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function analyzeSheet(name: string, rows: string[][]): SheetAnalysis {
  if (rows.length === 0) {
    return {
      name,
      rowCount: 0,
      columnCount: 0,
      columns: [],
      anomalies: [],
      duplicateRows: [],
      missingTotal: 0,
      completeness: 1,
    };
  }

  const header = rows[0].map((cell, index) => (cell.trim() || `Column ${index + 1}`));
  const body = rows.slice(1);
  const columnCount = Math.max(header.length, ...body.map((row) => row.length));

  const columns: ColumnProfile[] = [];
  const anomalies: Anomaly[] = [];

  for (let column = 0; column < columnCount; column++) {
    const values = body.map((row) => row[column] ?? "");
    const filled = values.filter((value) => value.trim() !== "");
    const type = detectType(values);
    const unique = new Set(filled.map((value) => value.trim().toLowerCase()));

    const profile: ColumnProfile = {
      name: header[column] ?? `Column ${column + 1}`,
      type,
      count: filled.length,
      missing: values.length - filled.length,
      unique: unique.size,
    };

    if (type === "number") {
      const numbers = values.map(toNumber).filter((value): value is number => value !== null);
      if (numbers.length > 0) {
        const sum = numbers.reduce((acc, value) => acc + value, 0);
        const mean = sum / numbers.length;
        const sorted = [...numbers].sort((a, b) => a - b);
        const median =
          sorted.length % 2 === 0
            ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
            : sorted[(sorted.length - 1) / 2];
        const variance = numbers.reduce((acc, value) => acc + (value - mean) ** 2, 0) / numbers.length;
        const stdDev = Math.sqrt(variance);

        profile.numbers = {
          sum: round(sum),
          mean: round(mean),
          median: round(median),
          min: sorted[0],
          max: sorted[sorted.length - 1],
          stdDev: round(stdDev),
        };

        if (stdDev > 0) {
          values.forEach((value, rowIndex) => {
            const numeric = toNumber(value);
            if (numeric === null) return;
            const zScore = (numeric - mean) / stdDev;
            if (Math.abs(zScore) >= 3) {
              anomalies.push({
                row: rowIndex + 2,
                column: profile.name,
                value: numeric,
                zScore: Number(zScore.toFixed(2)),
              });
            }
          });
        }
      }
    }

    if (type === "text" && filled.length > 0) {
      const counts = new Map<string, number>();
      for (const value of filled) {
        const key = value.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      profile.topValues = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([value, count]) => ({ value, count }));
    }

    columns.push(profile);
  }

  const seenRows = new Map<string, number>();
  const duplicateRows: { row: number; count: number }[] = [];
  body.forEach((row, index) => {
    const key = row.map((cell) => cell.trim().toLowerCase()).join("|");
    const count = (seenRows.get(key) ?? 0) + 1;
    seenRows.set(key, count);
    if (count === 2) duplicateRows.push({ row: index + 2, count });
  });

  const totalCells = body.length * columnCount;
  const missingTotal = columns.reduce((acc, column) => acc + column.missing, 0);

  const dateColumn = columns.find((column) => column.type === "date");
  const numericColumn = columns.find((column) => column.type === "number");
  let timeSeries: SheetAnalysis["timeSeries"];
  if (dateColumn && numericColumn) {
    const dateIndex = columns.indexOf(dateColumn);
    const numericIndex = columns.indexOf(numericColumn);
    timeSeries = body
      .map((row) => ({
        label: row[dateIndex] ?? "",
        value: toNumber(row[numericIndex] ?? "") ?? 0,
      }))
      .filter((point) => point.label !== "")
      .slice(0, 200);
  }

  return {
    name,
    rowCount: body.length,
    columnCount,
    columns,
    anomalies: anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore)).slice(0, 25),
    duplicateRows,
    missingTotal,
    completeness: totalCells === 0 ? 1 : Number((1 - missingTotal / totalCells).toFixed(3)),
    timeSeries,
  };
}

export function analyzeWorkbook(fileName: string, data: Uint8Array): WorkbookAnalysis {
  const sheets = parseSheetFile(data, fileName).map((sheet) => analyzeSheet(sheet.name, sheet.rows));
  return {
    fileName,
    sheets,
    totals: {
      rows: sheets.reduce((acc, sheet) => acc + sheet.rowCount, 0),
      columns: sheets.reduce((acc, sheet) => acc + sheet.columnCount, 0),
      numericCells: sheets.reduce(
        (acc, sheet) => acc + sheet.columns.filter((column) => column.type === "number").length,
        0,
      ),
      missingCells: sheets.reduce((acc, sheet) => acc + sheet.missingTotal, 0),
    },
  };
}

function round(value: number): number {
  return Number(value.toFixed(4));
}
