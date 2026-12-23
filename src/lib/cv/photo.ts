/**
 * Client-side photo cropping for CV templates.
 *
 * Everything here runs in the browser on a canvas: the uploaded photo is never
 * sent to a server until the user saves or exports the CV. The output is a
 * portrait image pre-cropped to the template's 3:4 ratio so exports can place
 * it with object-fit: cover without ever stretching it.
 */

import { CV_PHOTO_ASPECT, type CvPhoto } from "./model";

export type PhotoRotation = 0 | 90 | 180 | 270;

export type PhotoAdjustments = {
  /** 1 = cover the frame, up to 3 = zoomed in. */
  zoom: number;
  /** Pan in output pixels, measured from the centred cover position. */
  offsetX: number;
  offsetY: number;
  rotation: PhotoRotation;
  /** Percentage deltas, each in the range -50..50. */
  brightness: number;
  contrast: number;
};

export const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  brightness: 0,
  contrast: 0,
};

export const PHOTO_OUTPUT_WIDTH = 600;
export const PHOTO_OUTPUT_HEIGHT = Math.round(PHOTO_OUTPUT_WIDTH / CV_PHOTO_ASPECT);

/** Natural dimensions after rotation (width/height swap at 90° and 270°). */
export function rotatedSize(image: HTMLImageElement, rotation: PhotoRotation): { width: number; height: number } {
  return rotation === 90 || rotation === 270
    ? { width: image.naturalHeight, height: image.naturalWidth }
    : { width: image.naturalWidth, height: image.naturalHeight };
}

function rotatedCanvas(image: HTMLImageElement, rotation: PhotoRotation): HTMLCanvasElement {
  const { width, height } = rotatedSize(image, rotation);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.save();
  switch (rotation) {
    case 90:
      ctx.translate(width, 0);
      ctx.rotate(Math.PI / 2);
      break;
    case 180:
      ctx.translate(width, height);
      ctx.rotate(Math.PI);
      break;
    case 270:
      ctx.translate(0, height);
      ctx.rotate((3 * Math.PI) / 2);
      break;
    default:
      break;
  }
  ctx.drawImage(image, 0, 0);
  ctx.restore();
  return canvas;
}

/**
 * Draws the cropped frame into a canvas of exactly `width` x `height`.
 * `offsetScale` lets the interactive preview reuse output-space pan values.
 */
export function drawPhoto(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  adjustments: PhotoAdjustments,
  width: number,
  height: number,
  offsetScale = 1,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";

  const source = rotatedCanvas(image, adjustments.rotation);
  const scale = Math.max(width / source.width, height / source.height) * adjustments.zoom;
  const drawWidth = source.width * scale;
  const drawHeight = source.height * scale;
  const dx = (width - drawWidth) / 2 + adjustments.offsetX * offsetScale;
  const dy = (height - drawHeight) / 2 + adjustments.offsetY * offsetScale;

  ctx.save();
  ctx.filter = `brightness(${100 + adjustments.brightness}%) contrast(${100 + adjustments.contrast}%)`;
  ctx.drawImage(source, dx, dy, drawWidth, drawHeight);
  ctx.restore();
}

/** Clamps pan offsets so the image always covers the frame (no blank edges). */
export function clampOffset(
  image: HTMLImageElement,
  adjustments: PhotoAdjustments,
  outWidth = PHOTO_OUTPUT_WIDTH,
  outHeight = PHOTO_OUTPUT_HEIGHT,
): { offsetX: number; offsetY: number } {
  const { width, height } = rotatedSize(image, adjustments.rotation);
  const scale = Math.max(outWidth / width, outHeight / height) * adjustments.zoom;
  const maxX = Math.max(0, (width * scale - outWidth) / 2);
  const maxY = Math.max(0, (height * scale - outHeight) / 2);
  return {
    offsetX: Math.min(maxX, Math.max(-maxX, adjustments.offsetX)),
    offsetY: Math.min(maxY, Math.max(-maxY, adjustments.offsetY)),
  };
}

/** Renders the print-quality cropped photo as a JPEG data URL. */
export function renderCroppedPhoto(image: HTMLImageElement, adjustments: PhotoAdjustments): CvPhoto {
  const canvas = document.createElement("canvas");
  drawPhoto(canvas, image, adjustments, PHOTO_OUTPUT_WIDTH, PHOTO_OUTPUT_HEIGHT);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    width: PHOTO_OUTPUT_WIDTH,
    height: PHOTO_OUTPUT_HEIGHT,
  };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That image could not be loaded."));
    image.src = src;
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}
