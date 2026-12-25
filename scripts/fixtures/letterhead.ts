import { readFileSync } from "node:fs";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

/**
 * Small generated JPEG used for the logo, stamp and signature boxes. JPEGs are
 * embedded as DCTDecode and reach the extractor as raw RGB (kind 2), which is
 * the path the DOCX smoke must regression-test.
 */
async function makeJpeg(
  width: number,
  height: number,
  draw: (ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>) => void,
): Promise<Uint8Array> {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  draw(ctx);
  // Copy into a fresh Uint8Array: a pooled Buffer slice carries a byteOffset
  // that pdf-lib's JPEG embedder ignores, so it would read pool garbage and
  // fail with "SOI not found in JPEG" depending on the runtime.
  return Uint8Array.from(await canvas.encode("jpeg", 92));
}

/**
 * Build a synthetic bilingual letterhead PDF used by the DOCX smoke test.
 * It exercises Arabic + English text, bold inline runs, a centred underlined
 * title, a raised superscript, a ruled table and three images.
 */
export async function createLetterheadPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const page = pdf.addPage([612, 792]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const arabicBytes = readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf"));
  const arabic = await pdf.embedFont(arabicBytes, { subset: true });
  const green = rgb(0.392, 0.608, 0.247);
  const black = rgb(0, 0, 0);

  const logo = await pdf.embedJpg(
    await makeJpeg(120, 60, (ctx) => {
      ctx.fillStyle = "#649b3f";
      ctx.fillRect(4, 4, 112, 52);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(12, 12, 96, 36);
    }),
  );
  const stamp = await pdf.embedJpg(
    await makeJpeg(140, 140, (ctx) => {
      ctx.strokeStyle = "#2f6f9f";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(70, 70, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#2f6f9f";
      ctx.fillRect(40, 64, 60, 10);
    }),
  );
  const signature = await pdf.embedJpg(
    await makeJpeg(150, 70, (ctx) => {
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 50);
      ctx.bezierCurveTo(40, 10, 70, 65, 100, 30);
      ctx.bezierCurveTo(120, 10, 130, 40, 140, 25);
      ctx.stroke();
    }),
  );

  page.drawImage(logo, { x: 40, y: 706, width: 50, height: 25 });
  page.drawText("شركة النموذج للتجارة", {
    x: 330,
    y: 730,
    size: 15,
    font: arabic,
    color: green,
  });
  page.drawText("Sample Trading Company Ltd.", {
    x: 200,
    y: 708,
    size: 13,
    font: bold,
    color: green,
  });
  page.drawLine({
    start: { x: 54, y: 698 },
    end: { x: 558, y: 698 },
    thickness: 0.8,
    color: green,
  });

  page.drawText("17", { x: 54, y: 650, size: 12, font: regular, color: black });
  page.drawText("th", { x: 68, y: 654, size: 8, font: regular, color: black });
  page.drawText(" May 2026", { x: 76, y: 650, size: 12, font: regular, color: black });

  const title = "TO WHOM IT MAY CONCERN";
  const titleWidth = bold.widthOfTextAtSize(title, 14);
  page.drawText(title, {
    x: (612 - titleWidth) / 2,
    y: 610,
    size: 14,
    font: bold,
    color: black,
  });
  page.drawRectangle({
    x: (612 - titleWidth) / 2,
    y: 606,
    width: titleWidth,
    height: 1,
    color: black,
  });

  const bodySize = 11;
  const nameLead = "This is to certify that ";
  const nameBold = "Mr. Naimatullah";
  const nameRest = ", holder of ID No. 2611055829,";
  let cursor = 54;
  const bodyY = 566;
  page.drawText(nameLead, { x: cursor, y: bodyY, size: bodySize, font: regular, color: black });
  cursor += regular.widthOfTextAtSize(nameLead, bodySize);
  page.drawText(nameBold, { x: cursor, y: bodyY, size: bodySize, font: bold, color: black });
  cursor += bold.widthOfTextAtSize(nameBold, bodySize);
  page.drawText(nameRest, { x: cursor, y: bodyY, size: bodySize, font: regular, color: black });

  const lines: string[] = [
    "was employed with our organisation as a CP Supervisor from 01 May",
    "2025 to 08 May 2026. During his tenure he supervised installation",
    "and maintenance work in accordance with project requirements.",
  ];
  let y = bodyY - 16;
  for (const line of lines) {
    page.drawText(line, { x: 54, y, size: bodySize, font: regular, color: black });
    y -= 16;
  }

  page.drawText("For and on behalf of", { x: 54, y: 470, size: 11, font: bold, color: black });
  page.drawText("Sample Trading Company Ltd.", { x: 54, y: 452, size: 11, font: bold, color: black });
  page.drawImage(signature, { x: 54, y: 400, width: 60, height: 28 });
  page.drawImage(stamp, { x: 150, y: 340, width: 70, height: 70 });

  // Ruled 3x3 table.
  const tableLeft = 54;
  const tableRight = 450;
  const tableTop = 300;
  const rowHeight = 20;
  for (let row = 0; row <= 3; row++) {
    page.drawLine({
      start: { x: tableLeft, y: tableTop - row * rowHeight },
      end: { x: tableRight, y: tableTop - row * rowHeight },
      thickness: 0.7,
      color: black,
    });
  }
  for (let col = 0; col <= 3; col++) {
    const x = tableLeft + (col * (tableRight - tableLeft)) / 3;
    page.drawLine({
      start: { x, y: tableTop },
      end: { x, y: tableTop - rowHeight * 3 },
      thickness: 0.7,
      color: black,
    });
  }
  const rows = [
    ["Item", "Qty", "Amount"],
    ["Supervision", "12", "4,800"],
    ["Inspection", "6", "2,400"],
  ];
  rows.forEach((row, rowIndex) => {
    row.forEach((cell, colIndex) => {
      const x = tableLeft + (colIndex * (tableRight - tableLeft)) / 3 + 4;
      page.drawText(cell, {
        x,
        y: tableTop - (rowIndex + 1) * rowHeight + 6,
        size: 10,
        font: rowIndex === 0 ? bold : regular,
        color: black,
      });
    });
  });

  page.drawLine({
    start: { x: 54, y: 78 },
    end: { x: 558, y: 78 },
    thickness: 0.8,
    color: green,
  });
  page.drawText("P.O Box 2165 - Al-khobar 34413 - Kingdom of Saudi Arabia", {
    x: 54,
    y: 64,
    size: 8,
    font: regular,
    color: green,
  });
  // RTL footer: the Arabic label sits to the right of the email, so the
  // visual order is "info@example.com" then the label.
  page.drawText("info@example.com", {
    x: 330,
    y: 64,
    size: 8,
    font: regular,
    color: green,
  });
  page.drawText("المملكة العربية السعودية - الخبر", {
    x: 430,
    y: 64,
    size: 8,
    font: arabic,
    color: green,
  });
  page.drawText("Tel: +966-13-8204311  Fax: +966-13-8204312", {
    x: 54,
    y: 50,
    size: 8,
    font: regular,
    color: green,
  });
  page.drawText("+966-13-8204311", {
    x: 430,
    y: 50,
    size: 8,
    font: regular,
    color: green,
  });
  page.drawText("هاتف", {
    x: 530,
    y: 50,
    size: 8,
    font: arabic,
    color: green,
  });

  return pdf.save();
}

