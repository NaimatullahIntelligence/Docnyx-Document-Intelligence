import ExcelJS from "exceljs";
import { PDFDocument, PDFName } from "pdf-lib";
import { extractPdf } from "../src/lib/pdf/extract";
import { detectTables } from "../src/lib/pdf/tables";
import { pdfToWorkbook, textToCsv } from "../src/lib/pdf/xlsx";
import { buildOcrXlsx } from "../src/lib/ocr/exports";
import { docxToPdf } from "../src/lib/pdf/docx2pdf";
import { createInvoiceTablePdf, createStructuredDocx } from "./fixtures/fidelity";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function readSheet(data: Uint8Array, name: string): Promise<ExcelJS.Worksheet> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(data) as never);
  const sheet = workbook.getWorksheet(name);
  assert(sheet, `workbook is missing sheet "${name}"`);
  return sheet;
}

function cellValue(sheet: ExcelJS.Worksheet, address: string): unknown {
  return sheet.getCell(address).value ?? undefined;
}

function cellFormat(sheet: ExcelJS.Worksheet, address: string): string {
  return sheet.getCell(address).numFmt ?? "";
}

async function checkPdfTables(): Promise<void> {
  const pdf = await extractPdf(await createInvoiceTablePdf());
  const tables = detectTables(pdf.pages);
  assert(tables.length === 2, `expected 2 tables (invoice + Arabic), found ${tables.length}`);

  const invoice = tables.find((table) => table.page === 1)!;
  assert(invoice, "invoice page table was not detected");
  assert(invoice.rows.length === 5, `invoice table should keep 5 rows (header + 4), got ${invoice.rows.length}`);
  assert(invoice.columns === 6, `invoice table should keep 6 columns, got ${invoice.columns}`);
  assert(
    invoice.header?.join("|") === "Region|Ref|Units|Revenue|Growth|Notes",
    `invoice header was ${JSON.stringify(invoice.header)}`,
  );

  const matrix = invoice.rows.map((row) => row.cells.map((cell) => cell.text));
  const south = matrix.find((row) => row[0] === "South")!;
  assert(south, "blank-cell row (South) was dropped");
  assert(south[5] === "", `blank Notes cell should stay empty, got ${JSON.stringify(south[5])}`);

  const east = matrix.find((row) => row[0] === "East")!;
  assert(east, "wrapped-cell row (East) was dropped");
  assert(
    east[5].includes("Awaiting sign-off") && east[5].includes("from finance"),
    `wrapped cell should keep both lines, got ${JSON.stringify(east[5])}`,
  );

  const arabic = tables.find((table) => table.page === 2)!;
  assert(arabic, "Arabic table was not detected");
  const arabicCells = arabic.rows.flatMap((row) => row.cells.map((cell) => cell.text));
  assert(arabicCells.includes("المنطقة"), "Arabic header cell was corrupted");
  assert(arabicCells.includes("الشمال"), "Arabic data cell was corrupted");
  console.log(
    `pdf tables: invoice ${invoice.rows.length}x${invoice.columns}, blank+wrapped kept, Arabic table ${arabic.rows.length}x${arabic.columns}`,
  );
}

