"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TOOLS_BY_SLUG } from "@/lib/tools/catalog";
import { usePersonalization } from "@/lib/personalization";
import { cn } from "@/lib/utils";

function ToolChip({ slug, icon }: { slug: string; icon: "star" | "clock" }) {
  const tool = TOOLS_BY_SLUG.get(slug);
  if (!tool) return null;
  const Icon = icon === "star" ? Star : Clock;
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm transition-[border-color,background-color] duration-150 hover:border-primary/30 hover:bg-accent"
    >
      <Icon
        className={cn("size-3.5 shrink-0", icon === "star" ? "fill-current text-warning" : "text-muted-foreground")}
        aria-hidden="true"
      />
      {tool.name}
      <ArrowRight className="size-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
    </Link>
  );
}

export function RecentTools({ className }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  const recents = usePersonalization((state) => state.recents);
  const favorites = usePersonalization((state) => state.favorites);
  const reset = usePersonalization((state) => state.reset);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;
  const favoriteSlugs = favorites.filter((slug) => TOOLS_BY_SLUG.has(slug));
  const recentSlugs = recents.map((item) => item.slug).filter((slug) => TOOLS_BY_SLUG.has(slug));
  if (favoriteSlugs.length === 0 && recentSlugs.length === 0) return null;

  return (
    <section
      aria-label="Recent and favourite tools"
      className={cn("rounded-xl border border-border bg-card p-4 shadow-xs", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight">Your tools</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            reset();
            toast.success("Recent tools and favourites cleared");
          }}
        >
          <Trash2 className="me-1.5 size-3.5" aria-hidden="true" />
          Clear
        </Button>
      </div>

      {favoriteSlugs.length > 0 ? (
        <div className="mt-3">
          <p className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">Favourites</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {favoriteSlugs.map((slug) => (
              <ToolChip key={slug} slug={slug} icon="star" />
            ))}
          </div>
        </div>
      ) : null}

      {recentSlugs.length > 0 ? (
        <div className="mt-3">
          <p className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">Recently used</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recentSlugs.map((slug) => (
              <ToolChip key={slug} slug={slug} icon="clock" />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
