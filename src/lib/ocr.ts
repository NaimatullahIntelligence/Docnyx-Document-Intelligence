import path from "node:path";
import { createWorker, type Worker } from "tesseract.js";

const CACHE_PATH = process.env.OCR_CACHE_PATH ?? path.join(process.cwd(), ".cache", "tessdata");

export type OcrLanguage = "eng" | "ara" | "eng+ara";

export type OcrPageResult = {
  number: number;
  text: string;
  confidence: number;
  words: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }[];
};

let workerPromise: Promise<Worker> | null = null;
let workerLang: OcrLanguage = "eng";

async function getWorker(lang: OcrLanguage): Promise<Worker> {
  if (!workerPromise || workerLang !== lang) {
    if (workerPromise) {
      const existing = await workerPromise.catch(() => null);
      if (existing) await existing.terminate();
    }
    workerLang = lang;
    workerPromise = createWorker(lang, 1, {
      logger: () => {},
      errorHandler: () => {},
      cachePath: CACHE_PATH,
    });
  }
  return workerPromise;
}

export async function terminateOcr(): Promise<void> {
  if (workerPromise) {
    const worker = await workerPromise.catch(() => null);
    if (worker) await worker.terminate();
    workerPromise = null;
  }
}

/** OCR one image buffer. Returns text plus average confidence and word boxes. */
export async function ocrImage(
  buffer: Buffer,
  lang: OcrLanguage = "eng",
): Promise<{ text: string; confidence: number; words: OcrPageResult["words"] }> {
  const worker = await getWorker(lang);
  // Word boxes are only emitted when block output is requested.
  const result = await worker.recognize(buffer, {}, { text: true, blocks: true } as never);
  const data = result.data as {
    text: string;
    confidence: number;
    words?: unknown[];
    blocks?: unknown[];
  };

  const words = Array.isArray(data.words) && data.words.length > 0
    ? (data.words as OcrPageResult["words"])
    : extractWords(data.blocks);

  return {
    text: data.text ?? "",
    confidence: data.confidence ?? 0,
    words,
  };
}

type RawWord = {
  text?: string;
  confidence?: number;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
};

/** Flatten tesseract blocks → paragraphs → lines → words. */
function extractWords(blocks: unknown): OcrPageResult["words"] {
  if (!Array.isArray(blocks)) return [];
  const words: OcrPageResult["words"] = [];

  for (const block of blocks) {
    const paragraphs = (block as { paragraphs?: unknown[] }).paragraphs ?? [];
    for (const paragraph of paragraphs) {
      const lines = (paragraph as { lines?: unknown[] }).lines ?? [];
      for (const line of lines) {
        const lineWords = (line as { words?: RawWord[] }).words ?? [];
        for (const word of lineWords) {
          if (!word.text?.trim() || !word.bbox) continue;
          words.push({
            text: word.text,
            confidence: word.confidence ?? 0,
            bbox: {
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
            },
          });
        }
      }
    }
  }

  return words;
}

/** OCR a rendered page image and keep the word boxes for coordinate output. */
export async function ocrPage(
  buffer: Buffer,
  number: number,
  lang: OcrLanguage = "eng",
): Promise<OcrPageResult> {
  const result = await ocrImage(buffer, lang);
  return { number, text: result.text, confidence: result.confidence, words: result.words };
}
