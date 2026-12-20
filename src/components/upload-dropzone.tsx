"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DropzoneProps = {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  busy?: boolean;
  hint?: string;
  label?: string;
};

export function UploadDropzone({ accept, multiple = false, onFiles, busy, hint, label }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    (list: FileList | null) => {
      if (!list || list.length === 0) return;
      const files = Array.from(list);
      const tooBig = files.find((file) => file.size > 25 * 1024 * 1024);
      if (tooBig) {
        setError(`${tooBig.name} is larger than the 25 MB per-file limit.`);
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
        className={cn(
          "rounded-xl border-2 border-dashed p-8 text-center transition-colors",
          dragging ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30" : "border-border bg-card",
        )}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-blue-600" /> : <FileUp className="h-6 w-6 text-blue-600" />}
        </div>
        <p className="mt-4 text-sm font-medium">
          {busy ? "Processing…" : (label ?? "Drop your document here")}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {hint ?? "PDF, DOCX, XLSX, PPTX, TXT, PNG or JPG — up to 25 MB"}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          Choose file{multiple ? "s" : ""}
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
        <p className="flex items-center gap-2 text-xs text-destructive">
          <X className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
