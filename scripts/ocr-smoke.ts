import { PDFDocument, StandardFonts } from "pdf-lib";

const BASE = process.env.BASE_URL ?? "http://localhost:4000";

async function main() {
  // Build a raster-ish PDF: render text page to PNG via the API, then OCR it.
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 300]);
  page.drawText("HELLO DOCNYX OCR 12345", { x: 40, y: 200, size: 28, font });
  page.drawText("Invoice total 987.50 USD", { x: 40, y: 150, size: 20, font });
  const pdf = await doc.save();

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
  console.log("rendered images:", images.files?.length, images.files?.[0]?.mime);

  const ocrRes = await fetch(`${BASE}/api/ocr`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op: "ocrImage",
      files: [{ name: "page.png", data: images.files[0].data }],
      options: { lang: process.env.LANG ?? "eng" },
    }),
  });
  const ocr = (await ocrRes.json()) as any;
  console.log("ocr status:", ocrRes.status);
  console.log("confidence:", ocr.result?.averageConfidence);
  console.log("text:", JSON.stringify(ocr.result?.pages?.[0]?.text?.trim().slice(0, 200)));
  if (ocr.error) console.log("error:", ocr.error);
}

main().catch((error) => {
  console.error("FAILED", error);
  process.exit(1);
});
