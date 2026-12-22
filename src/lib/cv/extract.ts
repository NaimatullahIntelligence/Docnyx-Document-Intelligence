import { extractPdf } from "@/lib/pdf/extract";

/**
 * Extracts plain text from an uploaded CV in any of the formats DOCNYX accepts
 * for parsing: PDF (text layer), DOCX, PPTX text or plain text.
 */
export async function extractCvText(data: Uint8Array, name: string, mime: string): Promise<string> {
  const lower = name.toLowerCase();

  if (mime === "application/pdf" || lower.endsWith(".pdf")) {
    const pdf = await extractPdf(data);
    if (!pdf.hasText) {
      throw new Error(
        "This PDF has no text layer, so it looks scanned. Run it through the OCR tool first, then import the result here.",
      );
    }
    return pdf.pages.map((page) => page.text).join("\n\n");
  }

  if (mime.includes("wordprocessingml") || lower.endsWith(".docx")) {
    const mammoth = (await import("mammoth")).default;
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(data) });
    return value;
  }

  if (mime === "text/plain" || lower.endsWith(".txt") || lower.endsWith(".md")) {
    return Buffer.from(data).toString("utf8");
  }

  throw new Error("Unsupported file type. Upload a PDF, DOCX or TXT CV.");
}
