import * as XLSX from "xlsx";
import type { ExtractedPdf } from "./extract";
import { detectTables, tablesToMatrix } from "./tables";
import { sheetFromMatrix } from "@/lib/sheets/workbook";

export function pdfToWorkbook(pdf: ExtractedPdf, detected = detectTables(pdf.pages)): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const tables = detected;

  tables.forEach((table, index) => {
    const sheet = sheetFromMatrix(tablesToMatrix(table));
    XLSX.utils.book_append_sheet(workbook, sheet, `Table ${index + 1} (p${table.page})`);
  });

  const textRows: string[][] = [["Page", "Text"]];
  for (const page of pdf.pages) {
    for (const line of page.lines) textRows.push([String(page.number), line.text]);
  }
  XLSX.utils.book_append_sheet(workbook, sheetFromMatrix(textRows), "Extracted Text");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  return new Uint8Array(buffer);
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Tabular CSV: when real tables are found they become the columns (matching the
 * XLSX export), otherwise the page text lines are written as before.
 */
export function textToCsv(pdf: ExtractedPdf, detected = detectTables(pdf.pages)): string {
  const tables = detected;

  if (tables.length > 0) {
    const maxColumns = Math.max(...tables.map((table) => table.columns));
    const rows: string[][] = [];
    const header = ["page", "table"];
    for (let index = 0; index < maxColumns; index++) header.push(`column ${index + 1}`);
    rows.push(header);

    tables.forEach((table, tableIndex) => {
      for (const row of tablesToMatrix(table)) {
        const values = new Array<string>(maxColumns).fill("");
        row.forEach((cell, index) => {
          if (index < maxColumns) values[index] = cell;
        });
        rows.push([String(table.page), String(tableIndex + 1), ...values]);
      }
    });
    return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
  }

  const rows: string[][] = [["page", "text"]];
  for (const page of pdf.pages) {
    for (const line of page.lines) {
      rows.push([String(page.number), line.text.replace(/"/g, '""')]);
    }
  }
  return rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
}
