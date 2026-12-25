"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { UploadDropzone } from "@/components/upload-dropzone";
import { Button } from "@/components/ui/button";
import { useLibrary } from "@/lib/store";
import { MAX_UPLOAD_FILE_MB, SUPPORTED_UPLOAD_ACCEPT } from "@/lib/product-facts";

const PDF_TOOLS = ["pdf-to-word", "pdf-to-excel", "pdf-to-text", "pdf-to-images", "compress-pdf", "merge-pdf"];
const INTELLIGENCE_TOOLS = ["summarize", "extract-tables", "extract-fields", "ocr-pdf", "classify-document", "translate"];

export function HeroUpload() {
  const [file, setFile] = useState<File | null>(null);
  const setPendingFiles = useLibrary((state) => state.setPendingFiles);

  const suggestions = useMemo(() => {
    if (!file) return [];
    const name = file.name.toLowerCase();
    if (/\.(jpe?g|png)$/.test(name)) {
      return [
        { slug: "images-to-pdf", label: "Convert to PDF" },
        { slug: "ocr-image", label: "Read text with OCR" },
      ];
    }
    if (/\.docx$/.test(name)) {
      return [
        { slug: "word-to-pdf", label: "Convert to PDF" },
        { slug: "extract-entities", label: "Extract key data" },
      ];
    }
    return [
      { slug: "summarize", label: "Summarise" },
      { slug: "pdf-to-word", label: "Convert to Word" },
      { slug: "pdf-to-excel", label: "Extract tables" },
      { slug: "chat", label: "Ask questions" },
    ];
  }, [file]);

  function handleFiles(files: File[]) {
    const selected = files[0];
    setFile(selected);
    setPendingFiles([selected]);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <UploadDropzone
        accept={SUPPORTED_UPLOAD_ACCEPT}
        onFiles={handleFiles}
        label="Drop a document to see what DOCNYX can do with it"
        hint={`PDF, DOCX, images or text — up to ${MAX_UPLOAD_FILE_MB} MB. Nothing is uploaded until you run a tool.`}
      />

      {file ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm font-medium">Suggested next steps for {file.name}</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <Button key={suggestion.slug} asChild variant="outline" size="sm">
                <Link href={suggestion.slug === "chat" ? "/chat" : `/tools/${suggestion.slug}`}>
                  <Sparkles className="me-2 size-3.5" />
                  {suggestion.label}
                  <ArrowRight className="ms-2 size-3.5 rtl:rotate-180" />
                </Link>
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
