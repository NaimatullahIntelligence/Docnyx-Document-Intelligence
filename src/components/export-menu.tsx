"use client";

import { Download } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/i18n/format";

export type ExportFile = {
  name: string;
  mime: string;
  /** Base64 payload, used only to estimate the download size. */
  data: string;
};

function formatOf(file: ExportFile): string {
  const extension = file.name.split(".").pop()?.toUpperCase();
  return extension && extension !== file.name.toUpperCase() ? extension : file.mime;
}

function sizeOf(file: ExportFile): number {
  const padding = file.data.endsWith("==") ? 2 : file.data.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((file.data.length * 3) / 4) - padding);
}

/**
 * Export menu surface (Stage 6D). Lists ready output files with format and
 * size from the bilingual dictionary; downloading stays with the caller.
 * No backend or schema change.
 */
export function ExportMenu({
  files,
  onDownload,
}: {
  files: ExportFile[];
  onDownload: (file: ExportFile) => void;
}) {
  const t = useT();
  if (files.length === 0) return null;

  return (
    <section aria-label={t("export.ariaChooseFormat")} className="space-y-2">
      <p className="text-sm font-medium">{t("export.readyLine")}</p>
      <p className="text-xs text-muted-foreground">{t("export.chooseFormatHeading")}</p>
      <div className="flex flex-wrap gap-2">
        {files.map((file) => {
          const format = formatOf(file);
          const size = formatFileSize(sizeOf(file));
          return (
            <Button
              key={file.name}
              type="button"
              variant="outline"
              size="sm"
              aria-label={t("export.ariaDownloadAs")
                .replace("{name}", file.name)
                .replace("{format}", format)}
              onClick={() => onDownload(file)}
            >
              <Download className="size-4" aria-hidden="true" />
              {t("export.downloadAsButton").replace("{format}", format)}
              <span className="text-xs text-muted-foreground">
                {t("export.formatWithSize").replace("{format}", file.name).replace("{size}", size)}
              </span>
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t("export.checkLine")}</p>
    </section>
  );
}
