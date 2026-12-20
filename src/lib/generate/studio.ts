import type { Paragraph as DocxParagraph, Table as DocxTable } from "docx";

export type GeneratedSection = {
  heading?: string;
  body?: string;
  bullets?: string[];
};

export type GeneratedTable = {
  headers: string[];
  rows: string[][];
};

export type GenerationSpec = {
  title: string;
  subtitle?: string;
  company?: string;
  reference?: string;
  date?: string;
  sections: GeneratedSection[];
  table?: GeneratedTable;
  format: "docx" | "xlsx" | "pptx" | "pdf";
};

export type GenerationOutput = {
  name: string;
  mime: string;
  data: Uint8Array;
};

const MIME: Record<GenerationSpec["format"], string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pdf: "application/pdf",
};

export async function generateDocument(spec: GenerationSpec): Promise<GenerationOutput> {
  const baseName =
    (spec.title || "document")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "document";

  switch (spec.format) {
    case "docx":
      return { name: `${baseName}.docx`, mime: MIME.docx, data: await buildDocx(spec) };
    case "xlsx":
      return { name: `${baseName}.xlsx`, mime: MIME.xlsx, data: await buildXlsx(spec) };
    case "pptx":
      return { name: `${baseName}.pptx`, mime: MIME.pptx, data: await buildPptx(spec) };
    default:
      return { name: `${baseName}.pdf`, mime: MIME.pdf, data: await buildPdf(spec) };
  }
}

async function buildDocx(spec: GenerationSpec): Promise<Uint8Array> {
  const { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, TextRun, WidthType } =
    await import("docx");
  const children: (DocxParagraph | DocxTable)[] = [];

  children.push(
    new Paragraph({
      text: spec.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
  );

  if (spec.subtitle) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: spec.subtitle, italics: true, size: 24, color: "555555" })],
        spacing: { after: 240 },
      }),
    );
  }

  const meta: string[] = [];
  if (spec.company) meta.push(spec.company);
  if (spec.reference) meta.push(`Ref: ${spec.reference}`);
  if (spec.date) meta.push(spec.date);
  if (meta.length > 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: meta.join("  •  "), size: 18, color: "777777" })],
        spacing: { after: 360 },
      }),
    );
  }

  for (const section of spec.sections) {
    if (section.heading) {
      children.push(
        new Paragraph({
          text: section.heading,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 280, after: 120 },
        }),
      );
    }
    if (section.body) {
      for (const paragraph of section.body.split(/\n{1,}/)) {
        if (paragraph.trim()) {
          children.push(new Paragraph({ text: paragraph.trim(), spacing: { after: 140 } }));
        }
      }
    }
    for (const bullet of section.bullets ?? []) {
      children.push(
        new Paragraph({
          text: bullet,
          bullet: { level: 0 },
          spacing: { after: 80 },
        }),
      );
    }
  }

  if (spec.table && spec.table.rows.length > 0) {
    children.push(
      new Paragraph({
        text: "Details",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 280, after: 120 },
      }),
    );

    const headerRow = new TableRow({
      tableHeader: true,
      children: spec.table.headers.map(
        (header) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: header, bold: true })] })] }),
      ),
    });

    const rows = spec.table.rows.map(
      (row) =>
        new TableRow({
          children: spec.table!.headers.map(
            (_, index) => new TableCell({ children: [new Paragraph(String(row[index] ?? ""))] }),
          ),
        }),
    );

    children.push(
      new Table({
        rows: [headerRow, ...rows],
        width: { size: 100, type: WidthType.PERCENTAGE },
      }),
    );
  }

  const doc = new Document({
    creator: "DOCNYX",
    title: spec.title,
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}

async function buildXlsx(spec: GenerationSpec): Promise<Uint8Array> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();

  const summary: (string | number)[][] = [["Field", "Value"]];
  summary.push(["Title", spec.title]);
  if (spec.subtitle) summary.push(["Subtitle", spec.subtitle]);
  if (spec.company) summary.push(["Company", spec.company]);
  if (spec.reference) summary.push(["Reference", spec.reference]);
  if (spec.date) summary.push(["Date", spec.date]);
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summary), "Summary");

  if (spec.table && spec.table.rows.length > 0) {
    const sheet = XLSX.utils.aoa_to_sheet([spec.table.headers, ...spec.table.rows]);
    sheet["!cols"] = spec.table.headers.map(() => ({ wch: 24 }));
    XLSX.utils.book_append_sheet(workbook, sheet, "Details");
  }

  const content: string[][] = [];
  for (const section of spec.sections) {
    if (section.heading) content.push([section.heading]);
    if (section.body) content.push([section.body]);
    for (const bullet of section.bullets ?? []) content.push([`• ${bullet}`]);
    content.push([]);
  }
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(content), "Content");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  return new Uint8Array(buffer);
}

