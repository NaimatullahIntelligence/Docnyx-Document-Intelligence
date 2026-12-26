import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractPdf } from "../src/lib/pdf/extract";
import { detectTables } from "../src/lib/pdf/tables";
import { mergePdfs, splitPdf, compressPdf, addWatermark, addPageNumbers, extractPages, imagesToPdf, rotatePdf, PdfError } from "../src/lib/pdf/ops";
import { renderPdfPages } from "../src/lib/pdf/render";
import { pdfToDocx } from "../src/lib/pdf/docx";
import { pdfToWorkbook } from "../src/lib/pdf/xlsx";
import { parseSheetFile } from "../src/lib/sheets/analyze";

async function makeSample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const page = doc.addPage([595, 842]);
  page.drawText("ACME SUPPLIES LTD", { x: 50, y: 770, size: 20, font: bold });
  page.drawText("Invoice", { x: 50, y: 740, size: 14, font: bold });
  page.drawText("Invoice Number: INV-2024-88213", { x: 50, y: 700, size: 11, font });
  page.drawText("Invoice Date: 2024-03-14", { x: 50, y: 682, size: 11, font });
  page.drawText("Due Date: 2024-04-13", { x: 50, y: 664, size: 11, font });
  page.drawText("Bill To: Northwind Trading, contact@example.com", { x: 50, y: 630, size: 11, font });
  page.drawText("Total Due: USD 12,450.00", { x: 50, y: 600, size: 11, font });

  const rows = [
    ["Description", "Qty", "Unit price", "Amount"],
    ["Cloud hosting 12 months", "12", "800.00", "9,600.00"],
    ["Support retainer", "1", "2,850.00", "2,850.00"],
  ];
  const columnX = [50, 260, 330, 430];
  let y = 540;
  for (const row of rows) {
    row.forEach((cell, index) => {
      page.drawText(cell, { x: columnX[index], y, size: 11, font });
    });
    y -= 22;
  }

  const page2 = doc.addPage([595, 842]);
  page2.drawText("Terms and conditions", { x: 50, y: 770, size: 16, font: bold });
  page2.drawText("Payment is due within 30 days of the invoice date.", { x: 50, y: 730, size: 11, font });
  page2.drawText("Either party may terminate with 60 days written notice.", { x: 50, y: 710, size: 11, font });
  page2.drawText("Late payment attracts a penalty of 2% per month.", { x: 50, y: 690, size: 11, font });

  return doc.save();
}

