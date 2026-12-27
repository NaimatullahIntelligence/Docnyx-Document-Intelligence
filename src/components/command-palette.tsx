"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { BookOpen, Clock3, FileText, Search, Sparkles, Wrench } from "lucide-react";
import { useSession } from "@better-auth-ui/react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useDirection } from "@/components/direction";
import { useT } from "@/components/i18n/text";
import { useCommandPalette } from "@/lib/command-palette-store";
import { usePersonalization } from "@/lib/personalization";
import { CATEGORY_LABELS, TOOLS, TOOLS_BY_SLUG } from "@/lib/tools/catalog";
import { GUIDE_INDEX } from "@/lib/guides/guide-index";
import { authClient } from "@/lib/auth-client";
import { useLibrary } from "@/lib/store";

const CV_LINKS: { href: string; label: string; labelKey?: "cv.builder" | "cv.import"; keywords: string }[] = [
  { href: "/cv", label: "CV & career overview", keywords: "resume career" },
  { href: "/cv/builder", label: "CV builder", labelKey: "cv.builder", keywords: "resume create build" },
  { href: "/cv/templates", label: "CV templates", keywords: "resume template ats layout" },
  { href: "/cv/import", label: "Import a CV", labelKey: "cv.import", keywords: "upload parse pdf word resume" },
  { href: "/cv/intelligence", label: "CV review", keywords: "resume checker feedback clarity evidence" },
  { href: "/cv/job-match", label: "Match a job description", keywords: "ats job description resume match" },
  { href: "/cv/cover-letter", label: "Cover letter", keywords: "letter application" },
  { href: "/cv/outreach", label: "Application email", keywords: "email follow up outreach interview" },
  { href: "/cv/versions", label: "CV versions", keywords: "saved resume drafts" },
];

