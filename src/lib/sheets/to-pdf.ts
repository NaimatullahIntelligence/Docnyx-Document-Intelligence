import { readFileSync } from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { PdfError } from "@/lib/pdf/ops";
import { shapeArabic } from "@/lib/pdf/arabic";
import { parseSheetFile } from "./analyze";

/**
 * Excel (.xlsx/.csv) to PDF via our own table layout (exceljs reads the
 * workbook). Values and text are kept; this is not a pixel-perfect sheet
 * rendering — cell fills, charts and exact column widths are not copied.
 */

const PAGE_W = 841.89; // A4 landscape
const PAGE_H = 595.28;
const MARGIN = 36;
const ROW_H = 16;
const FONT_SIZE = 9;

function displayText(text: string): string {
  return /[\u0600-\u06ff]/.test(text) ? shapeArabic(text) : text;
}

export async function excelToPdf(
  data: Uint8Array,
  fileName: string,
): Promise<{ data: Uint8Array; sheets: number; rows: number }> {
  let sheets: { name: string; rows: string[][] }[];
  try {
    sheets = await parseSheetFile(data, fileName);
  } catch {
    throw new PdfError("This file could not be opened. Try another file.", "cannot_open");
  }
  if (sheets.length === 0 || sheets.every((sheet) => sheet.rows.length === 0)) {
    throw new PdfError("This spreadsheet has no rows to convert.", "empty_sheet");
  }

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const latin = await doc.embedFont(StandardFonts.Helvetica);
  const latinBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const unicode = await doc.embedFont(
    readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf")),
    { subset: true },
  );
  const pick = (text: string, bold: boolean): PDFFont =>
    /[^\u0000-\u00ff]/.test(text) ? unicode : bold ? latinBold : latin;

  let totalRows = 0;
  for (const sheet of sheets) {
    if (sheet.rows.length === 0) continue;
    const columns = Math.min(12, Math.max(...sheet.rows.map((row) => row.length)));
    const colW = (PAGE_W - MARGIN * 2) / columns;
    let page: PDFPage | null = null;
    let y = 0;
    const newPage = (continued: boolean) => {
      page = doc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
      const title = displayText(continued ? `${sheet.name} (continued)` : sheet.name);
      page.drawText(title, { x: MARGIN, y, size: 13, font: pick(title, true), color: rgb(0.05, 0.1, 0.17) });
      y -= 24;
    };
    newPage(false);
    sheet.rows.forEach((row, rowIndex) => {
      if (y < MARGIN + ROW_H) newPage(true);
      const bold = rowIndex === 0;
      if (bold) {
        page!.drawRectangle({
          x: MARGIN,
          y: y - 4,
          width: PAGE_W - MARGIN * 2,
          height: ROW_H,
          color: rgb(0.93, 0.94, 0.96),
        });
      }
      for (let col = 0; col < columns; col++) {
        const raw = row[col] ?? "";
        if (!raw) continue;
        const font = pick(raw, bold);
        let text = displayText(raw);
        while (text.length > 1 && font.widthOfTextAtSize(text, FONT_SIZE) > colW - 6) {
          text = text.slice(0, -2);
        }
        if (text !== displayText(raw)) text = `${text}…`;
        page!.drawText(text, {
          x: MARGIN + col * colW + 3,
          y,
          size: FONT_SIZE,
          font,
          color: rgb(0.1, 0.1, 0.12),
        });
      }
      page!.drawLine({
        start: { x: MARGIN, y: y - 4 },
        end: { x: PAGE_W - MARGIN, y: y - 4 },
        thickness: 0.4,
        color: rgb(0.85, 0.86, 0.88),
      });
      y -= ROW_H;
      totalRows += 1;
    });
  }

  return { data: await doc.save(), sheets: sheets.length, rows: totalRows };
}
