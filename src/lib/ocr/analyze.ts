import { createCanvas, loadImage } from "@napi-rs/canvas";

export type ImageQuality = {
  width: number;
  height: number;
  brightness: number;
  contrast: number;
  sharpness: number;
  noise: number;
  noisy: boolean;
  lowContrast: boolean;
  blurred: boolean;
};

/** Downscales an image so OSD/quality analysis stays fast on large scans. */
export async function prepareDetectionImage(
  buffer: Buffer,
  maxDimension = 1600,
): Promise<{ buffer: Buffer; scale: number }> {
  const image = await loadImage(buffer);
  const longest = Math.max(image.width, image.height);
  if (longest <= maxDimension) return { buffer, scale: 1 };
  const scale = maxDimension / longest;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image as never, 0, 0, width, height);
  const encoded = await canvas.encode("png");
  return { buffer: Buffer.from(encoded), scale };
}

/** Rotates an image clockwise by a multiple of 90 degrees. */
export async function rotateImageBuffer(buffer: Buffer, degrees: number): Promise<Buffer> {
  const normalized = ((Math.round(degrees / 90) * 90) % 360 + 360) % 360;
  if (normalized === 0) return buffer;

  const image = await loadImage(buffer);
  const swap = normalized === 90 || normalized === 270;
  const width = swap ? image.height : image.width;
  const height = swap ? image.width : image.height;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.rotate((normalized * Math.PI) / 180);
  ctx.drawImage(image as never, -image.width / 2, -image.height / 2);
  const encoded = await canvas.encode("png");
  return Buffer.from(encoded);
}

/**
 * Measures basic scan quality (resolution, brightness, contrast, sharpness).
 * Values are descriptive so callers can surface them to users and adapt
 * processing; they never mutate the image.
 */
export async function analyzeImageQuality(buffer: Buffer): Promise<ImageQuality> {
  const image = await loadImage(buffer);
  const longest = Math.max(image.width, image.height);
  const scale = longest > 1200 ? 1200 / longest : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image as never, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;

  const gray = new Uint8Array(width * height);
  const histogram = new Array(256).fill(0);
  let sum = 0;
  for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
    const value = Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]);
    gray[p] = value;
    histogram[value]++;
    sum += value;
  }
  const total = width * height;
  const percentile = (fraction: number): number => {
    const target = total * fraction;
    let seen = 0;
    for (let i = 0; i < 256; i++) {
      seen += histogram[i];
      if (seen >= target) return i;
    }
    return 255;
  };
  const contrast = percentile(0.995) - percentile(0.005);
  const brightness = sum / total;

  let laplacianSum = 0;
  let laplacianSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      const value =
        4 * gray[p] - gray[p - 1] - gray[p + 1] - gray[p - width] - gray[p + width];
      laplacianSum += value;
      laplacianSq += value * value;
      count++;
    }
  }
  const mean = count > 0 ? laplacianSum / count : 0;
  const sharpness = count > 0 ? Math.max(0, laplacianSq / count - mean * mean) / 100 : 0;

  let diffSum = 0;
  let diffCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (x > 0) {
        diffSum += Math.abs(gray[p] - gray[p - 1]);
        diffCount++;
      }
      if (y > 0) {
        diffSum += Math.abs(gray[p] - gray[p - width]);
        diffCount++;
      }
    }
  }
  const noise = diffCount > 0 ? diffSum / diffCount : 0;

  return {
    width: image.width,
    height: image.height,
    brightness: Number(brightness.toFixed(1)),
    contrast,
    sharpness: Number(sharpness.toFixed(1)),
    noise: Number(noise.toFixed(1)),
    noisy: noise > 28,
    lowContrast: contrast < 60,
    blurred: sharpness < 1.5,
  };
}
