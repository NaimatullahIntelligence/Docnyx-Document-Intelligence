/**
 * Generates the synthetic sample documents served from /public/samples.
 *
 * Run with: bun run scripts/generate-samples.ts
 *
 * Everything here is invented: Example Trading LLC, Sample Customer and
 * example.com addresses. No real personal data is embedded.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { GlobalFonts, createCanvas } from "@napi-rs/canvas";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { containsArabic, shapeArabic } from "../src/lib/pdf/arabic";

const FONT_PATH = path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf");
const OUT_DIR = path.join(process.cwd(), "public/samples");
const MARGIN = 56;

const INK = rgb(0.09, 0.11, 0.15);
const MUTED = rgb(0.38, 0.43, 0.5);
const BRAND = rgb(0.36, 0.25, 0.85);
const RULE = rgb(0.84, 0.87, 0.92);

function write(fileName: string, data: Uint8Array) {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(path.join(OUT_DIR, fileName), data);
  console.log(`wrote public/samples/${fileName} (${data.byteLength} bytes)`);
}

async function buildLetter(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontBytes = readFileSync(FONT_PATH);
  const font = await pdf.embedFont(fontBytes, { subset: true });
  const page = pdf.addPage([595.28, 841.89]);
  const width = page.getWidth();

  const left = (text: string, x: number, y: number, size: number, color = INK) =>
    page.drawText(text, { x, y, size, font, color });
  const right = (text: string, y: number, size: number, color = INK) => {
    const shaped = shapeArabic(text);
    const textWidth = font.widthOfTextAtSize(shaped, size);
    page.drawText(shaped, { x: width - MARGIN - textWidth, y, size, font, color });
  };

  left("DOCNYX", MARGIN, 790, 18, BRAND);
  page.drawText("SYNTHETIC SAMPLE", {
    x: width - MARGIN - font.widthOfTextAtSize("SYNTHETIC SAMPLE", 9),
    y: 792,
    size: 9,
    font,
    color: MUTED,
  });
  page.drawLine({ start: { x: MARGIN, y: 780 }, end: { x: width - MARGIN, y: 780 }, thickness: 1, color: RULE });

  left("Sample Letter", MARGIN, 742, 22);
  right("نموذج خطاب", 742, 22);
  left("Generated for testing — no real personal data.", MARGIN, 724, 9, MUTED);

  left("Alex Example", MARGIN, 690, 11);
  left("14 Example Street", MARGIN, 675, 10, MUTED);
  left("Sample City 00000", MARGIN, 661, 10, MUTED);
  left("alex@example.com", MARGIN, 647, 10, MUTED);

  right("أليكس إكزامبل", 690, 11);
  right("شارع المثال 14", 675, 10, MUTED);
  right("مدينة المثال 00000", 661, 10, MUTED);

  left("15 January 2026", MARGIN, 615, 10, MUTED);
  right("15 يناير 2026", 615, 10, MUTED);

  const english = [
    "To whom it may concern,",
    "",
    "This letter is a synthetic sample created to demonstrate how DOCNYX",
    "converts a bilingual PDF into an editable Word document. It contains",
    "no real personal data.",
    "",
    "The document mixes English paragraphs with Arabic text, a short list",
    "and a signature block so that extraction, reading order and",
    "right-to-left handling can be checked.",
  ];
  let y = 588;
  for (const line of english) {
    if (line) left(line, MARGIN, y, 10.5);
    y -= 15;
  }

  const arabic = [
    "إلى من يهمه الأمر،",
    "هذا الخطاب نموذج اصطناعي أُنشئ لاختبار تحويل ملف PDF",
    "ثنائي اللغة إلى مستند Word قابل للتحرير، ولا يحتوي على",
    "أي بيانات شخصية حقيقية.",
    "يجمع المستند بين فقرات إنجليزية ونص عربي وقائمة قصيرة",
    "وتوقيع، للتحقق من استخراج النص وترتيب القراءة.",
  ];
  let ay = 440;
  for (const line of arabic) {
    right(line, ay, 11);
    ay -= 17;
  }

  const listEn = ["• Mixed English and Arabic content", "• A short bulleted list", "• A signature block"];
  let ly = 300;
  for (const line of listEn) {
    left(line, MARGIN, ly, 10);
    ly -= 15;
  }
  const listAr = ["• محتوى إنجليزي وعربي مختلط", "• قائمة قصيرة", "• توقيع"];
  let lry = 300;
  for (const line of listAr) {
    right(line, lry, 11);
    lry -= 17;
  }

  left("Sincerely,", MARGIN, 220, 10.5);
  left("Alex Example", MARGIN, 200, 11);
  left("Sample Author", MARGIN, 186, 10, MUTED);
  right("مع خالص التحية،", 220, 11);
  right("أليكس إكزامبل", 200, 11);

  page.drawRectangle({ x: MARGIN, y: 92, width: width - MARGIN * 2, height: 62, color: rgb(0.96, 0.97, 0.99) });
  left("Synthetic sample — generated for testing DOCNYX.", MARGIN + 14, 132, 9, MUTED);
  left("It contains no real personal data and is not a real letter.", MARGIN + 14, 118, 9, MUTED);
  right("نموذج اصطناعي أُنشئ للاختبار ولا يحتوي على بيانات شخصية حقيقية.", 104, 9, MUTED);

  return pdf.save();
}

function buildInvoiceCanvas() {
  GlobalFonts.registerFromPath(FONT_PATH, "DejaVuSans");
  const canvas = createCanvas(1240, 1754);
  const ctx = canvas.getContext("2d");

  const text = (
    value: string,
    x: number,
    y: number,
    options: { size?: number; color?: string; align?: "left" | "right" | "center"; bold?: boolean } = {},
  ) => {
    const { size = 24, color = "#0f172a", align = "left", bold = false } = options;
    ctx.font = `${bold ? "bold" : "normal"} ${size}px DejaVuSans`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(containsArabic(value) ? shapeArabic(value) : value, x, y);
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, 170);
  text("DOCNYX", 90, 108, { size: 46, color: "#ffffff", bold: true });
  text("SYNTHETIC SAMPLE", 1150, 100, { size: 22, color: "#cbd5e1", align: "right", bold: true });
  text("docnyx.app", 1150, 138, { size: 18, color: "#94a3b8", align: "right" });

  text("INVOICE", 90, 270, { size: 52, bold: true });
  text("فاتورة", 1150, 270, { size: 52, align: "right", bold: true });

  text("Invoice no: SAMPLE-0001", 90, 340, { size: 22 });
  text("Issued: 15 January 2026", 90, 382, { size: 22 });
  text("Due: 15 February 2026", 90, 424, { size: 22 });
  text("رقم الفاتورة: SAMPLE-0001", 1150, 340, { size: 22, align: "right" });
  text("تاريخ الإصدار: 15 يناير 2026", 1150, 382, { size: 22, align: "right" });
  text("تاريخ الاستحقاق: 15 فبراير 2026", 1150, 424, { size: 22, align: "right" });

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 486, canvas.width, 2);

  text("From / من", 90, 540, { size: 18, color: "#64748b", bold: true });
  text("Example Trading LLC", 90, 578, { size: 26, bold: true });
  text("مؤسسة المثال للتجارة", 90, 612, { size: 24 });
  text("hello@example.com", 90, 646, { size: 20, color: "#475569" });

  text("Bill to / إلى", 1150, 540, { size: 18, color: "#64748b", align: "right", bold: true });
  text("Sample Customer", 1150, 578, { size: 26, align: "right", bold: true });
  text("عميل نموذجي", 1150, 612, { size: 24, align: "right" });
  text("customer@example.com", 1150, 646, { size: 20, color: "#475569", align: "right" });

  const tableX = 90;
  const tableW = 1060;
  const columns = [500, 160, 200, 200];
  const colX = [tableX, tableX + 500, tableX + 660, tableX + 860];
  const headerY = 720;
  const headerH = 64;
  const rowH = 70;
  const rows = [
    ["Consulting / استشارات", "2", "150.00", "300.00"],
    ["Design / تصميم", "1", "450.00", "450.00"],
    ["Support / دعم فني", "3", "50.00", "150.00"],
  ];

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(tableX, headerY, tableW, headerH);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i += 1) {
    const x = i === 4 ? tableX + tableW : colX[i];
    ctx.beginPath();
    ctx.moveTo(x, headerY);
    ctx.lineTo(x, headerY + headerH + rows.length * rowH);
    ctx.stroke();
  }
  for (let i = 0; i <= rows.length + 1; i += 1) {
    const y = i === 0 ? headerY : headerY + headerH + (i - 1) * rowH;
    ctx.beginPath();
    ctx.moveTo(tableX, y);
    ctx.lineTo(tableX + tableW, y);
    ctx.stroke();
  }

  text("Item / البند", colX[0] + 18, headerY + 42, { size: 20, align: "left", bold: true });
  text("Qty / الكمية", colX[1] + columns[1] - 18, headerY + 42, { size: 20, align: "right", bold: true });
  text("Unit price / سعر الوحدة", colX[2] + columns[2] - 18, headerY + 42, { size: 20, align: "right", bold: true });
  text("Total / الإجمالي", colX[3] + columns[3] - 18, headerY + 42, { size: 20, align: "right", bold: true });

  rows.forEach((row, index) => {
    const rowY = headerY + headerH + index * rowH;
    if (index % 2 === 1) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(tableX, rowY, tableW, rowH);
    }
    const baseline = rowY + 44;
    text(row[0], colX[0] + 18, baseline, { size: 21 });
    text(row[1], colX[1] + columns[1] - 18, baseline, { size: 21, align: "right" });
    text(row[2], colX[2] + columns[2] - 18, baseline, { size: 21, align: "right" });
    text(row[3], colX[3] + columns[3] - 18, baseline, { size: 21, align: "right" });
  });

  const totalX = 1150;
  let ty = 1180;
  text("Subtotal / المجموع الفرعي", totalX - 220, ty, { size: 22, align: "right", color: "#475569" });
  text("900.00", totalX, ty, { size: 22, align: "right" });
  ty += 48;
  text("VAT 15% / الضريبة", totalX - 220, ty, { size: 22, align: "right", color: "#475569" });
  text("135.00", totalX, ty, { size: 22, align: "right" });
  ty += 26;
  ctx.strokeStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(totalX - 420, ty);
  ctx.lineTo(totalX, ty);
  ctx.stroke();
  ty += 52;
  text("Total / الإجمالي", totalX - 220, ty, { size: 28, align: "right", bold: true });
  text("1035.00", totalX, ty, { size: 28, align: "right", bold: true });

  text("Synthetic sample — generated for testing. No real personal data.", 620, 1600, {
    size: 20,
    align: "center",
    color: "#64748b",
  });
  text("نموذج اصطناعي أُنشئ للاختبار ولا يحتوي على بيانات شخصية حقيقية.", 620, 1636, {
    size: 20,
    align: "center",
    color: "#64748b",
  });

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 1704, canvas.width, 50);

  return canvas;
}

async function buildInvoiceImage(): Promise<Buffer> {
  const canvas = buildInvoiceCanvas();
  return Buffer.from(await canvas.encode("png"));
}

async function buildInvoicePdf(png: Buffer): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const image = await pdf.embedPng(png);
  page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  return pdf.save();
}

async function main() {
  write("docnyx-sample-letter-bilingual.pdf", await buildLetter());

  const png = await buildInvoiceImage();
  write("docnyx-sample-invoice-ar.png", png);
  write("docnyx-sample-invoice-ar.pdf", await buildInvoicePdf(png));
}

await main();
