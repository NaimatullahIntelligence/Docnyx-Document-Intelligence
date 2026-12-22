import path from "node:path";
import { createWorker, OEM, PSM, type Worker } from "tesseract.js";

const CACHE_PATH = process.env.OCR_CACHE_PATH ?? path.join(process.cwd(), ".cache", "tessdata");

export type OcrLanguage = string;

export type OcrBbox = { x0: number; y0: number; x1: number; y1: number };

export type OcrWord = { text: string; confidence: number; bbox: OcrBbox };

export type OcrLine = { text: string; confidence: number; bbox: OcrBbox };

export type OcrParagraph = { text: string; confidence: number; lines: OcrLine[] };

export type OcrPageResult = {
  number: number;
  text: string;
  confidence: number;
  words: OcrWord[];
  paragraphs: OcrParagraph[];
};

export type OcrPageOutput = {
  number: number;
  text: string;
  confidence: number;
  paragraphs: OcrParagraph[];
};

export type OcrDetection = {
  orientationDegrees: number;
  script: string | null;
  scriptConfidence: number | null;
  orientationConfidence: number | null;
};

/** Tesseract OSD script names mapped to Tesseract language packs. */
const SCRIPT_LANGUAGES: Record<string, string> = {
  Arabic: "ara+eng",
  Latin: "eng",
  Cyrillic: "rus+eng",
  Devanagari: "hin+eng",
  Han: "chi_sim+eng",
  Japanese: "jpn+eng",
  Korean: "kor+eng",
  Hebrew: "heb+eng",
  Greek: "ell+eng",
  Bengali: "ben+eng",
  Thai: "tha+eng",
  Tamil: "tam+eng",
  Telugu: "tel+eng",
  Gujarati: "guj+eng",
  Gurmukhi: "pan+eng",
  Kannada: "kan+eng",
  Malayalam: "mal+eng",
  Sinhala: "sin+eng",
  Myanmar: "mya+eng",
  Khmer: "khm+eng",
  Lao: "lao+eng",
  Georgian: "kat+eng",
  Armenian: "hye+eng",
  Ethiopic: "amh+eng",
};

/** Script confidence from OSD is roughly 0–5; below this it is unreliable. */
const MIN_SCRIPT_CONFIDENCE = 1.5;

/**
 * Resolves the language pack for a page. With "auto", the script detected by
 * Tesseract OSD picks a sensible pack; otherwise the user's choice wins.
 */
export function resolvePageLanguage(
  primary: unknown,
  extra: unknown,
  detection?: OcrDetection | null,
): string {
  const choice = typeof primary === "string" ? primary.trim().toLowerCase() : "auto";
  if (choice && choice !== "auto") return normalizeOcrLanguage(choice, extra);
  const script = detection?.script ?? null;
  const confidence = detection?.scriptConfidence ?? 0;
  const detected =
    script && confidence >= MIN_SCRIPT_CONFIDENCE ? SCRIPT_LANGUAGES[script] ?? null : null;
  return normalizeOcrLanguage(detected ?? "eng", extra);
}

/**
 * Sanitises Tesseract language codes ("eng", "ara", "eng+ara") and combines
 * them with any extra codes the user supplied. Supports any language whose
 * traineddata Tesseract can download, while rejecting arbitrary input.
 */
export function normalizeOcrLanguage(primary?: unknown, extra?: unknown): string {
  const raw = [primary, extra]
    .filter((value) => typeof value === "string" && value.trim().length > 0)
    .join("+");
  const codes = raw
    .toLowerCase()
    .split(/[+,\s]+/)
    .map((code) => code.replace(/[^a-z0-9_]/g, ""))
    .filter((code) => code.length >= 2 && code.length <= 24);
  const unique = Array.from(new Set(codes)).slice(0, 6);
  return unique.length > 0 ? unique.join("+") : "eng";
}

export function isLanguageError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /traineddata|language data|Failed to fetch|ENOENT|404/i.test(message);
}

