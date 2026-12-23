import JSZip from "jszip";
import { cvToDocx, cvToPdf, safeFileName } from "./export";
import { paperPoints, paperSizeForCountry, paperTwips } from "./countries";
import type { CvDocument } from "./model";

export type CoverLetter = {
  subject?: string;
  body: string;
  company?: string;
  jobTitle?: string;
};

export type ApplicationPackOutput = {
  name: string;
  mime: string;
  data: Uint8Array;
  /** Files included in the archive, for display. */
  contents: string[];
  warnings: string[];
};

function contactLine(cv: CvDocument): string {
  const c = cv.contact;
  return [c.email, c.phone, c.location, c.website, c.linkedin].filter(Boolean).join("  ·  ");
}

export function renderCoverLetterText(cv: CvDocument, letter: CoverLetter): string {
  const lines: string[] = [];
  if (letter.subject) lines.push(`Subject: ${letter.subject}`, "");
  lines.push(letter.body.trim());
  lines.push("", cv.contact.fullName || "Your name");
  const contact = contactLine(cv);
  if (contact) lines.push(contact);
  return lines.join("\n").trim() + "\n";
}

export async function renderCoverLetterDocx(cv: CvDocument, letter: CoverLetter): Promise<Uint8Array> {
  const { Document, Packer, Paragraph, TextRun } = await import("docx");
  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      children: [new TextRun({ text: cv.contact.fullName || "Your name", bold: true, size: 32 })],
      spacing: { after: 40 },
    }),
  ];
  const contact = contactLine(cv);
  if (contact) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: contact, size: 18, color: "475569" })],
        spacing: { after: 200 },
      }),
    );
  }
  if (letter.subject) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: `Subject: ${letter.subject}`, bold: true })],
        spacing: { after: 160 },
      }),
    );
  }
  for (const block of letter.body.split(/\n{2,}/)) {
    for (const line of block.split(/\n/)) {
      children.push(new Paragraph({ children: [new TextRun(line)], spacing: { after: 80 } }));
    }
    children.push(new Paragraph({ text: "", spacing: { after: 80 } }));
  }
  children.push(
    new Paragraph({
      children: [new TextRun({ text: cv.contact.fullName || "Your name", bold: true })],
      spacing: { before: 120 },
    }),
  );

  const [pageWidthTwips, pageHeightTwips] = paperTwips(paperSizeForCountry(cv.country));
  const doc = new Document({
    creator: "DOCNYX",
    title: letter.subject || `Cover letter — ${cv.contact.fullName || cv.name}`,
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
  return new Uint8Array(await Packer.toBuffer(doc));
}

const MARGIN = 56;

export async function renderCoverLetterPdf(cv: CvDocument, letter: CoverLetter): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [PAGE_W, PAGE_H] = paperPoints(paperSizeForCountry(cv.country));

  const page = doc.addPage([PAGE_W, PAGE_H]);
  const width = PAGE_W - MARGIN * 2;
  const dark = rgb(0.07, 0.09, 0.12);
  const muted = rgb(0.4, 0.45, 0.52);
  let y = PAGE_H - MARGIN;

  const wrap = (text: string, size: number, activeFont: typeof font): string[] => {
    const out: string[] = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (activeFont.widthOfTextAtSize(candidate, size) > width) {
          if (line) out.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      out.push(line);
    }
    return out;
  };

  page.drawText(cv.contact.fullName || "Your name", { x: MARGIN, y, size: 17, font: bold, color: dark });
  y -= 20;
  const contact = contactLine(cv);
  if (contact) {
    for (const line of wrap(contact, 9, font)) {
      page.drawText(line, { x: MARGIN, y, size: 9, font, color: muted });
      y -= 12;
    }
  }
  y -= 18;

  if (letter.subject) {
    for (const line of wrap(`Subject: ${letter.subject}`, 11, bold)) {
      page.drawText(line, { x: MARGIN, y, size: 11, font: bold, color: dark });
      y -= 15;
    }
    y -= 10;
  }

  for (const block of letter.body.split(/\n{2,}/)) {
    for (const line of wrap(block.replace(/\n/g, " "), 11, font)) {
      if (y < MARGIN + 16) break;
      page.drawText(line, { x: MARGIN, y, size: 11, font, color: dark });
      y -= 16;
    }
    y -= 8;
  }

  if (y > MARGIN + 16) {
    y -= 6;
    page.drawText(cv.contact.fullName || "Your name", { x: MARGIN, y, size: 11, font: bold, color: dark });
  }

  return doc.save({ useObjectStreams: true });
}

/**
 * Builds one download containing the tailored CV and the cover letter in the
 * same format, plus a plain-text copy of the letter so it can be pasted into an
 * online application form. If the letter cannot be rendered in the chosen
 * format (for example, non-Latin text), the plain-text copy is kept and a
 * warning explains why the whole pack did not fail.
 */
export async function buildApplicationPack(
  cv: CvDocument,
  letter: CoverLetter,
  format: "pdf" | "docx",
): Promise<ApplicationPackOutput> {
  const base = safeFileName(cv.name);
  const zip = new JSZip();
  const contents: string[] = [];
  const warnings: string[] = [];
  const folder = zip.folder(base) ?? zip;

  const cvBytes = format === "pdf" ? await cvToPdf(cv) : await cvToDocx(cv);
  const cvName = `cv.${format}`;
  folder.file(cvName, cvBytes);
  contents.push(cvName);

  try {
    const letterBytes =
      format === "pdf" ? await renderCoverLetterPdf(cv, letter) : await renderCoverLetterDocx(cv, letter);
    const letterName = `cover-letter.${format}`;
    folder.file(letterName, letterBytes);
    contents.push(letterName);
  } catch (error) {
    warnings.push(
      `The cover letter could not be rendered as ${format.toUpperCase()} (${
        error instanceof Error ? error.message : "unknown error"
      }). A plain-text copy was included instead.`,
    );
  }

  const textName = "cover-letter.txt";
  folder.file(textName, renderCoverLetterText(cv, letter));
  contents.push(textName);

  const data = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return {
    name: `${base}-application-pack.zip`,
    mime: "application/zip",
    data,
    contents,
    warnings,
  };
}
