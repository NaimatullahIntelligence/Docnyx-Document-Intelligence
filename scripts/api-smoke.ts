import { PDFDocument, StandardFonts } from "pdf-lib";

const BASE = process.env.BASE_URL ?? "http://localhost:4000";

async function makeSample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  page.drawText("ACME SUPPLIES LTD", { x: 50, y: 770, size: 20, font: bold });
  page.drawText("Invoice Number: INV-2024-88213", { x: 50, y: 700, size: 11, font });
  page.drawText("Invoice Date: 2024-03-14", { x: 50, y: 682, size: 11, font });
  page.drawText("Bill To: Northwind, contact@example.com", { x: 50, y: 646, size: 11, font });
  page.drawText("Total Due: USD 12,450.00", { x: 50, y: 620, size: 11, font });
  const p2 = doc.addPage([595, 842]);
  p2.drawText("Payment is due within 30 days of the invoice date.", { x: 50, y: 730, size: 11, font });
  return doc.save();
}

async function post(path: string, body: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json()) as any };
}

async function main() {
  const sample = await makeSample();
  const file = { name: "invoice.pdf", data: Buffer.from(sample).toString("base64") };

  const cases: [string, string, Record<string, unknown>][] = [
    ["/api/convert", "pdfToText", {}],
    ["/api/convert", "pdfToDocx", {}],
    ["/api/convert", "pdfToXlsx", {}],
    ["/api/convert", "pdfToImages", { format: "png", scale: "1" }],
    ["/api/convert", "mergePdf", {}],
    ["/api/convert", "splitPdf", { mode: "each" }],
    ["/api/convert", "compressPdf", { level: "light" }],
    ["/api/convert", "rotatePdf", { angle: "90" }],
    ["/api/convert", "addPageNumbers", {}],
    ["/api/convert", "addWatermark", { text: "DRAFT" }],
    ["/api/convert", "extractPages", { pages: "2" }],
    ["/api/intelligence", "extractTables", {}],
    ["/api/intelligence", "extractEntities", {}],
    ["/api/intelligence", "classify", {}],
    ["/api/intelligence", "extractFields", { schema: "invoice_number, invoice_date, total, email" }],
    ["/api/intelligence", "summarize", { length: "brief" }],
  ];

  for (const [path, op, options] of cases) {
    const { status, data } = await post(path, { op, files: [file], options });
    const summary =
      data.ok === false
        ? `ERROR ${data.error}`
        : `ok files=${data.files?.length ?? 0} ms=${data.timingMs} meta=${JSON.stringify(data.meta ?? {})} warn=${(data.warnings ?? []).length}`;
    console.log(`${path} ${op.padEnd(16)} -> ${status} ${summary}`);
    if (data.ok && data.result) {
      const keys = Object.keys(data.result);
      console.log("   result keys:", keys.join(", "));
    }
  }

  const compare = await post("/api/intelligence", { op: "compare", files: [file, file] });
  console.log("/api/intelligence compare ->", compare.status, JSON.stringify(compare.data.result?.diff?.summary));

  const chat = await post("/api/chat", { question: "What is the total amount and invoice number?", files: [file] });
  console.log("/api/chat ->", chat.status, chat.data.result?.mode, JSON.stringify(chat.data.result?.answer?.slice(0, 160)));

  const status = await fetch(`${BASE}/api/status`).then((r) => r.json());
  console.log("/api/status ->", JSON.stringify(status));
}

main().catch((error) => {
  console.error("FAILED", error);
  process.exit(1);
});