let workerPromise: Promise<Worker> | null = null;
let workerLang = "eng";
let osdWorkerPromise: Promise<Worker> | null = null;
let runQueue: Promise<unknown> = Promise.resolve();

function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = runQueue.then(task, task);
  runQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function createOsdWorker(): Promise<Worker> {
  const worker = await createWorker("osd", OEM.TESSERACT_ONLY, {
    logger: () => {},
    errorHandler: () => {},
    cachePath: CACHE_PATH,
  });
  await worker.setParameters({ user_defined_dpi: "300" });
  return worker;
}

/**
 * Detects page orientation (0/90/180/270 clockwise correction) and the
 * dominant script using Tesseract's orientation and script detection model.
 */
export async function detectPage(buffer: Buffer): Promise<OcrDetection> {
  try {
    if (!osdWorkerPromise) {
      osdWorkerPromise = createOsdWorker();
      osdWorkerPromise.catch(() => {
        osdWorkerPromise = null;
      });
    }
    const worker = await osdWorkerPromise;
    const result = await runExclusive(() => worker.detect(buffer));
    const data = result.data as {
      orientation_degrees?: number | null;
      script?: string | null;
      script_confidence?: number | null;
      orientation_confidence?: number | null;
    };
    const orientation =
      typeof data.orientation_degrees === "number" ? data.orientation_degrees : 0;
    return {
      orientationDegrees: ((orientation % 360) + 360) % 360,
      script: typeof data.script === "string" ? data.script : null,
      scriptConfidence:
        typeof data.script_confidence === "number" ? data.script_confidence : null,
      orientationConfidence:
        typeof data.orientation_confidence === "number" ? data.orientation_confidence : null,
    };
  } catch {
    return {
      orientationDegrees: 0,
      script: null,
      scriptConfidence: null,
      orientationConfidence: null,
    };
  }
}

async function createOcrWorker(lang: OcrLanguage): Promise<Worker> {
  try {
    const worker = await createWorker(lang, 1, {
      logger: () => {},
      errorHandler: () => {},
      cachePath: CACHE_PATH,
    });
    // Keep spacing between words/columns and give Tesseract a sane DPI hint
    // for images (such as canvas PNG exports) that carry no DPI metadata.
    await worker.setParameters({
      preserve_interword_spaces: "1",
      user_defined_dpi: "300",
      tessedit_pageseg_mode: PSM.AUTO,
    });
    return worker;
  } catch (error) {
    if (isLanguageError(error)) {
      throw new Error(
        `Could not load OCR language data for "${lang}". Check the language codes and your network connection, then try again.`,
      );
    }
    throw error;
  }
}

