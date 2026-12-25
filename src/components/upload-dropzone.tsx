"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/text";
import { MAX_UPLOAD_FILE_MB } from "@/lib/product-facts";

export type DropzoneProps = {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  busy?: boolean;
  hint?: string;
  label?: string;
};

export function UploadDropzone({ accept, multiple = false, onFiles, busy, hint, label }: DropzoneProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    (list: FileList | null) => {
      if (!list || list.length === 0) return;
      const files = Array.from(list);
      const tooBig = files.find((file) => file.size > MAX_UPLOAD_FILE_MB * 1024 * 1024);
      if (tooBig) {
        setError(`${tooBig.name} is larger than the ${MAX_UPLOAD_FILE_MB} MB per-file limit.`);
        return;
      }
      setError(null);
      onFiles(multiple ? files : [files[0]]);
    },
    [multiple, onFiles],
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        role="region"
        aria-label={t("dragdrop.dragHint")}
        className={cn(
          "rounded-xl border-2 border-dashed p-8 text-center transition-[border-color,background-color] duration-150 ease-standard",
          dragging
            ? "border-primary bg-accent"
            : "border-border bg-card hover:border-ring/40",
        )}
      >
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-accent-foreground">
          {busy ? (
            <Loader2 className="size-6 animate-spin motion-reduce:animate-none" />
          ) : (
            <FileUp className="size-6" aria-hidden="true" />
          )}
        </div>
        <p className="mt-4 text-sm font-medium" aria-live="polite">
          {busy
            ? t("state.processing")
            : dragging
              ? t("dragdrop.dropToUpload")
              : (label ?? t("dragdrop.dropHere"))}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {hint ?? t("dragdrop.dragHint")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-5"
          loading={busy}
          onClick={() => inputRef.current?.click()}
        >
          {t("workspace.dropzoneChooseButton")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="flex items-center gap-2 text-xs text-destructive">
          <X className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