async function checkTypedWorkbook(): Promise<void> {
  const pdf = await extractPdf(await createInvoiceTablePdf());
  const workbook = await pdfToWorkbook(pdf);
  const sheet = await readSheet(workbook, "Table 1 (p1)");
  const matrix: (string | number)[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row) => {
    const values = row.values as unknown[];
    matrix.push(values.slice(1).map((v) => (v === null || v === undefined ? "" : (v as string | number))));
  });

  assert(matrix[0]?.join("|") === "Region|Ref|Units|Revenue|Growth|Notes", "table sheet header mismatch");

  const south = matrix.find((row) => row[0] === "South")!;
  assert(south, "South row missing from workbook");
  assert(south[5] === "" || south[5] === undefined, `blank Notes cell became ${JSON.stringify(south[5])}`);

  // Column positions: A=Region B=Ref C=Units D=Revenue E=Growth F=Notes.
  const northUnits = cellValue(sheet, "C2");
  assert(typeof northUnits === "number" && northUnits === 12, `Units should be numeric 12, got ${typeof northUnits} ${northUnits}`);

  const northRevenue = cellValue(sheet, "D2");
  assert(
    typeof northRevenue === "number" && northRevenue === 4800.5,
    `Revenue should be numeric 4800.5, got ${typeof northRevenue} ${northRevenue}`,
  );

  const northGrowth = cellValue(sheet, "E2");
  assert(
    typeof northGrowth === "number" && Math.abs(northGrowth - 0.125) < 1e-9,
    `Growth should be numeric 0.125, got ${typeof northGrowth} ${northGrowth}`,
  );
  assert(
    cellFormat(sheet, "E2").includes("%"),
    `Growth should carry a percent format, got ${cellFormat(sheet, "E2")}`,
  );

  const southGrowth = cellValue(sheet, "E3");
  assert(
    typeof southGrowth === "number" && Math.abs(southGrowth + 0.042) < 1e-9,
    `Accounting negative (4.2)% should be -0.042, got ${southGrowth}`,
  );

  const eastRevenue = cellValue(sheet, "D4");
  assert(
    typeof eastRevenue === "number" && eastRevenue === 6100.75,
    `Currency should strip the symbol to 6100.75, got ${typeof eastRevenue} ${eastRevenue}`,
  );

  const northRef = cellValue(sheet, "B2");
  assert(
    typeof northRef === "string" && northRef === "007",
    `leading-zero reference must stay text "007", got ${typeof northRef} ${northRef}`,
  );

  const csv = textToCsv(pdf);
  const csvFirst = csv.split("\n")[0];
  assert(
    /page/i.test(csvFirst) && /table/i.test(csvFirst) && /column 6/i.test(csvFirst),
    `CSV should be tabular with 6 columns, first line was ${JSON.stringify(csvFirst)}`,
  );
  assert(csv.includes("4800.5") || csv.includes("4,800.50"), "CSV is missing the revenue value");
  assert(csv.includes("North"), "CSV is missing the North row");

  console.log(
    `xlsx: units/revenue/growth typed, percent format kept, (4.2)% -> ${southGrowth}, currency -> ${eastRevenue}, "007" kept as text; csv tabular`,
  );
}

async function countPdfImages(data: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(data);
  let images = 0;
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    const carrier = object as unknown as { dict?: unknown; get?: unknown };
    const dict = (carrier.dict ?? object) as { get?: (name: PDFName) => { toString(): string } | undefined };
    if (typeof dict?.get === "function") {
      const subtype = dict.get(PDFName.of("Subtype"));
      if (subtype && subtype.toString() === "/Image") images += 1;
    }
  }
  return images;
}

async function checkOcrExportTypes(): Promise<void> {
  const workbook = await buildOcrXlsx([
    {
      number: 1,
      text: "",
      confidence: 96,
      source: "ocr",
      tables: [
        [
          ["Item", "Qty", "Amount", "Growth"],
          ["Supervision", "12", "$4,800.50", "12.5%"],
          ["Inspection", "6", "2,400", ""],
        ],
      ],
    },
  ]);
  const sheet = await readSheet(workbook, "Table 1 (p1)");
  // A=Item B=Qty C=Amount D=Growth
  assert(typeof cellValue(sheet, "B2") === "number", "OCR table Qty should be numeric");
  assert(typeof cellValue(sheet, "C2") === "number" && cellValue(sheet, "C2") === 4800.5, "OCR currency should be numeric");
  assert(typeof cellValue(sheet, "D2") === "number", "OCR percent should be numeric");
  assert(
    cellFormat(sheet, "D2").includes("%"),
    "OCR percent should carry a percent format",
  );
  console.log("ocr exports: numeric typing + formats applied to detected tables");
}

async function checkDocxStructure(): Promise<void> {
  const { pdf } = await docxToPdf(await createStructuredDocx());
  const extracted = await extractPdf(pdf, { fontTraits: true });
  const text = extracted.pages.map((page) => page.text).join("\n");
  for (const needle of ["Quarterly Operations Review", "Highlights", "Opened three new depots", "Revenue", "4800", "Prepared by Finance"]) {
    assert(text.includes(needle), `DOCX→PDF dropped "${needle}"`);
  }
  assert(text.includes("18%"), "DOCX→PDF dropped the inline bold run");

  const boldRun = extracted.pages
    .flatMap((page) => page.lines)
    .flatMap((line) => line.runs)
    .find((run) => run.text.includes("18%"));
  assert(boldRun?.bold, `inline bold "18%" lost its weight (run=${JSON.stringify(boldRun)})`);

  const images = await countPdfImages(pdf);
  assert(images >= 1, `DOCX→PDF dropped the embedded image (found ${images})`);

  console.log(`docx→pdf: structure kept (heading, list, table, ${images} image), inline bold preserved`);
}

await checkPdfTables();
await checkTypedWorkbook();
await checkOcrExportTypes();
if (!process.argv.includes("--skip-docx")) {
  await checkDocxStructure();
}
console.log("\nfidelity smoke passed");
