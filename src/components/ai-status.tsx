"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Sparkles } from "lucide-react";

type Status = {
  ai: { configured: boolean; provider: string; model: string };
};

export function AiStatus({ required }: { required: boolean }) {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/status")
      .then((response) => response.json())
      .then((data: Status) => {
        if (active) setStatus(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (!status) return null;

  if (status.ai.configured) {
    return (
      <p className="mb-4 flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
        AI connected — {status.ai.provider} · {status.ai.model}
      </p>
    );
  }

  return (
    <p className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {required
        ? "No AI provider is connected, so this tool runs in deterministic mode: it extracts and quotes the document instead of generating an answer. Add AI_PROVIDER and AI_API_KEY in .env for full AI output."
        : "No AI provider is connected. This tool works fully without one."}
    </p>
  );
}
