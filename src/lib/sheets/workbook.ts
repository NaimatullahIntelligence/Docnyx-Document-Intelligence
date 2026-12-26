import ExcelJS from "exceljs";

export type CoercedCell = {
  value: string | number;
  /** Excel number format to apply when value is numeric. */
  format?: string;
  numeric: boolean;
};

const CURRENCY = "(?:US\\$|USD|EUR|GBP|SAR|AED|Rs\\.?|₹|\\$|€|£)";
const CURRENCY_PREFIX = new RegExp(`^(${CURRENCY})\\s*(-?[0-9][0-9,]*(?:\\.[0-9]+)?)$`, "i");
const CURRENCY_SUFFIX = new RegExp(`^(-?[0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(${CURRENCY})$`, "i");
const PLAIN_NUMBER = /^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/;

type ParsedNumber = { value: number; currency?: string; decimals: number };

function parseNumberToken(token: string): ParsedNumber | null {
  const trimmed = token.trim();
  let currency: string | undefined;
  let numberPart = trimmed;

  const prefix = CURRENCY_PREFIX.exec(trimmed);
  const suffix = prefix ? null : CURRENCY_SUFFIX.exec(trimmed);
  if (prefix) {
    currency = prefix[1];
    numberPart = prefix[2];
  } else if (suffix) {
    currency = suffix[2];
    numberPart = suffix[1];
  }

  if (!PLAIN_NUMBER.test(numberPart)) return null;

  const digits = numberPart.replace(/[^\d]/g, "");
  if (digits.length > 15) return null;

  // Leading zeros carry meaning (reference codes, part numbers) so keep them text.
  const integerPart = numberPart.replace(/^-/, "").split(".")[0];
  if (/^0\d+$/.test(integerPart)) return null;

  const value = Number(numberPart.replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;

  const decimals = (numberPart.split(".")[1] ?? "").length;
  return { value, currency, decimals };
}

function numberFormat(decimals: number): string {
  return `#,##0${decimals > 0 ? `.${"0".repeat(decimals)}` : ""}`;
}

/**
 * Turn a text cell into a typed Excel value where that is unambiguous.
 * Numbers, thousands separators, currency (prefix or suffix), percentages and
 * accounting negatives in parentheses become numeric; anything else stays text
 * so nothing is invented or mangled.
 */
export function coerceCell(text: string): CoercedCell {
  const raw = text.replace(/[\u00a0\u202f]/g, " ").trim();
  if (!raw) return { value: "", numeric: false };

  let body = raw;
  let negative = false;
  const parens = /^\((.*)\)(%?)$/.exec(raw);
  if (parens) {
    body = `${parens[1]}${parens[2]}`;
    negative = true;
  }

  const percent = /^(.*?)\s*%$/.exec(body);
  if (percent) {
    const parsed = parseNumberToken(percent[1]);
    if (parsed && !parsed.currency) {
      const decimals = parsed.decimals;
      const value = (negative ? -parsed.value : parsed.value) / 100;
      return {
        value,
        format: `0${decimals > 0 ? `.${"0".repeat(decimals)}` : ""}%`,
        numeric: true,
      };
    }
    return { value: raw, numeric: false };
  }

  const parsed = parseNumberToken(body);
  if (!parsed) return { value: raw, numeric: false };

  const value = negative ? -parsed.value : parsed.value;
  const base = numberFormat(parsed.decimals);
  return {
    value,
    format: parsed.currency ? `"${parsed.currency}"${base}` : base,
    numeric: true,
  };
}

/**
 * Add a worksheet built from a text matrix, typing unambiguous numeric cells
 * and sizing columns to their content instead of one fixed width.
 */
export function addSheetFromMatrix(
  workbook: ExcelJS.Workbook,
  name: string,
  matrix: (string | number)[][],
  widths?: number[],
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(name.slice(0, 31));
  const coerced = matrix.map((row) =>
    row.map((cell) => (typeof cell === "number" ? { value: cell, numeric: true } : coerceCell(cell))),
  );
  coerced.forEach((row) => sheet.addRow(row.map((cell) => (cell.value === "" ? null : cell.value))));
  coerced.forEach((row, rowIndex) => {
    row.forEach((cell, columnIndex) => {
      if ("format" in cell && cell.format) sheet.getCell(rowIndex + 1, columnIndex + 1).numFmt = cell.format;
    });
  });
  const width = Math.max(0, ...matrix.map((row) => row.length));
  sheet.columns = Array.from({ length: width }, (_, columnIndex) => {
    if (widths?.[columnIndex]) return { width: widths[columnIndex] };
    const longest = Math.max(0, ...coerced.map((row) => String(row[columnIndex]?.value ?? "").length));
    return { width: Math.min(48, Math.max(9, longest + 2)) };
  });
  return sheet;
}

export async function writeWorkbook(workbook: ExcelJS.Workbook): Promise<Uint8Array> {
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}

export function newWorkbook(): ExcelJS.Workbook {
  return new ExcelJS.Workbook();
}

/** Read every sheet of an .xlsx file as formatted string rows (exceljs). */
export async function readWorkbookRows(
  data: Uint8Array,
): Promise<{ name: string; rows: string[][] }[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(data) as never);
  return workbook.worksheets.map((sheet) => {
    const rows: string[][] = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values: string[] = [];
      const cells = row.values as unknown[];
      for (let i = 1; i < cells.length; i++) values.push(cellToString(cells[i]));
      while (values.length && values[values.length - 1] === "") values.pop();
      if (values.some((v) => v !== "")) rows.push(values);
    });
    return { name: sheet.name, rows };
  });
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("result" in obj) return cellToString(obj.result);
    if ("text" in obj) return String(obj.text ?? "");
    if (Array.isArray(obj.richText))
      return obj.richText.map((part) => String((part as Record<string, unknown>).text ?? "")).join("");
    if ("hyperlink" in obj) return String(obj.text ?? obj.hyperlink ?? "");
    return "";
  }
  return String(value);
}
