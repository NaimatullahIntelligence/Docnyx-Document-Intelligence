"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, RotateCcw, RotateCw, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { CV_PHOTO_ASPECT, type CvPhoto } from "@/lib/cv/model";
import {
  clampOffset,
  DEFAULT_ADJUSTMENTS,
  drawPhoto,
  fileToDataUrl,
  loadImage,
  PHOTO_OUTPUT_WIDTH,
  renderCroppedPhoto,
  type PhotoAdjustments,
  type PhotoRotation,
} from "@/lib/cv/photo";

const DISPLAY_WIDTH = 220;
const DISPLAY_HEIGHT = Math.round(DISPLAY_WIDTH / CV_PHOTO_ASPECT);
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const ACCEPTED = "image/jpeg,image/png,image/webp";

export function PhotoEditor({
  photo,
  photoEnabled,
  widthMm,
  expectsPhoto,
  countryName,
  onChange,
  onEnable,
}: {
  photo?: CvPhoto;
  photoEnabled?: boolean;
  widthMm: number;
  expectsPhoto: boolean;
  countryName: string;
  onChange: (photo: CvPhoto | undefined) => void;
  onEnable: (enabled: boolean) => void;
}) {
  const [source, setSource] = useState<string | undefined>(undefined);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [adjustments, setAdjustments] = useState<PhotoAdjustments>(DEFAULT_ADJUSTMENTS);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const active = expectsPhoto || Boolean(photoEnabled);

  useEffect(() => {
    if (!source) {
      setImage(null);
      return;
    }
    let cancelled = false;
    loadImage(source)
      .then((loaded) => {
        if (!cancelled) {
          setImage(loaded);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError("That image could not be loaded. Try a JPG, PNG or WebP file.");
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const clamped = clampOffset(image, adjustments);
    if (clamped.offsetX !== adjustments.offsetX || clamped.offsetY !== adjustments.offsetY) {
      setAdjustments((current) => ({ ...current, ...clamped }));
      return;
    }
    drawPhoto(canvasRef.current, image, adjustments, DISPLAY_WIDTH, DISPLAY_HEIGHT, DISPLAY_WIDTH / PHOTO_OUTPUT_WIDTH);
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => {
      onChange(renderCroppedPhoto(image, adjustments));
    }, 200);
    return () => {
      if (commitTimer.current) clearTimeout(commitTimer.current);
    };
  }, [image, adjustments, onChange]);

  const pickFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.split(",").includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("That image is larger than 12 MB. Choose a smaller file.");
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setSource(dataUrl);
    } catch {
      setError("That file could not be read.");
    }
  }, []);

  const rotate = useCallback((dir: -1 | 1) => {
    setAdjustments((current) => ({
      ...current,
      rotation: ((current.rotation + 360 + dir * 90) % 360) as PhotoRotation,
      offsetX: 0,
      offsetY: 0,
    }));
  }, []);

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { active: true, x: event.clientX, y: event.clientY };
  }, []);

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current.active) return;
    const scale = DISPLAY_WIDTH / PHOTO_OUTPUT_WIDTH;
    const dx = (event.clientX - drag.current.x) / scale;
    const dy = (event.clientY - drag.current.y) / scale;
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
    setAdjustments((current) => ({ ...current, offsetX: current.offsetX + dx, offsetY: current.offsetY + dy }));
  }, []);

  const endDrag = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const done = useCallback(() => setSource(undefined), []);
  const remove = useCallback(() => {
    setSource(undefined);
    onChange(undefined);
  }, [onChange]);

  const heightMm = Math.round((widthMm / CV_PHOTO_ASPECT) * 10) / 10;

  return (
    <section className="rounded-xl border bg-muted/20 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Photo</h3>
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">
            {active
              ? `Cropped to ${widthMm}mm × ${heightMm}mm (3:4) and placed in this template's photo slot.`
              : "This market's CVs usually omit a photo."}
          </p>
        </div>
        {!expectsPhoto ? (
          <label className="flex items-center gap-2 text-xs font-medium">
            <Switch
              checked={Boolean(photoEnabled)}
              onCheckedChange={(checked) => onEnable(checked)}
              aria-label="Add a photo to this CV"
            />
            Add a photo anyway
          </label>
        ) : null}
      </div>

      {!expectsPhoto && !photoEnabled ? (
        <p className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          In {countryName}, a photo is usually left off: it can work against applicant-tracking systems and
          fair-hiring expectations. Add one only if a specific employer asks for it.
        </p>
      ) : (
        <div className="mt-3">
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED}
            className="sr-only"
            onChange={(event) => {
              void pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />

          {source ? (
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex flex-col items-center gap-1">
                <canvas
                  ref={canvasRef}
                  width={DISPLAY_WIDTH}
                  height={DISPLAY_HEIGHT}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  className="h-auto w-[220px] touch-none cursor-grab rounded-lg border bg-background active:cursor-grabbing"
                  aria-label="Drag to reposition the photo inside the crop"
                />
                <p className="text-2xs text-muted-foreground">Drag to position</p>
              </div>
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => rotate(-1)}>
                    <RotateCcw className="me-1 h-3.5 w-3.5" /> Rotate
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => rotate(1)}>
                    <RotateCw className="me-1 h-3.5 w-3.5" /> Rotate
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAdjustments(DEFAULT_ADJUSTMENTS)}
                  >
                    <RefreshCw className="me-1 h-3.5 w-3.5" /> Reset
                  </Button>
                </div>

                <div>
                  <Label className="text-xs">Zoom</Label>
                  <Slider
                    className="mt-2"
                    min={1}
                    max={3}
                    step={0.05}
                    value={[adjustments.zoom]}
                    onValueChange={([zoom]) => setAdjustments((current) => ({ ...current, zoom: zoom ?? 1 }))}
                    aria-label="Zoom"
                  />
                </div>
                <div>
                  <Label className="text-xs">Brightness</Label>
                  <Slider
                    className="mt-2"
                    min={-50}
                    max={50}
                    step={1}
                    value={[adjustments.brightness]}
                    onValueChange={([brightness]) =>
                      setAdjustments((current) => ({ ...current, brightness: brightness ?? 0 }))
                    }
                    aria-label="Brightness"
                  />
                </div>
                <div>
                  <Label className="text-xs">Contrast</Label>
                  <Slider
                    className="mt-2"
                    min={-50}
                    max={50}
                    step={1}
                    value={[adjustments.contrast]}
                    onValueChange={([contrast]) => setAdjustments((current) => ({ ...current, contrast: contrast ?? 0 }))}
                    aria-label="Contrast"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={done}>
                    <ImagePlus className="me-1 h-3.5 w-3.5" /> Use this photo
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                    Replace
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={remove}>
                    <Trash2 className="me-1 h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              </div>
            </div>
          ) : photo ? (
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.dataUrl}
                alt="Current CV photo"
                className="h-auto w-[120px] rounded-lg border object-cover"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setSource(photo.dataUrl)}>
                  Edit crop
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload className="me-1 h-3.5 w-3.5" /> Replace
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={remove}>
                  <Trash2 className="me-1 h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="me-1 h-3.5 w-3.5" /> Upload photo
              </Button>
              <p className="text-xs text-muted-foreground">JPG, PNG or WebP. On mobile you can take a photo.</p>
            </div>
          )}

          {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        Photo editing happens in your browser. The cropped image is stored only with this CV, and is included only
        when you save it or export a file.
      </p>
    </section>
  );
}
