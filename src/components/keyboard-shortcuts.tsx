"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Keyboard } from "lucide-react";
import { T, useT } from "@/components/i18n/text";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ROUTES: Record<string, string> = {
  h: "/",
  t: "/tools",
  c: "/cv",
};

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ["Ctrl", "K"], action: "Open the command palette (⌘K on Mac)" },
  { keys: ["?"], action: "Show this shortcut list" },
  { keys: ["g", "h"], action: "Go to the home page" },
  { keys: ["g", "t"], action: "Go to all tools" },
  { keys: ["g", "c"], action: "Go to CV & career" },
  { keys: ["Esc"], action: "Close a dialog" },
];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
      {children}
    </kbd>
  );
}

export function KeyboardShortcuts() {
  const translate = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let gPending = false;
    let gTimer: number | undefined;

    const resetPending = () => {
      gPending = false;
      if (gTimer) window.clearTimeout(gTimer);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (event.key === "?") {
        event.preventDefault();
        resetPending();
        setOpen(true);
        return;
      }

      const key = event.key.toLowerCase();

      if (gPending) {
        resetPending();
        const destination = ROUTES[key];
        if (destination) {
          event.preventDefault();
          router.push(destination);
        }
        return;
      }

      if (key === "g") {
        gPending = true;
        gTimer = window.setTimeout(resetPending, 1500);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (gTimer) window.clearTimeout(gTimer);
    };
  }, [router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md" aria-label={translate("shortcuts.ariaDialog")}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-5 text-primary" aria-hidden="true" />
            <T k="shortcuts.heading" />
          </DialogTitle>
          <DialogDescription>
            Navigation works anywhere except while you are typing in a field.
          </DialogDescription>
        </DialogHeader>

        <dl className="divide-y divide-border">
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.action} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-sm text-foreground">{shortcut.action}</dt>
              <dd className="flex shrink-0 items-center gap-1">
                {shortcut.keys.map((key) => (
                  <Key key={key}>{key}</Key>
                ))}
              </dd>
            </div>
          ))}
        </dl>

        <p className="text-xs text-muted-foreground">
          Press <Key>g</Key> then a destination key within a moment to navigate.
        </p>
      </DialogContent>
    </Dialog>
  );
}