async function main() {
  const sample = await makeSample();
  console.log("sample bytes:", sample.length);

  const pdf = await extractPdf(sample);
  console.log("pages:", pdf.pageCount, "hasText:", pdf.hasText);
  console.log("page1 first lines:", pdf.pages[0].lines.slice(0, 4).map((l) => l.text));

  const tables = detectTables(pdf.pages);
  console.log("tables detected:", tables.length, tables[0]?.columns, JSON.stringify(tables[0]?.rows[0]?.cells.map((c) => c.text)));

  const merged = await mergePdfs([sample, sample]);
  console.log("merged bytes:", merged.length);
  const mergedPdf = await extractPdf(merged);
  console.log("merged pages:", mergedPdf.pageCount);

  const parts = await splitPdf(sample, "each");
  console.log("split parts:", parts.length);

  const compressed = await compressPdf(sample, "balanced");
  console.log("compressed bytes:", compressed.length, "ratio:", (compressed.length / sample.length).toFixed(2));

  const watermarked = await addWatermark(sample, "CONFIDENTIAL", {});
  console.log("watermarked bytes:", watermarked.length);

  const numbered = await addPageNumbers(sample, {});
  console.log("numbered bytes:", numbered.length);

  const extracted = await extractPages(sample, [2]);
  console.log("extracted pages:", (await extractPdf(extracted)).pageCount);

  const rendered = await renderPdfPages(sample, { scale: 1 });
  console.log("rendered:", rendered.length, rendered[0].buffer.length, rendered[0].mime);

  const docx = await pdfToDocx(pdf);
  console.log("docx bytes:", docx.length);

  const xlsx = await pdfToWorkbook(pdf);
  console.log("xlsx bytes:", xlsx.length);

  // --- Stage 7E images-to-pdf + rotate-pdf output smoke ---
  const png1x1 = new Uint8Array(
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
      "base64",
    ),
  );
  const imagesPdf = await imagesToPdf([
    { name: "one.png", data: png1x1 },
    { name: "two.png", data: png1x1 },
  ]);
  const imagesDoc = await PDFDocument.load(imagesPdf);
  if (imagesDoc.getPageCount() !== 2) {
    throw new Error(`images-to-pdf must make one page per image, got ${imagesDoc.getPageCount()}`);
  }
  console.log("images-to-pdf pages:", imagesDoc.getPageCount());

  let badImageError: unknown = null;
  try {
    await imagesToPdf([{ name: "corrupt.png", data: new Uint8Array([1, 2, 3, 4]) }]);
  } catch (error) {
    badImageError = error;
  }
  if (!(badImageError instanceof PdfError)) {
    throw new Error("corrupt image must raise PdfError");
  }
  console.log("images-to-pdf corrupt error code:", (badImageError as PdfError).code);

  const originalCopy = new Uint8Array(sample);
  const rotated = await rotatePdf(sample, 90);
  const rotatedDoc = await PDFDocument.load(rotated);
  const rotations = rotatedDoc.getPages().map((page) => page.getRotation().angle);
  if (!rotations.every((angle) => angle === 90)) {
    throw new Error(`rotate-pdf must apply 90 degrees to every page, got ${rotations}`);
  }
  if (Buffer.compare(Buffer.from(sample), Buffer.from(originalCopy)) !== 0) {
    throw new Error("rotate-pdf must not mutate the original bytes");
  }
  console.log("rotate-pdf rotations:", rotations.join(","));

  let corruptPdfError: unknown = null;
  try {
    await rotatePdf(new Uint8Array([9, 9, 9]), 90);
  } catch (error) {
    corruptPdfError = error;
  }
  if (!corruptPdfError) throw new Error("corrupt PDF must error on rotate");
  console.log("rotate-pdf corrupt input errors as expected");

  // --- Stage 7F pooled-Buffer JPEG regression ---
  // pdf-lib's JPEG embedder ignores byteOffset; a pooled Buffer slice
  // (small rendered JPEG) used to fail with "SOI not found in JPEG".
  const jpegPages = await renderPdfPages(sample, { scale: 1, format: "jpeg", quality: 0.8 });
  const jpg = jpegPages[0].buffer;
  const pool = new Uint8Array(jpg.length + 16);
  pool.set(jpg, 8);
  const offsetView = pool.subarray(8, 8 + jpg.length);
  const offsetPdf = await imagesToPdf([{ name: "offset.jpg", data: offsetView }]);
  if ((await PDFDocument.load(offsetPdf)).getPageCount() !== 1) {
    throw new Error("offset JPEG must embed into a 1-page PDF");
  }
  console.log("pooled-offset JPEG embeds ok, source byteOffset:", jpg.byteOffset);

  // --- Stage 7G byteOffset sweep regression ---
  const makeOffsetView = (data: Uint8Array): Uint8Array => {
    const pool = new Uint8Array(data.length + 16);
    pool.set(data, 8);
    return pool.subarray(8, 8 + data.length);
  };
  const offsetLoaded = await PDFDocument.load(makeOffsetView(sample));
  if (offsetLoaded.getPageCount() !== 2) throw new Error("offset PDF must load");
  const offsetSheets = await parseSheetFile(makeOffsetView(xlsx), "offset.xlsx");
  if (offsetSheets.length === 0) throw new Error("offset XLSX must parse");
  console.log("byteOffset sweep: offset PDF load + XLSX parse ok");



}

main().catch((error) => {
  console.error("FAILED:", error);
  process.exit(1);
});