async function getWorker(lang: OcrLanguage): Promise<Worker> {
  if (!workerPromise || workerLang !== lang) {
    if (workerPromise) {
      const existing = await workerPromise.catch(() => null);
      if (existing) await existing.terminate();
    }
    workerLang = lang;
    workerPromise = createOcrWorker(lang);
    workerPromise.catch(() => {
      workerPromise = null;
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
  if (osdWorkerPromise) {
    const worker = await osdWorkerPromise.catch(() => null);
    if (worker) await worker.terminate();
    osdWorkerPromise = null;
  }
}

async function recognizeWith(
  worker: Worker,
  buffer: Buffer,
  psm: PSM,
): Promise<{
  text: string;
  confidence: number;
  words: OcrWord[];
  paragraphs: OcrParagraph[];
}> {
  await worker.setParameters({ tessedit_pageseg_mode: psm });
  const result = await worker.recognize(buffer, {}, { text: true, blocks: true } as never);
  const data = result.data as {
    text: string;
    confidence: number;
    words?: unknown[];
    blocks?: unknown[];
  };

  const structure = extractStructure(data.blocks);
  const words = Array.isArray(data.words) && data.words.length > 0
    ? (data.words as OcrWord[])
    : structure.words;

  return {
    text: data.text ?? "",
    confidence: data.confidence ?? 0,
    words,
    paragraphs: structure.paragraphs,
  };
}

/**
 * OCR one image buffer. Returns text, confidence, word boxes and paragraph
 * structure. When the automatic layout pass is weak, a sparse-text pass is
 * tried and the better result kept.
 */
export async function ocrImage(
  buffer: Buffer,
  lang: OcrLanguage = "eng",
): Promise<{
  text: string;
  confidence: number;
  words: OcrWord[];
  paragraphs: OcrParagraph[];
}> {
  const worker = await getWorker(lang);
  return runExclusive(async () => {
    const first = await recognizeWith(worker, buffer, PSM.AUTO);
    if (first.confidence >= 65) return first;
    try {
      const second = await recognizeWith(worker, buffer, PSM.SPARSE_TEXT);
      return second.confidence > first.confidence ? second : first;
    } catch {
      return first;
    } finally {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO }).catch(() => {});
    }
  });
}

type RawWord = {
  text?: string;
  confidence?: number;
  bbox?: OcrBbox;
};

type RawLine = {
  text?: string;
  confidence?: number;
  bbox?: OcrBbox;
  words?: RawWord[];
};

/** Flatten tesseract blocks → paragraphs/lines/words. */
function extractStructure(blocks: unknown): { words: OcrWord[]; paragraphs: OcrParagraph[] } {
  const words: OcrWord[] = [];
  const paragraphs: OcrParagraph[] = [];
  if (!Array.isArray(blocks)) return { words, paragraphs };

  for (const block of blocks) {
    const blockParagraphs = (block as { paragraphs?: unknown[] }).paragraphs ?? [];
    for (const paragraph of blockParagraphs) {
      const lines = (paragraph as { lines?: RawLine[] }).lines ?? [];
      const outLines: OcrLine[] = [];
      const paragraphWords: RawWord[] = [];

      for (const line of lines) {
        const lineWords = line.words ?? [];
        paragraphWords.push(...lineWords);
        const lineText = (
          line.text?.trim() ||
          lineWords
            .map((word) => word.text?.trim())
            .filter(Boolean)
            .join(" ")
        ).trim();
        if (!lineText) continue;

        const filledWords = lineWords.filter((word) => word.text?.trim() && word.bbox);
        const confidence =
          typeof line.confidence === "number" && line.confidence > 0
            ? line.confidence
            : averageConfidence(filledWords);
        const bbox = line.bbox ?? unionBbox(filledWords);

        for (const word of filledWords) {
          if (!word.bbox) continue;
          words.push({
            text: word.text ?? "",
            confidence: word.confidence ?? 0,
            bbox: {
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
            },
          });
        }

        outLines.push({
          text: lineText,
          confidence,
          bbox: bbox ?? { x0: 0, y0: 0, x1: 0, y1: 0 },
        });
      }

      if (outLines.length > 0) {
        const paragraphText = outLines.map((line) => line.text).join(" ");
        paragraphs.push({
          text: paragraphText,
          confidence: averageConfidence(paragraphWords),
          lines: outLines,
        });
      }
    }
  }

  return { words, paragraphs };
}

function averageConfidence(words: RawWord[]): number {
  const values = words
    .map((word) => word.confidence)
    .filter((value): value is number => typeof value === "number");
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function unionBbox(words: RawWord[]): OcrBbox | null {
  const boxes = words
    .map((word) => word.bbox)
    .filter((bbox): bbox is OcrBbox => Boolean(bbox));
  if (boxes.length === 0) return null;
  return {
    x0: Math.min(...boxes.map((bbox) => bbox.x0)),
    y0: Math.min(...boxes.map((bbox) => bbox.y0)),
    x1: Math.max(...boxes.map((bbox) => bbox.x1)),
    y1: Math.max(...boxes.map((bbox) => bbox.y1)),
  };
}

/** OCR a rendered page image and keep the word boxes for coordinate output. */
export async function ocrPage(
  buffer: Buffer,
  number: number,
  lang: OcrLanguage = "eng",
): Promise<OcrPageResult> {
  const result = await ocrImage(buffer, lang);
  return {
    number,
    text: result.text,
    confidence: result.confidence,
    words: result.words,
    paragraphs: result.paragraphs,
  };
}