export function CommandPalette() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { toggleDirection } = useDirection();
  const t = useT();
  const { open, setOpen } = useCommandPalette();
  const recents = usePersonalization((state) => state.recents);
  const localDocuments = useLibrary((state) => state.entries);
  const { data: session } = useSession(authClient);
  const [remoteDocuments, setRemoteDocuments] = useState<
    { id: string; name: string; toolLabel: string }[]
  >([]);

  // Saved documents source (Stage 8I): remote documents load
  // when the palette opens for a signed-in user; local library
  // entries are always available. Failures stay silent here —
  // the library page owns error reporting.
  useEffect(() => {
    if (!open || !session?.user) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/documents");
        const data = (await res.json()) as {
          ok: boolean;
          documents?: { id: string; name: string; toolLabel: string }[];
        };
        if (!cancelled && data.ok) setRemoteDocuments(data.documents ?? []);
      } catch {
        // palette stays usable with local entries only
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, session?.user]);

  const savedDocuments = useMemo(() => {
    const seen = new Set<string>();
    const merged: { id: string; name: string; toolLabel: string }[] = [];
    for (const doc of [...remoteDocuments, ...localDocuments]) {
      if (seen.has(doc.id)) continue;
      seen.add(doc.id);
      merged.push({ id: doc.id, name: doc.name, toolLabel: doc.toolLabel });
    }
    return merged.slice(0, 30);
  }, [remoteDocuments, localDocuments]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!useCommandPalette.getState().open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);

  const recentTools = useMemo(
    () =>
      recents
        .map((entry) => TOOLS_BY_SLUG.get(entry.slug))
        .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool)),
    [recents],
  );

  const recentSlugs = useMemo(() => new Set(recentTools.map((tool) => tool.slug)), [recentTools]);

  const tools = useMemo(
    () => TOOLS.filter((tool) => !recentSlugs.has(tool.slug)),
    [recentSlugs],
  );

  const actions = useMemo(
    () => [
      {
        id: "action-theme",
        label: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        keywords: "appearance dark light theme mode",
        run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
      {
        id: "action-direction",
        label: "Toggle right-to-left layout",
        keywords: "rtl ltr arabic language direction",
        run: toggleDirection,
      },
      { id: "action-tools", label: "Browse all tools", keywords: "catalog tools all", href: "/tools" },
      { id: "action-library", label: "Open my library", keywords: "saved documents files", href: "/library" },
      { id: "action-pricing", label: "View pricing", keywords: "plans cost", href: "/pricing" },
    ],
    [resolvedTheme, setTheme, toggleDirection],
  );

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Search DOCNYX"
      description="Search tools, CV pages and actions."
      className="sm:max-w-xl"
    >
      <CommandInput placeholder={t("search.placeholder")} aria-label={t("search.placeholder")} />
      <CommandList className="max-h-[min(60vh,26rem)]">
        <CommandEmpty>{t("search.noResultsBody")}</CommandEmpty>

        {recentTools.length > 0 && (
          <>
            <CommandGroup heading={t("recent.heading")}>
              {recentTools.map((tool) => (
                <CommandItem
                  key={`recent-${tool.slug}`}
                  value={`${tool.name} ${tool.tagline} ${tool.slug}`}
                  onSelect={() => go(`/tools/${tool.slug}`)}
                >
                  <Clock3 />
                  <span className="truncate">{tool.name}</span>
                  <CommandShortcut className="text-2xs">{CATEGORY_LABELS[tool.category]}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Tools">
          {tools.map((tool) => (
            <CommandItem
              key={tool.slug}
              value={`${tool.name} ${tool.tagline} ${tool.slug}`}
              onSelect={() => go(`/tools/${tool.slug}`)}
            >
              <Wrench />
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{tool.name}</span>
                <span className="truncate text-2xs text-muted-foreground">{tool.tagline}</span>
              </span>
              <CommandShortcut className="text-2xs">{CATEGORY_LABELS[tool.category]}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading={t("nav.cv")}>
          {CV_LINKS.map((link) => (
            <CommandItem
              key={link.href}
              value={`${link.label} ${link.keywords} ${link.href}`}
              onSelect={() => go(link.href)}
            >
              <FileText />
              <span className="truncate">{link.labelKey ? t(link.labelKey) : link.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading={t("nav.guides")}>
          {GUIDE_INDEX.map((guide) => (
            <CommandItem
              key={`guide-${guide.slug}`}
              value={`${guide.title} ${guide.arabicTitle} ${guide.slug}`}
              onSelect={() => go(`/guides/cv/${guide.slug}`)}
            >
              <BookOpen />
              <span className="truncate">{guide.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {savedDocuments.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading={t("nav.library")}>
              {savedDocuments.map((doc) => (
                <CommandItem
                  key={`doc-${doc.id}`}
                  value={`${doc.name} ${doc.toolLabel}`}
                  onSelect={() => go(`/library/${doc.id}`)}
                >
                  <FileText />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{doc.name}</span>
                    <span className="truncate text-2xs text-muted-foreground">{doc.toolLabel}</span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />

        <CommandGroup heading="Actions">
          {actions.map((action) => (
            <CommandItem
              key={action.id}
              value={`${action.label} ${action.keywords}`}
              onSelect={() => {
                setOpen(false);
                if (action.href) {
                  router.push(action.href);
                } else {
                  action.run?.();
                }
              }}
            >
              <Sparkles />
              <span className="truncate">{action.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export function CommandPaletteTrigger() {
  const setOpen = useCommandPalette((state) => state.setOpen);
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /mac|iphone|ipad|ipod/i.test(navigator.userAgent),
    () => true,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="hidden items-center gap-2 rounded-md border border-input bg-background/60 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:inline-flex"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden 2xl:inline">Search…</span>
        <kbd className="ms-2 whitespace-nowrap rounded border border-border bg-muted px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
      >
        <Search className="size-[18px]" aria-hidden="true" />
      </button>
    </>
  );
}
