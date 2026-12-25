"use client";

import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/i18n/format";

export type UploadQueueState = "waiting" | "uploading" | "converting" | "done" | "failed" | "cancelled";

export type UploadQueueItem = {
  key: string;
  name: string;
  size: number;
  state: UploadQueueState;
};

/**
 * Upload queue surface (Stage 6A). Presentational queue over existing
 * upload flows: callers map their file state onto queue states. All copy
 * comes from the bilingual dictionary; no backend or schema change.
 */
export function UploadQueue({
  items,
  onRetry,
  onClearCompleted,
}: {
  items: UploadQueueItem[];
  onRetry?: (key: string) => void;
  onClearCompleted?: () => void;
}) {
  const t = useT();
  if (items.length === 0) return null;

  const done = items.filter((item) => item.state === "done").length;
  const failed = items.filter((item) => item.state === "failed").length;
  const stateLabel = (state: UploadQueueState) =>
    state === "waiting"
      ? t("uploadQueue.stateWaiting")
      : state === "uploading"
        ? t("uploadQueue.stateUploading")
        : state === "converting"
          ? t("uploadQueue.stateConverting")
          : state === "failed"
            ? t("uploadQueue.stateFailed")
            : state === "cancelled"
              ? t("uploadQueue.stateCancelled")
              : t("uploadQueue.allDone");

  return (
    <section
      aria-label={t("uploadQueue.ariaSummary")
        .replace("{done}", String(done))
        .replace("{total}", String(items.length))}
      className="mt-4 rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {t("uploadQueue.headingCount").replace("{count}", String(items.length))}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t("uploadQueue.summary")
            .replace("{done}", String(done))
            .replace("{total}", String(items.length))}
          {failed > 0
            ? ` · ${t("uploadQueue.summaryFailed").replace("{failed}", String(failed))}`
            : ""}
        </p>
      </div>

      <ul className="mt-3 space-y-2 text-sm">
        {items.map((item) => (
          <li
            key={item.key}
            aria-label={t("uploadQueue.ariaFileState")
              .replace("{filename}", item.name)
              .replace("{state}", stateLabel(item.state))}
            className="flex items-center gap-2"
          >
            {item.state === "done" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            ) : item.state === "failed" || item.state === "cancelled" ? (
              <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
            ) : (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
            <span className="text-xs text-muted-foreground">{formatFileSize(item.size)}</span>
            <span className="text-xs text-muted-foreground">{stateLabel(item.state)}</span>
            {item.state === "failed" && onRetry ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("uploadQueue.ariaRetryFile").replace("{filename}", item.name)}
                onClick={() => onRetry(item.key)}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            ) : null}
          </li>
        ))}
      </ul>

      {failed > 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">{t("uploadQueue.someFailed")}</p>
      ) : done === items.length ? (
        <p className="mt-3 text-xs text-muted-foreground">{t("uploadQueue.allDone")}</p>
      ) : null}

      {done > 0 && onClearCompleted ? (
        <div className="mt-3">
          <Button variant="outline" size="sm" onClick={onClearCompleted}>
            {t("uploadQueue.clearCompletedButton")}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
