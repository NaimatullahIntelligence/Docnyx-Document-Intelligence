import { ocrImage, type OcrParagraph, type OcrWord } from "@/lib/ocr";
import { preprocessImage, type PreprocessOptions, type PreprocessResult } from "./preprocess";
import { alphanumericCount } from "./text";

export type AdaptiveRecognition = {
  text: string;
  confidence: number;
  words: OcrWord[];
  paragraphs: OcrParagraph[];
  /** Dimensions of the image that produced the winning result. */
  width: number;
  height: number;
  /** Whether preprocessing improved the result and was kept. */
  enhanced: boolean;
  preprocessing: PreprocessResult["stats"] | null;
  notes: string[];
};

/** Below this confidence the unprocessed image is tried as a second opinion. */
const RAW_RETRY_CONFIDENCE = 75;

function scoreOf(result: { confidence: number; text: string }): number {
  // Confidence is the primary signal; a little weight on real content avoids
  // keeping a confident but near-empty result over a slightly lower one.
  return result.confidence + Math.min(6, alphanumericCount(result.text) / 80);
}

/**
 * Recognises one page, adapting to the scan instead of assuming one pipeline
 * fits every page. Preprocessing (contrast stretch/deskew/upscale) helps many
 * scans but can hurt coloured or already-clean pages, so when the enhanced
 * pass is weak the raw image is tried too and the better result is kept.
 */
export async function recognizeAdaptive(
  buffer: Buffer,
  lang: string,
  options: {
    preprocess?: PreprocessOptions | null;
    width?: number;
    height?: number;
  } = {},
): Promise<AdaptiveRecognition> {
  const notes: string[] = [];
  const prepared = options.preprocess
    ? await preprocessImage(buffer, options.preprocess)
    : null;

  if (!prepared) {
    const result = await ocrImage(buffer, lang);
    notes.push("recognised the original image");
    return {
      ...result,
      width: options.width ?? 0,
      height: options.height ?? 0,
      enhanced: false,
      preprocessing: null,
      notes,
    };
  }

  const enhanced = await ocrImage(prepared.buffer, lang);
  if (enhanced.confidence >= RAW_RETRY_CONFIDENCE) {
    notes.push("preprocessing improved the scan");
    return {
      ...enhanced,
      width: prepared.width,
      height: prepared.height,
      enhanced: true,
      preprocessing: prepared.stats,
      notes,
    };
  }

  const raw = await ocrImage(buffer, lang);
  if (scoreOf(raw) > scoreOf(enhanced)) {
    notes.push(
      `kept the original image (${raw.confidence.toFixed(0)}% vs ${enhanced.confidence.toFixed(0)}% after preprocessing)`,
    );
    return {
      ...raw,
      width: options.width ?? prepared.width,
      height: options.height ?? prepared.height,
      enhanced: false,
      preprocessing: prepared.stats,
      notes,
    };
  }

  notes.push("preprocessing improved the scan");
  return {
    ...enhanced,
    width: prepared.width,
    height: prepared.height,
    enhanced: true,
    preprocessing: prepared.stats,
    notes,
  };
}
