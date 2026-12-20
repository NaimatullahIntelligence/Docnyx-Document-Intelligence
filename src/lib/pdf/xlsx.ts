import * as XLSX from "xlsx";
import type { ExtractedPdf } from "./extract";
import { detectTables, tablesToMatrix } from "./tables";

export function pdfToWorkbook(pdf: ExtractedPdf): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const tables = detectTables(pdf.pages);

  tables.forEach((table, index) => {
    const matrix = tablesToMatrix(table);
    const sheet = XLSX.utils.aoa_to_sheet(matrix);
    sheet["!cols"] = matrix[0].map(() => ({ wch: 24 }));
    XLSX.utils.book_append_sheet(workbook, sheet, `Table ${index + 1} (p${table.page})`);
  });

  const textRows: (string | number)[][] = [["Page", "Text"]];
  for (const page of pdf.pages) {
    for (const line of page.lines) textRows.push([page.number, line.text]);
  }
  const textSheet = XLSX.utils.aoa_to_sheet(textRows);
  textSheet["!cols"] = [{ wch: 8 }, { wch: 110 }];
  XLSX.utils.book_append_sheet(workbook, textSheet, "Extracted Text");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  return new Uint8Array(buffer);
}

export function textToCsv(pdf: ExtractedPdf): string {
  const rows: string[][] = [["page", "text"]];
  for (const page of pdf.pages) {
    for (const line of page.lines) {
      rows.push([String(page.number), line.text.replace(/"/g, '""')]);
    }
  }
  return rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
}
