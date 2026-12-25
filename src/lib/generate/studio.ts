import { createCanvas } from "@napi-rs/canvas";
import type {
  Paragraph as DocxParagraph,
  Table as DocxTable,
  TableOfContents as DocxTableOfContents,
} from "docx";

export type GeneratedSection = {
  heading?: string;
  body?: string;
  bullets?: string[];
};

export type GeneratedTable = {
  headers: string[];
  rows: string[][];
};

export type GenerationTheme = "corporate" | "minimal" | "mono";
export type ChartType = "bar" | "line" | "pie";

export type GeneratedChart = {
  title?: string;
  type: ChartType;
  labels: string[];
  values: number[];
};

export type GenerationSpec = {
  title: string;
  subtitle?: string;
  company?: string;
  reference?: string;
  date?: string;
  sections: GeneratedSection[];
  table?: GeneratedTable;
  /** Colour palette applied to headings, tables and charts. */
  theme?: GenerationTheme;
  /** Insert a table of contents built from the section headings. */
  tableOfContents?: boolean;
  charts?: GeneratedChart[];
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

type ThemeSpec = {
  accent: string;
  text: string;
  muted: string;
  palette: string[];
};

const THEMES: Record<GenerationTheme, ThemeSpec> = {
  corporate: {
    accent: "1f4e79",
    text: "1f2937",
    muted: "6b7280",
    palette: ["1f4e79", "2e75b6", "70ad47", "ed7d31", "7030a0"],
  },
  minimal: {
    accent: "111827",
    text: "111827",
    muted: "9ca3af",
    palette: ["111827", "4b5563", "9ca3af", "d1d5db", "374151"],
  },
  mono: {
    accent: "333333",
    text: "333333",
    muted: "777777",
    palette: ["333333", "555555", "777777", "999999", "bbbbbb"],
  },
};

function themeFor(spec: GenerationSpec): ThemeSpec {
  return THEMES[spec.theme ?? "corporate"] ?? THEMES.corporate;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const value = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export async function generateDocument(spec: GenerationSpec): Promise<GenerationOutput> {
  const baseName =
    (spec.title || "document")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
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

const CHART_WIDTH = 640;
const CHART_HEIGHT = 360;

/** Draw a simple bar/line/pie chart to PNG bytes for formats without charts. */
async function renderChartPng(chart: GeneratedChart, theme: ThemeSpec): Promise<Buffer> {
  const canvas = createCanvas(CHART_WIDTH, CHART_HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, CHART_WIDTH, CHART_HEIGHT);

  const pad = { left: 56, right: 24, top: 44, bottom: 56 };
  const plotWidth = CHART_WIDTH - pad.left - pad.right;
  const plotHeight = CHART_HEIGHT - pad.top - pad.bottom;
  const values = chart.values.map((value) => Number(value));
  const labels =
    chart.labels.length === values.length
      ? chart.labels
      : values.map((_, index) => chart.labels[index] ?? String(index + 1));
  const maxValue = Math.max(1, ...values.map((value) => Math.abs(value)));
  const colours = theme.palette;

  ctx.fillStyle = `#${theme.text}`;
  ctx.font = "bold 17px sans-serif";
  ctx.textBaseline = "middle";
  if (chart.title) ctx.fillText(chart.title, pad.left, 24);

  if (chart.type === "pie") {
    const total = values.reduce((sum, value) => sum + Math.max(0, value), 0) || 1;
    const cx = pad.left + plotHeight / 2;
    const cy = pad.top + plotHeight / 2;
    const radius = plotHeight / 2 - 4;
    let angle = -Math.PI / 2;
    values.forEach((value, index) => {
      const slice = (Math.max(0, value) / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = `#${colours[index % colours.length]}`;
      ctx.fill();
      angle += slice;
    });
    ctx.font = "13px sans-serif";
    ctx.textBaseline = "middle";
    const legendX = pad.left + plotHeight + 24;
    labels.forEach((label, index) => {
      const y = pad.top + 18 + index * 22;
      ctx.fillStyle = `#${colours[index % colours.length]}`;
      ctx.fillRect(legendX, y - 6, 12, 12);
      ctx.fillStyle = `#${theme.text}`;
      ctx.fillText(`${label.slice(0, 18)}  ${values[index]}`, legendX + 18, y);
    });
  } else {
    // Axes and horizontal gridlines.
    ctx.strokeStyle = "#d1d5db";
    ctx.lineWidth = 1;
    ctx.font = "12px sans-serif";
    for (let step = 0; step <= 4; step++) {
      const y = pad.top + (plotHeight * step) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotWidth, y);
      ctx.stroke();
      ctx.fillStyle = `#${theme.muted}`;
      const value = Math.round(maxValue * (1 - step / 4));
      ctx.fillText(String(value), 8, y);
    }

    const step = plotWidth / Math.max(1, labels.length);
    if (chart.type === "bar") {
      const barWidth = Math.min(64, step * 0.6);
      values.forEach((value, index) => {
        const x = pad.left + step * index + (step - barWidth) / 2;
        const height = (Math.abs(value) / maxValue) * plotHeight;
        ctx.fillStyle = `#${colours[index % colours.length]}`;
        ctx.fillRect(x, pad.top + plotHeight - height, barWidth, height);
        ctx.fillStyle = `#${theme.text}`;
        ctx.font = "11px sans-serif";
        ctx.fillText(String(value), x + barWidth / 2 - 6, pad.top + plotHeight - height - 12);
      });
    } else {
      ctx.strokeStyle = `#${theme.accent}`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      values.forEach((value, index) => {
        const x = pad.left + step * index + step / 2;
        const y = pad.top + plotHeight - (Math.abs(value) / maxValue) * plotHeight;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      values.forEach((value, index) => {
        const x = pad.left + step * index + step / 2;
        const y = pad.top + plotHeight - (Math.abs(value) / maxValue) * plotHeight;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = `#${theme.accent}`;
        ctx.fill();
      });
    }

    ctx.fillStyle = `#${theme.text}`;
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "top";
    labels.forEach((label, index) => {
      const x = pad.left + step * index + step / 2;
      ctx.fillText(label.slice(0, 12), x - 18, pad.top + plotHeight + 12);
    });
  }

  return Buffer.from(await canvas.encode("png"));
}

async function buildDocx(spec: GenerationSpec): Promise<Uint8Array> {
  const {
    Document,
    Packer,
    Paragraph,
    HeadingLevel,
    Table,
    TableRow,
    TableCell,
    TextRun,
    ImageRun,
    TableOfContents,
    WidthType,
  } = await import("docx");
  const theme = themeFor(spec);
  const children: (DocxParagraph | DocxTable | DocxTableOfContents)[] = [];

  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: spec.title, color: theme.accent, bold: true })],
      spacing: { after: 120 },
    }),
  );

  if (spec.subtitle) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: spec.subtitle, italics: true, size: 24, color: theme.muted }),
        ],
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
        children: [new TextRun({ text: meta.join("  •  "), size: 18, color: theme.muted })],
        spacing: { after: 360 },
      }),
    );
  }

  if (spec.tableOfContents && spec.sections.some((section) => section.heading)) {
    children.push(
      new Paragraph({ text: "Contents", heading: HeadingLevel.HEADING_1, spacing: { after: 120 } }),
    );
    children.push(new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" }));
  }

  for (const section of spec.sections) {
    if (section.heading) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: section.heading, color: theme.accent })],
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
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: "Details", color: theme.accent })],
        spacing: { before: 280, after: 120 },
      }),
    );

    const headerRow = new TableRow({
      tableHeader: true,
      children: spec.table.headers.map(
        (header) =>
          new TableCell({
            children: [
              new Paragraph({ children: [new TextRun({ text: header, bold: true, color: theme.accent })] }),
            ],
          }),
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

  for (const chart of spec.charts ?? []) {
    if (!chart.values.length) continue;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: chart.title ?? "Chart", color: theme.accent })],
        spacing: { before: 280, after: 120 },
      }),
    );
    children.push(
      new Paragraph({
        children: [
          new ImageRun({
            type: "png",
            data: await renderChartPng(chart, theme),
            altText: {
              title: chart.title ?? "Chart",
              description: `${chart.type} chart of ${chart.labels.join(", ")}`,
              name: chart.title ?? "Chart",
            },
            transformation: { width: 560, height: 315 },
          }),
        ],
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

  if (spec.tableOfContents && spec.sections.some((section) => section.heading)) {
    const contents: (string | number)[][] = [["Section"]];
    for (const section of spec.sections) {
      if (section.heading) contents.push([section.heading]);
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(contents), "Contents");
  }

  const summary: (string | number)[][] = [["Field", "Value"]];
  summary.push(["Title", spec.title]);
  if (spec.subtitle) summary.push(["Subtitle", spec.subtitle]);
  if (spec.company) summary.push(["Company", spec.company]);
  if (spec.reference) summary.push(["Reference", spec.reference]);
  if (spec.date) summary.push(["Date", spec.date]);
  if (spec.theme) summary.push(["Theme", spec.theme]);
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

  const chartRows: (string | number)[][] = [];
  for (const chart of spec.charts ?? []) {
    chartRows.push([chart.title ?? `${chart.type} chart`]);
    chartRows.push(["Label", "Value"]);
    const labels = chart.labels.length ? chart.labels : chart.values.map((_, index) => String(index + 1));
    labels.forEach((label, index) => chartRows.push([label, Number(chart.values[index] ?? 0)]));
    chartRows.push([]);
  }
  if (chartRows.length > 0) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(chartRows), "Charts");
  }

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  return new Uint8Array(buffer);
}

