"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LibraryEntry = {
  id: string;
  name: string;
  tool: string;
  toolLabel: string;
  size: number;
  pages: number | null;
  createdAt: number;
  status: "completed" | "failed";
  note?: string;
  preview?: string;
};

type LibraryState = {
  entries: LibraryEntry[];
  pendingFiles: File[];
  addEntry: (entry: Omit<LibraryEntry, "id" | "createdAt">) => void;
  removeEntry: (id: string) => void;
  clear: () => void;
  setPendingFiles: (files: File[]) => void;
};

export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      entries: [],
      pendingFiles: [],
      addEntry: (entry) =>
        set((state) => ({
          entries: [
            { ...entry, id: crypto.randomUUID(), createdAt: Date.now() },
            ...state.entries,
          ].slice(0, 100),
        })),
      removeEntry: (id) => set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) })),
      clear: () => set({ entries: [] }),
      setPendingFiles: (files) => set({ pendingFiles: files }),
    }),
    { name: "docnyx-library", partialize: (state) => ({ entries: state.entries }) },
  ),
);
