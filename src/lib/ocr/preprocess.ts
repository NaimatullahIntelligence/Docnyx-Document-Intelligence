import { createCanvas, loadImage } from "@napi-rs/canvas";

type PixelData = { data: Uint8ClampedArray; width: number; height: number };

export type PreprocessOptions = {
  grayscale?: boolean;
  contrast?: boolean;
  binarize?: boolean;
  deskew?: boolean;
  upscale?: boolean;
};

export type PreprocessResult = {
  buffer: Buffer;
  width: number;
  height: number;
  stats: {
    grayscale: boolean;
    binarized: boolean;
    deskewed: boolean;
    skewAngle: number;
    contrastGain: number;
  };
};

/**
 * Improve a scan before OCR: grayscale, contrast normalisation, optional
 * binarisation and deskew. Every step is measured so the report can state
 * what actually changed instead of claiming a generic "enhancement".
 */
export async function preprocessImage(
  input: Buffer,
  options: PreprocessOptions = {},
): Promise<PreprocessResult> {
  const { grayscale = true, contrast = true, binarize = false, deskew = true, upscale = false } = options;

  const image = await loadImage(input);
  let width = image.width;
  let height = image.height;
  if (upscale) {
    const longest = Math.max(width, height);
    if (longest > 0 && longest < 1600) {
      const factor = Math.min(3, 2000 / longest);
      width = Math.round(width * factor);
      height = Math.round(height * factor);
    }
  }
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (width !== image.width || height !== image.height) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }
  ctx.drawImage(image as never, 0, 0, width, height);
  const source = ctx.getImageData(0, 0, width, height) as unknown as PixelData;

  const pixels = source.data;
  const histogram = new Array(256).fill(0);

  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i];
    let g = pixels[i + 1];
    let b = pixels[i + 2];
    if (grayscale) {
      const value = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      r = value;
      g = value;
      b = value;
    }
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    histogram[valueOf(r)]++;
  }

  const percentile = (fraction: number): number => {
    const target = pixels.length / 4 * fraction;
    let seen = 0;
    for (let i = 0; i < 256; i++) {
      seen += histogram[i];
      if (seen >= target) return i;
    }
    return 255;
  };

  // Use tail percentiles rather than 2%/98%: a sparse page can have less than
  // 2% ink, which would put both bounds inside the paper and blow the whole
  // background out. The minimum spread and gain cap stop noise being amplified.
  const low = percentile(0.005);
  const high = percentile(0.995);
  const spread = high - low;
  const contrastGain = contrast && spread >= 16 ? Math.min(255 / spread, 4) : 1;

  if (contrastGain > 1.01) {
    for (let i = 0; i < pixels.length; i += 4) {
      const value = Math.max(0, Math.min(255, (pixels[i] - low) * contrastGain));
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
    }
  }

  ctx.putImageData(source as never, 0, 0);

  let skewAngle = 0;
  let deskewed = false;
  if (deskew) {
    skewAngle = estimateSkew(ctx, width, height);
    if (Math.abs(skewAngle) >= 0.4) {
      const current = ctx.getImageData(0, 0, width, height) as unknown as PixelData;
      const rotated = ctx.createImageData(width, height) as unknown as PixelData;
      rotateCanvas(current, skewAngle, rotated);
      ctx.putImageData(rotated as never, 0, 0);
      deskewed = true;
    }
  }

  let binarized = false;
  if (binarize) {
    const threshold = otsuThreshold(ctx.getImageData(0, 0, width, height));
    const data = ctx.getImageData(0, 0, width, height) as unknown as PixelData;
    for (let i = 0; i < data.data.length; i += 4) {
      const value = data.data[i] < threshold ? 0 : 255;
      data.data[i] = value;
      data.data[i + 1] = value;
      data.data[i + 2] = value;
    }
    ctx.putImageData(data as never, 0, 0);
    binarized = true;
  }

  const buffer = await canvas.encode("png");

  return {
    buffer: Buffer.from(buffer),
    width,
    height,
    stats: {
      grayscale,
      binarized,
      deskewed,
      skewAngle: Number(skewAngle.toFixed(2)),
      contrastGain: Number(contrastGain.toFixed(2)),
    },
  };
}

function valueOf(channel: number): number {
  return Math.max(0, Math.min(255, channel));
}

/** Otsu's method for automatic threshold selection. */
function otsuThreshold(image: PixelData): number {
  const histogram = new Array(256).fill(0);
  for (let i = 0; i < image.data.length; i += 4) histogram[image.data[i]]++;

  const total = image.data.length / 4;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];

  let sumBackground = 0;
  let weightBackground = 0;
  let best = 0;
  let threshold = 128;

  for (let i = 0; i < 256; i++) {
    weightBackground += histogram[i];
    if (weightBackground === 0) continue;
    const weightForeground = total - weightBackground;
    if (weightForeground === 0) break;
    sumBackground += i * histogram[i];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sum - sumBackground) / weightForeground;
    const variance = weightBackground * weightForeground * (meanBackground - meanForeground) ** 2;
    if (variance > best) {
      best = variance;
      threshold = i;
    }
  }

  return threshold;
}

/**
 * Estimate page skew with a projection-profile variance search.
 * Works on a downscaled copy, which keeps it fast for full page scans.
 */
function estimateSkew(ctx: { canvas: unknown }, width: number, height: number): number {
  const scale = Math.min(1, 400 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const small = createCanvas(w, h);
  const smallCtx = small.getContext("2d");
  smallCtx.drawImage(ctx.canvas as never, 0, 0, w, h);
  const data = smallCtx.getImageData(0, 0, w, h) as unknown as PixelData;

  const binary = new Uint8Array(w * h);
  for (let i = 0; i < data.data.length; i += 4) {
    binary[Math.floor(i / 4)] = data.data[i] < 160 ? 1 : 0;
  }

  let bestAngle = 0;
  let bestScore = -1;

  for (let angle = -8; angle <= 8; angle += 0.5) {
    const score = projectionVariance(binary, w, h, angle);
    if (score > bestScore) {
      bestScore = score;
      bestAngle = angle;
    }
  }

  return bestScore > 0 ? bestAngle : 0;
}

function projectionVariance(binary: Uint8Array, width: number, height: number, angle: number): number {
  const radians = (angle * Math.PI) / 180;
  const rows = new Float64Array(Math.ceil(height * 1.5) + 1);
  const offset = Math.floor(height * 0.25);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!binary[y * width + x]) continue;
      const rotatedY = Math.round(x * sin + y * cos) + offset;
      if (rotatedY >= 0 && rotatedY < rows.length) rows[rotatedY]++;
    }
  }

  let mean = 0;
  for (const value of rows) mean += value;
  mean /= rows.length;

  let variance = 0;
  for (const value of rows) variance += (value - mean) ** 2;
  return variance / rows.length;
}

function rotateCanvas(image: PixelData, angle: number, output: PixelData): void {
  const radians = (-angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const { width, height } = image;
  output.data.fill(0);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sourceX = Math.round(x * cos - y * sin + (width / 2) * (1 - cos) + (height / 2) * sin);
      const sourceY = Math.round(x * sin + y * cos - (width / 2) * sin + (height / 2) * (1 - cos));
      if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) continue;
      const from = (sourceY * width + sourceX) * 4;
      const to = (y * width + x) * 4;
      output.data[to] = image.data[from];
      output.data[to + 1] = image.data[from + 1];
      output.data[to + 2] = image.data[from + 2];
      output.data[to + 3] = image.data[from + 3];
    }
  }
}
