"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CvDocument } from "./model";
import { createEmptyCv, ensureAllSections } from "./model";

type CvDraftState = {
  draft: CvDocument | null;
  setDraft: (cv: CvDocument) => void;
  clearDraft: () => void;
};

/**
 * Holds the CV currently being worked on in the browser so the builder, the
 * resume review and the job matcher can share one document without an account.
 */
export const useCvDraft = create<CvDraftState>()(
  persist(
    (set) => ({
      draft: null,
      setDraft: (cv) => set({ draft: cv }),
      clearDraft: () => set({ draft: null }),
    }),
    {
      name: "docnyx-cv-draft",
      // Older autosaved drafts gain any section kind they predate
      // (e.g. projects) instead of hiding that content.
      onRehydrateStorage: () => (state) => {
        if (state?.draft) state.draft = ensureAllSections(state.draft);
      },
    },
  ),
);

export function emptyDraft(): CvDocument {
  return createEmptyCv();
}
