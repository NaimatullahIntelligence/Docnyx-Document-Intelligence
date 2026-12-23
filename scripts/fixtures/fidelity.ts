import { readFileSync } from "node:fs";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

const PAGE_W = 612;
const PAGE_H = 792;
const LEFT = 54;

type Column = { label: string; width: number };

function xFor(columns: Column[], index: number): number {
  return LEFT + columns.slice(0, index).reduce((sum, column) => sum + column.width, 0);
}

/**
 * A synthetic invoice-style PDF that is deliberately hard for table extraction:
 * a spanning title row, six columns, blank cells, a wrapped cell, thousands
 * separators, currency, accounting negatives in parentheses, percentages and
 * leading-zero reference codes. A second page holds an Arabic table.
 */
export async function createInvoiceTablePdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const arabicBytes = readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf"));
  const arabic = await pdf.embedFont(arabicBytes, { subset: true });

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const black = rgb(0, 0, 0);

  page.drawText("Quarterly Sales Report — FY2026", {
    x: LEFT,
    y: 720,
    size: 14,
    font: bold,
    color: black,
  });

  const columns: Column[] = [
    { label: "Region", width: 90 },
    { label: "Ref", width: 55 },
    { label: "Units", width: 55 },
    { label: "Revenue", width: 110 },
    { label: "Growth", width: 65 },
    { label: "Notes", width: 129 },
  ];
  const right = xFor(columns, columns.length);

  const headerHeight = 24;
  const rowHeights = [26, 26, 40, 26];
  const top = 660;
  const totalHeight = headerHeight + rowHeights.reduce((sum, height) => sum + height, 0);

  // Ruled grid.
  for (let col = 0; col <= columns.length; col++) {
    const x = xFor(columns, col);
    page.drawLine({ start: { x, y: top }, end: { x, y: top - totalHeight }, thickness: 0.7, color: black });
  }
  let boundary = top;
  page.drawLine({ start: { x: LEFT, y: boundary }, end: { x: right, y: boundary }, thickness: 0.7, color: black });
  boundary -= headerHeight;
  page.drawLine({ start: { x: LEFT, y: boundary }, end: { x: right, y: boundary }, thickness: 0.7, color: black });
  for (const height of rowHeights) {
    boundary -= height;
    page.drawLine({ start: { x: LEFT, y: boundary }, end: { x: right, y: boundary }, thickness: 0.7, color: black });
  }

  const headerY = top - 16;
  columns.forEach((column, index) => {
    page.drawText(column.label, { x: xFor(columns, index) + 4, y: headerY, size: 9, font: bold, color: black });
  });

  const rows: { cells: string[]; y: number; wrapped?: { index: number; lines: string[] } }[] = [
    {
      cells: ["North", "007", "12", "4,800.50", "12.5%", "Met target"],
      y: top - headerHeight - 18,
    },
    {
      cells: ["South", "042", "7", "3,200.00", "(4.2)%", ""],
      y: top - headerHeight - rowHeights[0] - 18,
    },
    {
      cells: ["East", "113", "15", "$6,100.75", "8.0%", "Awaiting sign-off"],
      y: top - headerHeight - rowHeights[0] - rowHeights[1] - 18,
      wrapped: { index: 5, lines: ["from finance"] },
    },
    {
      cells: ["West", "021", "9", "USD 2,750", "-1.5%", "Renewed"],
      y: top - headerHeight - rowHeights[0] - rowHeights[1] - rowHeights[2] - 18,
    },
  ];

  for (const row of rows) {
    row.cells.forEach((cell, index) => {
      if (!cell) return;
      page.drawText(cell, { x: xFor(columns, index) + 4, y: row.y, size: 8.5, font: regular, color: black });
    });
    if (row.wrapped) {
      const x = xFor(columns, row.wrapped.index) + 4;
      row.wrapped.lines.forEach((line, offset) => {
        page.drawText(line, { x, y: row.y - 11 * (offset + 1), size: 8.5, font: regular, color: black });
      });
    }
  }

  // Page 2 — Arabic table.
  const rtl = pdf.addPage([PAGE_W, PAGE_H]);
  rtl.drawText("تقرير المبيعات", { x: 400, y: 720, size: 13, font: arabic, color: black });
  const rtlColumns: Column[] = [
    { label: "المنطقة", width: 110 },
    { label: "الوحدات", width: 90 },
    { label: "الإيرادات", width: 120 },
  ];
  const rtlRight = xFor(rtlColumns, rtlColumns.length);
  const rtlTop = 680;
  const rtlRows = [
    ["المنطقة", "الوحدات", "الإيرادات"],
    ["الشمال", "12", "4800"],
    ["الجنوب", "7", "3200"],
    ["الشرق", "15", "6100"],
  ];
  const rtlRowHeight = 24;
  for (let row = 0; row <= rtlRows.length; row++) {
    const y = rtlTop - row * rtlRowHeight;
    rtl.drawLine({ start: { x: LEFT, y }, end: { x: rtlRight, y }, thickness: 0.7, color: black });
  }
  for (let col = 0; col <= rtlColumns.length; col++) {
    const x = xFor(rtlColumns, col);
    rtl.drawLine({ start: { x, y: rtlTop }, end: { x, y: rtlTop - rtlRowHeight * rtlRows.length }, thickness: 0.7, color: black });
  }
  rtlRows.forEach((row, rowIndex) => {
    row.forEach((cell, colIndex) => {
      rtl.drawText(cell, {
        x: xFor(rtlColumns, colIndex) + 4,
        y: rtlTop - (rowIndex + 1) * rtlRowHeight + 7,
        size: 9,
        font: arabic,
        color: black,
      });
    });
  });

  return pdf.save();
}

async function makePng(width: number, height: number): Promise<Buffer> {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f3f4f6";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(12, 12, width - 24, height - 24);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("LOGO", 24, height / 2 + 10);
  return Buffer.from(await canvas.encode("png"));
}

/**
 * A DOCX with real structure that the raw-text path throws away: a heading,
 * mixed inline styling, a bullet list, a 3x3 table and an inline image.
 */
export async function createStructuredDocx(): Promise<Uint8Array> {
  const image = await makePng(160, 90);
  const document = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({ text: "Quarterly Operations Review", heading: HeadingLevel.HEADING_1 }),
          new Paragraph({
            children: [
              new TextRun("Revenue grew by "),
              new TextRun({ text: "18%", bold: true }),
              new TextRun(" while costs stayed "),
              new TextRun({ text: "flat", italics: true }),
              new TextRun(" across the region."),
            ],
          }),
          new Paragraph({ text: "Highlights", heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: "Opened three new depots", bullet: { level: 0 } }),
          new Paragraph({ text: "Reduced average handling time", bullet: { level: 0 } }),
          new Paragraph({
            children: [
              new ImageRun({
                type: "png",
                data: image,
                transformation: { width: 160, height: 90 },
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ["Region", "Units", "Revenue"].map(
                  (text) =>
                    new TableCell({
                      children: [new Paragraph({ children: [new TextRun({ text, bold: true })] })],
                    }),
                ),
              }),
              ...["North,12,4800", "South,7,3200"].map(
                (line) =>
                  new TableRow({
                    children: line.split(",").map(
                      (text) => new TableCell({ children: [new Paragraph(text)] }),
                    ),
                  }),
              ),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun("Prepared by Finance")],
          }),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toBuffer(document));
}
