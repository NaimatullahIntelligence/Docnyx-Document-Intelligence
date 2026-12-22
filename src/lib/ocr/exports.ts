import * as XLSX from "xlsx";
import type { OcrParagraph } from "@/lib/ocr";
import { detectOcrTables, ocrTablesToSheet } from "./tables";

export type ExportWord = {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
};

export type ExportMark = {
  kind: "stamp" | "signature";
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  saturation: number;
};

export type OcrExportPage = {
  number: number;
  text: string;
  confidence: number;
  source?: "native" | "ocr";
  paragraphs?: OcrParagraph[];
  words?: ExportWord[];
  marks?: ExportMark[];
  width?: number;
  height?: number;
  language?: string;
  /** Tables already extracted by a vision model (rows of cells). */
  tables?: string[][][];
};

export type OcrExportOptions = {
  title?: string;
  language?: string;
};

export function exportPageParagraphs(page: OcrExportPage): string[] {
  const structured = (page.paragraphs ?? [])
    .map((paragraph) => paragraph.text.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (structured.length > 0) return structured;

  return page.text
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildOcrHtml(pages: OcrExportPage[], options: OcrExportOptions = {}): string {
  const title = escapeHtml(options.title ?? "OCR document");
  const total = pages.length;
  const body = pages
    .map((page) => {
      const paragraphs = exportPageParagraphs(page);
      const content = paragraphs.length
        ? paragraphs.map((text) => `<p dir="auto">${escapeHtml(text)}</p>`).join("\n")
        : `<p class="empty" dir="auto">(no text detected)</p>`;
      const meta = page.source === "native" ? "native text" : `OCR ${page.confidence.toFixed(0)}%`;
      return `<section class="page" id="page-${page.number}">
<header><span>Page ${page.number}</span><span>${meta}</span></header>
${content}
</section>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 2rem 1rem; font-family: -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif; background: #fff; color: #111; line-height: 1.6; }
  main { max-width: 820px; margin: 0 auto; }
  .page { margin: 0 auto 2.5rem; padding: 1.5rem; border: 1px solid #e5e7eb; border-radius: 12px; }
  .page header { display: flex; justify-content: space-between; font-size: .75rem; color: #6b7280; margin-bottom: 1rem; }
  .page p { margin: 0 0 .75rem; white-space: pre-wrap; }
  .page p.empty { color: #9ca3af; font-style: italic; }
  @media (prefers-color-scheme: dark) { body { background: #0b0f14; color: #e5e7eb; } .page { border-color: #1f2937; } }
  @media print { body { padding: 0; } .page { border: 0; border-radius: 0; page-break-after: always; } }
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

export function buildOcrMarkdown(pages: OcrExportPage[], options: OcrExportOptions = {}): string {
  const lines: string[] = [];
  if (options.title) lines.push(`# ${options.title}`, "");
  const multi = pages.length > 1;

  for (const page of pages) {
    if (multi) lines.push(`## Page ${page.number}`, "");
    const paragraphs = exportPageParagraphs(page);
    if (paragraphs.length === 0) {
      lines.push("*(no text detected)*", "");
    } else {
      for (const paragraph of paragraphs) {
        lines.push(paragraph, "");
      }
    }
    if (multi && page.number !== pages[pages.length - 1].number) {
      lines.push("---", "");
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}

export function exportPageLines(page: OcrExportPage): string[] {
  const structured = (page.paragraphs ?? []).flatMap((paragraph) =>
    (paragraph.lines ?? []).map((line) => line.text.replace(/\s+/g, " ").trim()),
  );
  const lines = structured.length > 0
    ? structured
    : page.text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim());
  return lines.filter(Boolean);
}

type SheetTable = { page: number; rows: string[][]; columns: number; confidence: number };

function collectTables(pages: OcrExportPage[]): SheetTable[] {
  const provided: SheetTable[] = pages.flatMap((page) =>
    (page.tables ?? [])
      .filter((rows) => rows.length >= 2 && Math.max(...rows.map((row) => row.length)) >= 2)
      .map((rows) => {
        const columns = Math.max(...rows.map((row) => row.length));
        return {
          page: page.number,
          rows: rows.map((row) => {
            const values = [...row];
            while (values.length < columns) values.push("");
            return values;
          }),
          columns,
          confidence: 1,
        };
      }),
  );
  const detected: SheetTable[] = detectOcrTables(pages).map((table) => ({
    page: table.page,
    rows: table.rows,
    columns: table.columns,
    confidence: table.confidence,
  }));
  return [...provided, ...detected];
}

export function exportTableCount(pages: OcrExportPage[]): number {
  return collectTables(pages).length;
}

export function buildOcrXlsx(pages: OcrExportPage[], options: OcrExportOptions = {}): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const tables = collectTables(pages);

  tables.slice(0, 20).forEach((table, index) => {
    const sheet = XLSX.utils.aoa_to_sheet(ocrTablesToSheet(table));
    const width = Math.max(1, table.columns);
    sheet["!cols"] = Array.from({ length: width }, () => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(workbook, sheet, `Table ${index + 1} (p${table.page})`);
  });

  const textRows: (string | number)[][] = [["Page", "Line", "Text"]];
  for (const page of pages) {
    for (const [index, line] of exportPageLines(page).entries()) {
      textRows.push([page.number, index + 1, line]);
    }
  }
  const textSheet = XLSX.utils.aoa_to_sheet(textRows);
  textSheet["!cols"] = [{ wch: 8 }, { wch: 8 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(workbook, textSheet, "Extracted Text");

  const meta = Object.entries({
    name: options.title ?? "OCR document",
    language: options.language ?? "",
    pages: pages.length,
    tables: tables.length,
    generatedBy: "DOCNYX",
  });
  const metaSheet = XLSX.utils.aoa_to_sheet([["Field", "Value"], ...meta]);
  metaSheet["!cols"] = [{ wch: 16 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(workbook, metaSheet, "Document");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  return new Uint8Array(buffer);
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function buildOcrCsv(pages: OcrExportPage[]): string {
  const tables = collectTables(pages);
  const rows: string[][] = [];

  if (tables.length > 0) {
    const maxColumns = Math.max(...tables.map((table) => table.columns));
    const header = ["page", "table"];
    for (let index = 0; index < maxColumns; index++) header.push(`column ${index + 1}`);
    rows.push(header);
    tables.forEach((table, tableIndex) => {
      table.rows.forEach((row) => {
        const values = new Array<string>(maxColumns).fill("");
        row.forEach((cell, index) => {
          if (index < maxColumns) values[index] = cell;
        });
        rows.push([String(table.page), String(tableIndex + 1), ...values]);
      });
    });
  } else {
    rows.push(["page", "line", "text"]);
    for (const page of pages) {
      exportPageLines(page).forEach((line, index) => {
        rows.push([String(page.number), String(index + 1), line]);
      });
    }
  }

  return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

export function buildOcrJson(pages: OcrExportPage[], options: OcrExportOptions = {}): string {
  const document = {
    name: options.title ?? "OCR document",
    language: options.language ?? null,
    pages: pages.length,
    generatedBy: "DOCNYX",
  };
  const payload = {
    document,
    pages: pages.map((page) => ({
      number: page.number,
      source: page.source ?? "ocr",
      language: page.language ?? null,
      confidence: Number(page.confidence.toFixed(1)),
      width: page.width ?? null,
      height: page.height ?? null,
      text: page.text,
      paragraphs: (page.paragraphs ?? []).map((paragraph) => ({
        text: paragraph.text,
        confidence: Number(paragraph.confidence.toFixed(1)),
      })),
      tables: (page.tables ?? []).map((table) => table),
      words: (page.words ?? []).map((word) => ({
        text: word.text,
        confidence: Number(word.confidence.toFixed(1)),
        bbox: word.bbox,
      })),
      marks: (page.marks ?? []).map((mark) => ({
        kind: mark.kind,
        x: mark.x,
        y: mark.y,
        width: mark.width,
        height: mark.height,
        confidence: Number(mark.confidence.toFixed(2)),
        saturation: mark.saturation,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2);
}
