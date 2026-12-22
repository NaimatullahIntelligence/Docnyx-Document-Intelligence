import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractPdf } from "../src/lib/pdf/extract";

const BASE = process.env.BASE_URL ?? "http://localhost:4000";

async function extractDocxText(base64Data: string): Promise<string> {
  const bytes = Buffer.from(base64Data, "base64");
  if (bytes.subarray(0, 2).toString() !== "PK") throw new Error(".docx output is not a valid Office zip file");
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.extractRawText({ buffer: bytes });
  return result.value;
}

async function makeTextPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 300]);
  page.drawText("HELLO DOCNYX OCR 12345", { x: 40, y: 200, size: 28, font });
  page.drawText("Invoice total 987.50 USD", { x: 40, y: 150, size: 20, font });
  return doc.save();
}

async function main() {
  const pdf = await makeTextPdf();

  // 1. Render to an image (simulating a scan).
  const imagesRes = await fetch(`${BASE}/api/convert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op: "pdfToImages",
      files: [{ name: "sample.pdf", data: Buffer.from(pdf).toString("base64") }],
      options: { format: "png", scale: "2" },
    }),
  });
  const images = (await imagesRes.json()) as any;
  const png = images.files[0].data;

  // 2. OCR the image with enhancement.
  const ocrRes = await fetch(`${BASE}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op: "ocrImage",
      files: [{ name: "page.png", data: png }],
      options: { lang: "eng" },
    }),
  });
  const ocr = (await ocrRes.json()) as any;
  console.log("image ocr confidence:", ocr.result?.averageConfidence);
  console.log("image ocr text:", JSON.stringify(ocr.result?.pages?.[0]?.text?.trim().slice(0, 120)));
  console.log("preprocessing:", JSON.stringify(ocr.result?.preprocessing));
  if (!ocr.ok) throw new Error(`image OCR failed: ${ocr.error}`);
  const imageDocx = ocr.files?.find((f: any) => f.name.endsWith(".docx"));
  if (!imageDocx) throw new Error("image OCR did not return an editable .docx file");
  const imageDocxText = await extractDocxText(imageDocx.data);
  console.log("image docx text:", JSON.stringify(imageDocxText.replace(/\s+/g, " ").trim().slice(0, 120)));
  if (!imageDocxText.includes("HELLO")) throw new Error("image .docx is missing the recognized text");

  // 3. Build a scanned-style PDF (image only, no text layer) and OCR it.
  const scanned = await PDFDocument.create();
  const image = await scanned.embedPng(Buffer.from(png, "base64"));
  const scannedPage = scanned.addPage([image.width / 2, image.height / 2]);
  scannedPage.drawImage(image, { x: 0, y: 0, width: image.width / 2, height: image.height / 2 });
  const scannedBytes = await scanned.save();

  const scannedRes = await fetch(`${BASE}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op: "ocrPdf",
      files: [{ name: "scan.pdf", data: Buffer.from(scannedBytes).toString("base64") }],
      options: { lang: "eng" },
    }),
  });
  const scannedOcr = (await scannedRes.json()) as any;
  console.log("pdf ocr confidence:", scannedOcr.result?.averageConfidence);
  console.log("pdf ocr text:", JSON.stringify(scannedOcr.result?.pages?.[0]?.text?.trim().slice(0, 120)));
  console.log("outputs:", scannedOcr.files?.map((f: any) => `${f.name} (${f.data.length} b64 chars)`).join(", "));
  if (!scannedOcr.ok) throw new Error(`pdf OCR failed: ${scannedOcr.error}`);
  const pdfDocx = scannedOcr.files?.find((f: any) => f.name.endsWith(".docx"));
  if (!pdfDocx) throw new Error("pdf OCR did not return an editable .docx file");
  const pdfDocxText = await extractDocxText(pdfDocx.data);
  console.log("pdf docx text:", JSON.stringify(pdfDocxText.replace(/\s+/g, " ").trim().slice(0, 120)));
  if (!pdfDocxText.includes("HELLO")) throw new Error("pdf .docx is missing the recognized text");

  // 4. Verify the searchable PDF actually carries a text layer.
  const searchable = scannedOcr.files?.find((f: any) => f.name.endsWith(".pdf"));
  if (searchable) {
    const bytes = Buffer.from(searchable.data, "base64");
    const extracted = await extractPdf(new Uint8Array(bytes));
    console.log("searchable pdf pages:", extracted.pageCount, "hasText:", extracted.hasText);
    console.log("searchable text:", JSON.stringify(extracted.pages[0].text.slice(0, 120)));
    if (!extracted.hasText) throw new Error("searchable PDF is missing its invisible text layer");
    if (extracted.pageCount !== 1) throw new Error(`searchable PDF changed the page count (${extracted.pageCount})`);
    if (!extracted.pages[0].text.includes("HELLO")) throw new Error("searchable PDF text layer did not keep the OCR text");
    if (bytes.length < scannedBytes.length * 0.5) {
      throw new Error("searchable PDF shrank the original pages — the visual layer may have been recompressed");
    }
  } else {
    console.log("ERROR: no searchable pdf returned");
  }
}

main().catch((error) => {
  console.error("FAILED", error);
  process.exit(1);
});