async function buildPptx(spec: GenerationSpec): Promise<Uint8Array> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  const theme = themeFor(spec);
  pptx.title = spec.title;

  const slide = pptx.addSlide();
  slide.addText(spec.title, {
    x: 0.6,
    y: 0.8,
    w: 8.8,
    h: 1.1,
    fontSize: 32,
    bold: true,
    color: theme.accent,
  });
  if (spec.subtitle) {
    slide.addText(spec.subtitle, { x: 0.6, y: 1.9, w: 8.8, h: 0.6, fontSize: 16, color: theme.muted });
  }
  const meta = [spec.company, spec.reference, spec.date].filter(Boolean).join("  •  ");
  if (meta) {
    slide.addText(meta, { x: 0.6, y: 2.5, w: 8.8, h: 0.4, fontSize: 12, color: theme.muted });
  }

  const headings = spec.sections.map((section) => section.heading).filter(Boolean) as string[];
  if (spec.tableOfContents && headings.length > 0) {
    const contents = pptx.addSlide();
    contents.addText("Contents", { x: 0.6, y: 0.5, w: 8.8, h: 0.7, fontSize: 24, bold: true, color: theme.accent });
    contents.addText(
      headings.map((heading, index) => `${index + 1}.  ${heading}`).join("\n"),
      { x: 0.6, y: 1.4, w: 8.8, h: 4.8, fontSize: 16, color: theme.text },
    );
  }

  for (const section of spec.sections) {
    if (!section.heading && !section.body && !(section.bullets ?? []).length) continue;
    const contentSlide = pptx.addSlide();
    if (section.heading) {
      contentSlide.addText(section.heading, {
        x: 0.6,
        y: 0.5,
        w: 8.8,
        h: 0.7,
        fontSize: 24,
        bold: true,
        color: theme.accent,
      });
    }
    const lines: string[] = [];
    if (section.body) lines.push(section.body);
    for (const bullet of section.bullets ?? []) lines.push(`• ${bullet}`);
    if (lines.length > 0) {
      contentSlide.addText(lines.join("\n"), {
        x: 0.6,
        y: 1.3,
        w: 8.8,
        h: 4.4,
        fontSize: 15,
        color: theme.text,
      });
    }
  }

  if (spec.table && spec.table.rows.length > 0) {
    const tableSlide = pptx.addSlide();
    tableSlide.addText("Details", {
      x: 0.6,
      y: 0.5,
      w: 8.8,
      h: 0.7,
      fontSize: 24,
      bold: true,
      color: theme.accent,
    });
    tableSlide.addTable(
      [spec.table.headers, ...spec.table.rows].map((row) => row.map((cell) => ({ text: cell }))),
      { x: 0.6, y: 1.3, w: 8.8, fontSize: 12 },
    );
  }

  for (const chart of spec.charts ?? []) {
    if (!chart.values.length) continue;
    const chartSlide = pptx.addSlide();
    chartSlide.addText(chart.title ?? "Chart", {
      x: 0.6,
      y: 0.4,
      w: 8.8,
      h: 0.6,
      fontSize: 22,
      bold: true,
      color: theme.accent,
    });
    const type =
      chart.type === "line"
        ? pptx.ChartType.line
        : chart.type === "pie"
          ? pptx.ChartType.pie
          : pptx.ChartType.bar;
    const chartValues = chart.values.map((value) => Number(value));
    const chartLabels =
      chart.labels.length === chartValues.length
        ? chart.labels
        : chartValues.map((_, index) => chart.labels[index] ?? String(index + 1));
    chartSlide.addChart(type, [{ name: chart.title ?? "Series", labels: chartLabels, values: chartValues }], {
      x: 0.6,
      y: 1.2,
      w: 8.8,
      h: 4.6,
    });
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
  const theme = themeFor(spec);
  const [ar, ag, ab] = hexToRgb01(theme.accent);
  const accent = rgb(ar, ag, ab);
  const [tr, tg, tb] = hexToRgb01(theme.text);
  const ink = rgb(tr, tg, tb);

  const width = 595.28;
  const height = 841.89;
  const margin = 56;
  let page = doc.addPage([width, height]);
  let y = height - margin;

  const newPage = () => {
    page = doc.addPage([width, height]);
    y = height - margin;
  };

  const draw = (text: string, size: number, activeFont = font, gap = 8, color = ink) => {
    const maxWidth = width - margin * 2;
    const words = text.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (activeFont.widthOfTextAtSize(candidate, size) > maxWidth) {
        if (y < margin + 20) newPage();
        page.drawText(line, { x: margin, y, size, font: activeFont, color });
        y -= size * 1.45;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      if (y < margin + 20) newPage();
      page.drawText(line, { x: margin, y, size, font: activeFont, color });
      y -= size * 1.45;
    }
    y -= gap;
  };

  const muted = rgb(...hexToRgb01(theme.muted));
  draw(spec.title, 22, bold, 10, accent);
  if (spec.subtitle) draw(spec.subtitle, 13, font, 14, muted);
  const meta = [spec.company, spec.reference, spec.date].filter(Boolean).join("  •  ");
  if (meta) draw(meta, 10, font, 20, muted);

  if (spec.tableOfContents && spec.sections.some((section) => section.heading)) {
    draw("Contents", 15, bold, 8, accent);
    for (const section of spec.sections) {
      if (section.heading) draw(`•  ${section.heading}`, 11, font, 4);
    }
    y -= 8;
  }

  for (const section of spec.sections) {
    if (section.heading) draw(section.heading, 15, bold, 8, accent);
    if (section.body) draw(section.body, 11, font, 10);
    for (const bullet of section.bullets ?? []) draw(`• ${bullet}`, 11, font, 4);
  }

  if (spec.table && spec.table.rows.length > 0) {
    if (y < margin + 120) newPage();
    draw("Details", 15, bold, 10, accent);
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
          color: index === 0 ? accent : ink,
        });
      });
      y -= 16;
    }
  }

  for (const chart of spec.charts ?? []) {
    if (!chart.values.length) continue;
    const png = await doc.embedPng(Uint8Array.from(await renderChartPng(chart, theme)));
    const imageWidth = width - margin * 2;
    const imageHeight = (imageWidth * CHART_HEIGHT) / CHART_WIDTH;
    if (y < margin + imageHeight + 24) newPage();
    if (chart.title) draw(chart.title, 15, bold, 8, accent);
    page.drawImage(png, { x: margin, y: y - imageHeight, width: imageWidth, height: imageHeight });
    y -= imageHeight + 20;
  }

  return doc.save({ useObjectStreams: true });
}
