"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type RecentTool = { slug: string; at: number };

type PersonalizationState = {
  recents: RecentTool[];
  favorites: string[];
  recordVisit: (slug: string) => void;
  toggleFavorite: (slug: string) => void;
  clearRecents: () => void;
  clearFavorites: () => void;
  reset: () => void;
};

const MAX_RECENTS = 8;

export const usePersonalization = create<PersonalizationState>()(
  persist(
    (set) => ({
      recents: [],
      favorites: [],
      recordVisit: (slug) =>
        set((state) => ({
          recents: [{ slug, at: Date.now() }, ...state.recents.filter((item) => item.slug !== slug)].slice(
            0,
            MAX_RECENTS,
          ),
        })),
      toggleFavorite: (slug) =>
        set((state) => ({
          favorites: state.favorites.includes(slug)
            ? state.favorites.filter((item) => item !== slug)
            : [...state.favorites, slug],
        })),
      clearRecents: () => set({ recents: [] }),
      clearFavorites: () => set({ favorites: [] }),
      reset: () => set({ recents: [], favorites: [] }),
    }),
    {
      name: "docnyx-personalization",
      partialize: (state) => ({ recents: state.recents, favorites: state.favorites }),
    },
  ),
);