async function buildPptx(spec: GenerationSpec): Promise<Uint8Array> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.title = spec.title;

  const slide = pptx.addSlide();
  slide.addText(spec.title, { x: 0.6, y: 0.8, w: 8.8, h: 1.1, fontSize: 32, bold: true });
  if (spec.subtitle) {
    slide.addText(spec.subtitle, { x: 0.6, y: 1.9, w: 8.8, h: 0.6, fontSize: 16, color: "555555" });
  }
  const meta = [spec.company, spec.reference, spec.date].filter(Boolean).join("  •  ");
  if (meta) {
    slide.addText(meta, { x: 0.6, y: 2.5, w: 8.8, h: 0.4, fontSize: 12, color: "777777" });
  }

  for (const section of spec.sections) {
    if (!section.heading && !section.body && !(section.bullets ?? []).length) continue;
    const contentSlide = pptx.addSlide();
    if (section.heading) {
      contentSlide.addText(section.heading, { x: 0.6, y: 0.5, w: 8.8, h: 0.7, fontSize: 24, bold: true });
    }
    const lines: string[] = [];
    if (section.body) lines.push(section.body);
    for (const bullet of section.bullets ?? []) lines.push(`• ${bullet}`);
    if (lines.length > 0) {
      contentSlide.addText(lines.join("\n"), { x: 0.6, y: 1.3, w: 8.8, h: 4.4, fontSize: 15 });
    }
  }

  if (spec.table && spec.table.rows.length > 0) {
    const tableSlide = pptx.addSlide();
    tableSlide.addText("Details", { x: 0.6, y: 0.5, w: 8.8, h: 0.7, fontSize: 24, bold: true });
    tableSlide.addTable(
      [spec.table.headers, ...spec.table.rows].map((row) => row.map((cell) => ({ text: cell }))),
      { x: 0.6, y: 1.3, w: 8.8, fontSize: 12 },
    );
  }

  const output = await pptx.write({ outputType: "nodebuffer" });
  const buffer = Buffer.isBuffer(output) ? output : Buffer.from(output as ArrayBuffer);
  return new Uint8Array(buffer);
}

async function buildPdf(spec: GenerationSpec): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const width = 595.28;
  const height = 841.89;
  const margin = 56;
  let page = doc.addPage([width, height]);
  let y = height - margin;

  const newPage = () => {
    page = doc.addPage([width, height]);
    y = height - margin;
  };

  const draw = (text: string, size: number, activeFont = font, gap = 8) => {
    const maxWidth = width - margin * 2;
    const words = text.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (activeFont.widthOfTextAtSize(candidate, size) > maxWidth) {
        if (y < margin + 20) newPage();
        page.drawText(line, { x: margin, y, size, font: activeFont, color: rgb(0.08, 0.09, 0.12) });
        y -= size * 1.45;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      if (y < margin + 20) newPage();
      page.drawText(line, { x: margin, y, size, font: activeFont, color: rgb(0.08, 0.09, 0.12) });
      y -= size * 1.45;
    }
    y -= gap;
  };

  draw(spec.title, 22, bold, 10);
  if (spec.subtitle) draw(spec.subtitle, 13, font, 14);
  const meta = [spec.company, spec.reference, spec.date].filter(Boolean).join("  •  ");
  if (meta) draw(meta, 10, font, 20);

  for (const section of spec.sections) {
    if (section.heading) draw(section.heading, 15, bold, 8);
    if (section.body) draw(section.body, 11, font, 10);
    for (const bullet of section.bullets ?? []) draw(`• ${bullet}`, 11, font, 4);
  }

  if (spec.table && spec.table.rows.length > 0) {
    if (y < margin + 120) newPage();
    draw("Details", 15, bold, 10);
    const columns = spec.table.headers.length;
    const columnWidth = (width - margin * 2) / columns;
    for (const [index, row] of [spec.table.headers, ...spec.table.rows].entries()) {
      if (y < margin + 20) newPage();
      row.forEach((cell, cellIndex) => {
        page.drawText(String(cell).slice(0, 40), {
          x: margin + cellIndex * columnWidth,
          y,
          size: 10,
          font: index === 0 ? bold : font,
          color: rgb(0.08, 0.09, 0.12),
        });
      });
      y -= 16;
    }
  }

  return doc.save({ useObjectStreams: true });
}
