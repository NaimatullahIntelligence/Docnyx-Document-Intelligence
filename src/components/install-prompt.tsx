"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "docnyx:install-dismissed";

export function InstallPrompt() {
  const [event, setEvent] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY) === "1") return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    const handler = (nativeEvent: Event) => {
      nativeEvent.preventDefault();
      setEvent(nativeEvent as InstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  }

  async function install() {
    if (!event) return;
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome !== "accepted") localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Install DOCNYX"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md animate-rise-in items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg motion-reduce:animate-none sm:inset-x-auto sm:end-4 sm:bottom-4"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground" aria-hidden="true">
        D
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Install DOCNYX</p>
        <p className="text-xs text-muted-foreground">Open your tools faster from the home screen.</p>
      </div>
      <Button size="sm" onClick={install}>
        <Download className="me-1.5 size-3.5" aria-hidden="true" />
        Install
      </Button>
      <Button size="icon" variant="ghost" onClick={dismiss} aria-label="Dismiss install prompt">
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
