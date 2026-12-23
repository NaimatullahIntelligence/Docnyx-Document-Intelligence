"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { usePersonalization } from "@/lib/personalization";

export function FavoriteToggle({ slug, name }: { slug: string; name: string }) {
  const [mounted, setMounted] = useState(false);
  const favorites = usePersonalization((state) => state.favorites);
  const toggleFavorite = usePersonalization((state) => state.toggleFavorite);

  useEffect(() => setMounted(true), []);

  const active = mounted && favorites.includes(slug);

  return (
    <button
      type="button"
      aria-label={active ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
      aria-pressed={active}
      onClick={() => {
        toggleFavorite(slug);
        toast.success(active ? `${name} removed from favourites` : `${name} added to favourites`);
      }}
      className={cn(
        "grid size-8 place-items-center rounded-md border border-transparent text-muted-foreground transition-[color,background-color,border-color] duration-150 hover:border-border hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        active && "text-warning",
      )}
    >
      <Star className={cn("size-4", active && "fill-current")} aria-hidden="true" />
    </button>
  );
}
