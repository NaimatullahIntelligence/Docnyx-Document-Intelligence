import { buildOutline, type CvBlock } from "./render";
import { resolveTemplate, ARABIC_PERSONAL_HEADING } from "./country-templates";
import { paperPoints, paperSizeForCountry, paperTwips } from "./countries";
import type { CvDocument } from "./model";

export type CvExportOutput = { name: string; mime: string; data: Uint8Array };

export function safeFileName(name: string): string {
  const base = (name || "cv")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return base || "cv";
}

export async function cvToDocx(cv: CvDocument): Promise<Uint8Array> {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    TabStopType,
    TabStopPosition,
  } = await import("docx");

  const template = resolveTemplate(cv.templateId);
  const arabic = cv.headingLanguage === "ar" && Boolean(template.headingsAr);
  const outline = buildOutline(cv, { template });
  const accent = template.accent.replace("#", "").toUpperCase();

  const children: InstanceType<typeof Paragraph>[] = [];

  const heading = (text: string) =>
    new Paragraph({
      children: [new TextRun({ text: !arabic && template.headingCase === "upper" ? text.toUpperCase() : text, bold: true, color: accent, size: 21 })],
      spacing: { before: 220, after: 90 },
      border: template.headingRule ? { bottom: { color: "D9DEE7", space: 3, style: "single" } } : undefined,
    });

  children.push(
    new Paragraph({
      children: [new TextRun({ text: cv.contact.fullName || "Your name", bold: true, size: 40 })],
      spacing: { after: 40 },
    }),
  );

  if (template.photo && template.photo !== "none") {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "[Photo placeholder — add a photo in your word processor]", italics: true, size: 16, color: "94A3B8" })],
        spacing: { after: 60 },
      }),
    );
  }

  if (cv.contact.title) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: cv.contact.title, size: 24, color: "475569" })],
        spacing: { after: 40 },
      }),
    );
  }

  if (outline.contact.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: outline.contact.join("  ·  "), size: 18, color: "475569" })],
        spacing: { after: 120 },
      }),
    );
  }

  if (outline.personal.length) {
    children.push(heading(arabic ? ARABIC_PERSONAL_HEADING : "Personal details"));
    for (const row of outline.personal) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `${row.label}: `, bold: true, size: 19 }), new TextRun({ text: row.value, size: 19 })],
          spacing: { after: 40 },
        }),
      );
    }
  }

  const bullet = (text: string) =>
    new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 40 }, indent: { left: 360 } });

  const pushBlocks = (blocks: CvBlock[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading":
          children.push(heading(block.text));
          break;
        case "paragraph":
          children.push(new Paragraph({ text: block.text, spacing: { after: 100 } }));
          break;
        case "bullets":
          block.items.forEach((item) => children.push(bullet(item)));
          break;
        case "entry": {
          children.push(
            new Paragraph({
              tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
              children: [
                new TextRun({ text: block.title, bold: true }),
                ...(block.meta ? [new TextRun({ text: `\t${block.meta}`, size: 18, color: "64748B" })] : []),
              ],
              spacing: { before: 100, after: 20 },
            }),
          );
          if (block.subtitle) {
            children.push(
              new Paragraph({
                children: [new TextRun({ text: block.subtitle, size: 20, color: "475569" })],
                spacing: { after: 30 },
              }),
            );
          }
          if (block.link) {
            children.push(
              new Paragraph({
                children: [new TextRun({ text: block.link, size: 18, color: accent })],
                spacing: { after: 30 },
              }),
            );
          }
          if (block.detail) {
            children.push(new Paragraph({ text: block.detail, spacing: { after: 60 } }));
          }
          block.bullets?.forEach((item) => children.push(bullet(item)));
          break;
        }
        case "skillGroups":
          for (const group of block.groups) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: `${group.label}: `, bold: true }),
                  new TextRun({ text: group.items.join(", ") }),
                ],
                spacing: { after: 50 },
              }),
            );
          }
          break;
        case "inline":
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: `${block.label}: `, bold: true }),
                new TextRun({ text: block.items.join(", ") }),
              ],
              spacing: { after: 80 },
            }),
          );
          break;
        default:
          break;
      }
    }
  };

  pushBlocks(outline.blocks);
  pushBlocks(outline.sidebar);

  const [pageWidthTwips, pageHeightTwips] = paperTwips(paperSizeForCountry(cv.country));
  const doc = new Document({
    creator: "DOCNYX",
    title: cv.name,
    description: `CV for ${cv.contact.fullName || "unnamed applicant"}`,
    sections: [
      {
        properties: {
          page: {
            size: { width: pageWidthTwips, height: pageHeightTwips },
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}

const MARGIN = 48;

export async function cvToPdf(cv: CvDocument): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const template = resolveTemplate(cv.templateId);
  // The PDF engine only ships Helvetica family fonts, which have no Arabic
  // glyphs. Force English headings here even when the HTML/DOCX use Arabic.
  const outline = buildOutline(cv, { template, headingLanguage: "en" });
  const accent = hexToRgb(template.accent);
  const accentColor = rgb(accent.r, accent.g, accent.b);
  const [PAGE_W, PAGE_H] = paperPoints(paperSizeForCountry(cv.country));

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN;
  };

  const width = PAGE_W - MARGIN * 2;

  const wrap = (text: string, size: number, activeFont: typeof font): string[] => {
    const lines: string[] = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (activeFont.widthOfTextAtSize(candidate, size) > width) {
          if (line) lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }
    return lines;
  };

  const draw = (text: string, size: number, activeFont: typeof font = font, color = rgb(0.07, 0.09, 0.12)) => {
    for (const line of wrap(text, size, activeFont)) {
      if (y < MARGIN + 14) newPage();
      page.drawText(line, { x: MARGIN, y, size, font: activeFont, color });
      y -= size * 1.4;
    }
  };

  const heading = (text: string) => {
    y -= 6;
    if (y < MARGIN + 24) newPage();
    const label = template.headingCase === "upper" ? text.toUpperCase() : text;
    page.drawText(label, { x: MARGIN, y, size: 10.5, font: bold, color: accentColor });
    y -= 4;
    if (template.headingRule) {
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_W - MARGIN, y },
        thickness: 0.6,
        color: rgb(0.85, 0.87, 0.91),
      });
    }
    y -= 6;
  };

  const bullet = (text: string) => {
    for (const line of wrap(text, 10, font)) {
      if (y < MARGIN + 14) newPage();
      page.drawText("•", { x: MARGIN + 6, y, size: 10, font, color: rgb(0.3, 0.34, 0.4) });
      page.drawText(line, { x: MARGIN + 18, y, size: 10, font });
      y -= 10 * 1.4;
    }
  };

  if (template.photo && template.photo !== "none") {
    const boxW = (template.photoWidthMm ?? 28) * 2.83465;
    const boxH = boxW * 1.33;
    const boxX = PAGE_W - MARGIN - boxW;
    const boxY = PAGE_H - MARGIN - boxH;
    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
      borderColor: rgb(0.8, 0.83, 0.88),
      borderWidth: 0.8,
    });
    page.drawText("Photo", { x: boxX + boxW / 2 - 10, y: boxY + boxH / 2, size: 8, font, color: rgb(0.6, 0.65, 0.72) });
    y = boxY - 10;
  }

  page.drawText(cv.contact.fullName || "Your name", { x: MARGIN, y, size: 21, font: bold, color: rgb(0.07, 0.09, 0.12) });
  y -= 26;
  if (cv.contact.title) {
    draw(cv.contact.title, 11, italic, rgb(0.28, 0.33, 0.4));
  }
  if (outline.contact.length) {
    draw(outline.contact.join("  ·  "), 9, font, rgb(0.4, 0.45, 0.52));
  }
  y -= 6;

  if (outline.personal.length) {
    heading("Personal details");
    for (const row of outline.personal) {
      if (y < MARGIN + 14) newPage();
      const label = `${row.label}: `;
      page.drawText(label, { x: MARGIN, y, size: 9.5, font: bold, color: rgb(0.28, 0.33, 0.4) });
      page.drawText(row.value, { x: MARGIN + bold.widthOfTextAtSize(label, 9.5), y, size: 9.5, font });
      y -= 13;
    }
    y -= 4;
  }

  const renderBlocks = (blocks: CvBlock[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading":
          heading(block.text);
          break;
        case "paragraph":
          draw(block.text, 10);
          y -= 2;
          break;
        case "bullets":
          block.items.forEach(bullet);
          break;
        case "entry": {
          if (y < MARGIN + 30) newPage();
          if (block.meta) {
            const metaWidth = font.widthOfTextAtSize(block.meta, 8.5);
            page.drawText(block.title, { x: MARGIN, y, size: 10.5, font: bold });
            page.drawText(block.meta, {
              x: PAGE_W - MARGIN - metaWidth,
              y,
              size: 8.5,
              font,
              color: rgb(0.4, 0.45, 0.52),
            });
          } else {
            page.drawText(block.title, { x: MARGIN, y, size: 10.5, font: bold });
          }
          y -= 14;
          if (block.subtitle) draw(block.subtitle, 9.5, font, rgb(0.28, 0.33, 0.4));
          if (block.link) draw(block.link, 8.5, font, accentColor);
          if (block.detail) {
            draw(block.detail, 10);
            y -= 2;
          }
          block.bullets?.forEach(bullet);
          y -= 4;
          break;
        }
        case "skillGroups":
          for (const group of block.groups) {
            if (y < MARGIN + 14) newPage();
            const label = `${group.label}: `;
            page.drawText(label, { x: MARGIN, y, size: 10, font: bold });
            const value = group.items.join(", ");
            page.drawText(value, { x: MARGIN + font.widthOfTextAtSize(label, 10), y, size: 10, font });
            y -= 14;
          }
          break;
        case "inline": {
          if (y < MARGIN + 14) newPage();
          const label = `${block.label}: `;
          page.drawText(label, { x: MARGIN, y, size: 10, font: bold });
          page.drawText(block.items.join(", "), { x: MARGIN + font.widthOfTextAtSize(label, 10), y, size: 10, font });
          y -= 14;
          break;
        }
        default:
          break;
      }
    }
  };

  renderBlocks(outline.blocks);
  renderBlocks(outline.sidebar);

  return doc.save({ useObjectStreams: true });
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  return { r, g, b };
}

export async function exportCv(cv: CvDocument, format: "docx" | "pdf"): Promise<CvExportOutput> {
  const name = safeFileName(cv.name);
  if (format === "docx") {
    return {
      name: `${name}.docx`,
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      data: await cvToDocx(cv),
    };
  }
  return { name: `${name}.pdf`, mime: "application/pdf", data: await cvToPdf(cv) };
}