/**
 * A one-page bilingual letter with a longer body laid out as many separate
 * paragraphs. Faithful spacing makes the reflowed Word flow taller than the
 * page (each single-line paragraph inflates its block gap), so the page-fit
 * pass has to compress it back to one page. Without that pass the footer
 * spills alone onto a second page — the regression this guards against.
 */
export async function createLongBodyLetterheadPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const page = pdf.addPage([595.56, 842.52]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const arabicBytes = readFileSync(path.join(process.cwd(), "src/assets/fonts/DejaVuSans.ttf"));
  const arabic = await pdf.embedFont(arabicBytes, { subset: true });
  const green = rgb(0.392, 0.608, 0.247);
  const black = rgb(0, 0, 0);

  const logo = await pdf.embedJpg(
    await makeJpeg(120, 60, (ctx) => {
      ctx.fillStyle = "#649b3f";
      ctx.fillRect(4, 4, 112, 52);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(12, 12, 96, 36);
    }),
  );
  const stamp = await pdf.embedJpg(
    await makeJpeg(140, 140, (ctx) => {
      ctx.strokeStyle = "#2f6f9f";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(70, 70, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#2f6f9f";
      ctx.fillRect(40, 64, 60, 10);
    }),
  );
  const signature = await pdf.embedJpg(
    await makeJpeg(150, 70, (ctx) => {
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 50);
      ctx.bezierCurveTo(40, 10, 70, 65, 100, 30);
      ctx.stroke();
    }),
  );

  page.drawImage(logo, { x: 40, y: 754, width: 50, height: 25 });
  page.drawText("شركة النموذج للتجارة المحدودة", {
    x: 300,
    y: 778,
    size: 16,
    font: arabic,
    color: green,
  });
  page.drawText("Sample Trading Company Ltd.", {
    x: 120,
    y: 756,
    size: 13,
    font: bold,
    color: green,
  });
  page.drawLine({ start: { x: 54, y: 746 }, end: { x: 558, y: 746 }, thickness: 0.8, color: green });

  page.drawText("17th May 2026", { x: 54, y: 706, size: 12, font: regular, color: black });
  page.drawText("TO WHOM IT MAY CONCERN", { x: 54, y: 676, size: 13, font: bold, color: black });

  const phrases = [
    "This is to certify that Mr. Naimatullah, holding ID No. 2611055829, was employed with our organisation.",
    "During his tenure he was deployed on the Al Waha DBN Project at the Sipchem West Park, Al Jubail.",
    "He effectively coordinated manpower, monitored installation activities and ensured compliance.",
    "Throughout his employment he demonstrated strong leadership and technical knowledge.",
    "He proved to be a reliable, hardworking and dedicated professional whose contributions were valued.",
  ];
  let y = 650;
  for (let index = 0; index < 18; index++) {
    page.drawText(phrases[index % phrases.length].slice(0, 96), {
      x: 54,
      y,
      size: 10,
      font: regular,
      color: black,
    });
    y -= 22;
  }

  const signY = y - 14;
  page.drawText("For and on behalf of", { x: 54, y: signY, size: 10, font: bold, color: black });
  page.drawText("Sample Trading Company Ltd.", { x: 54, y: signY - 16, size: 10, font: bold, color: black });
  page.drawImage(signature, { x: 54, y: signY - 60, width: 60, height: 28 });
  page.drawImage(stamp, { x: 150, y: signY - 88, width: 70, height: 70 });
  page.drawText("___________________", { x: 54, y: signY - 96, size: 10, font: regular, color: black });
  page.drawText("Yan Weibing", { x: 54, y: signY - 110, size: 10, font: regular, color: black });
  page.drawText("Project Manager", { x: 54, y: signY - 124, size: 10, font: regular, color: black });

  page.drawLine({ start: { x: 54, y: 78 }, end: { x: 558, y: 78 }, thickness: 0.8, color: green });
  page.drawText("P.O Box 2165 - Al-khobar 34413 - Kingdom of Saudi Arabia", {
    x: 54,
    y: 64,
    size: 8,
    font: regular,
    color: green,
  });
  page.drawText("info@example.com", { x: 330, y: 64, size: 8, font: regular, color: green });
  page.drawText("المملكة العربية السعودية - الخبر", {
    x: 430,
    y: 64,
    size: 8,
    font: arabic,
    color: green,
  });
  page.drawText("Tel: +966-13-8204311  Fax: +966-13-8204312", {
    x: 54,
    y: 50,
    size: 8,
    font: regular,
    color: green,
  });
  page.drawText("+966-13-8204311", { x: 430, y: 50, size: 8, font: regular, color: green });
  page.drawText("هاتف", { x: 530, y: 50, size: 8, font: arabic, color: green });

  return pdf.save();
}
