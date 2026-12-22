import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  aiConfigured,
  resolveProvider,
  resolveVisionModel,
  visionCompletion,
} from "@/lib/ai/provider";

export type VisionOcrResult = {
  ok: boolean;
  text: string;
  tables: string[][][];
  model?: string;
  provider?: string;
  error?: string;
};

const MAX_DIMENSION = 2200;

const SYSTEM_PROMPT =
  "You are a precise OCR engine. Transcribe every visible character exactly as printed, " +
  "including Arabic, Urdu, Persian, Latin and mixed scripts. Preserve the document's reading " +
  "order and line breaks. Render tables as GitHub-flavoured Markdown tables. Never translate, " +
  "summarise, explain, correct spelling or invent content. Output only the transcription.";

async function toDataUrl(buffer: Buffer): Promise<string> {
  const image = await loadImage(buffer);
  const longest = Math.max(image.width, image.height);
  const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image as never, 0, 0, width, height);
  const encoded = await canvas.encode("jpeg", { quality: 0.9 });
  return `data:image/jpeg;base64,${Buffer.from(encoded).toString("base64")}`;
}

/** Parses GitHub-flavoured Markdown tables into matrices. */
export function parseMarkdownTables(text: string): string[][][] {
  const tables: string[][][] = [];
  const lines = text.split(/\r?\n/);
  let block: string[][] = [];

  const flush = () => {
    if (block.length >= 2) {
      const columns = Math.max(...block.map((row) => row.length));
      if (columns >= 2) {
        tables.push(block.map((row) => {
          const values = [...row];
          while (values.length < columns) values.push("");
          return values;
        }));
      }
    }
    block = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) {
      flush();
      continue;
    }
    const cells = trimmed
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.replace(/\s+/g, " ").trim());
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || cell === "")) continue;
    block.push(cells);
  }
  flush();
  return tables;
}

function stripFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:markdown|md|text)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
}

export function aiOcrConfigured(): boolean {
  return aiConfigured();
}

/**
 * Escalates one page to a vision-language model. This is the optional premium
 * tier: it runs only when the user opts in and an AI provider is configured,
 * and callers must treat failures as "keep the local result".
 */
export async function recognizeWithVision(
  buffer: Buffer,
  language: string,
): Promise<VisionOcrResult> {
  if (!aiConfigured()) {
    return {
      ok: false,
      text: "",
      tables: [],
      error:
        "AI vision OCR is not configured. Connect an AI provider (AI_PROVIDER and AI_API_KEY) to enable it.",
    };
  }

  const provider = resolveProvider();
  const model = resolveVisionModel(provider);

  try {
    const image = await toDataUrl(buffer);
    const prompt =
      `Transcribe this page. Language hint: ${language || "auto"}. ` +
      "Return only the transcription, with tables as Markdown tables.";
    const result = await visionCompletion(prompt, image, {
      system: SYSTEM_PROMPT,
      maxTokens: 4096,
    });
    if (!result.ok) {
      return { ok: false, text: "", tables: [], model, provider: provider.label, error: result.error };
    }
    const text = stripFence(result.text);
    if (text.replace(/\s+/g, "").length < 2) {
      return {
        ok: false,
        text: "",
        tables: [],
        model,
        provider: provider.label,
        error: "The vision model returned no text.",
      };
    }
    return {
      ok: true,
      text,
      tables: parseMarkdownTables(text),
      model,
      provider: provider.label,
    };
  } catch (error) {
    return {
      ok: false,
      text: "",
      tables: [],
      model,
      provider: provider.label,
      error: error instanceof Error ? error.message : "Vision OCR failed.",
    };
  }
}
