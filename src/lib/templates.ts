"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ExtractionTemplate = {
  id: string;
  name: string;
  fields: string[];
  createdAt: number;
};

type TemplateState = {
  templates: ExtractionTemplate[];
  saveTemplate: (name: string, fields: string[]) => void;
  removeTemplate: (id: string) => void;
};

export const DEFAULT_TEMPLATES: ExtractionTemplate[] = [
  {
    id: "default-invoice",
    name: "Invoice",
    fields: ["invoice_number", "invoice_date", "due_date", "total", "currency", "vendor", "customer"],
    createdAt: 0,
  },
  {
    id: "default-contract",
    name: "Contract",
    fields: ["contract_number", "customer", "payment_terms", "total", "date"],
    createdAt: 0,
  },
  {
    id: "default-receipt",
    name: "Receipt",
    fields: ["vendor", "date", "total", "tax", "payment_terms"],
    createdAt: 0,
  },
];

export const useTemplates = create<TemplateState>()(
  persist(
    (set) => ({
      templates: DEFAULT_TEMPLATES,
      saveTemplate: (name, fields) =>
        set((state) => ({
          templates: [
            {
              id: crypto.randomUUID(),
              name: name.trim() || "Untitled template",
              fields: fields.map((field) => field.trim()).filter(Boolean),
              createdAt: Date.now(),
            },
            ...state.templates,
          ].slice(0, 50),
        })),
      removeTemplate: (id) =>
        set((state) => ({ templates: state.templates.filter((template) => template.id !== id) })),
    }),
    {
      name: "docnyx-templates",
      partialize: (state) => ({ templates: state.templates }),
      merge: (persisted, current) => {
        const saved = (persisted as { templates?: ExtractionTemplate[] } | undefined)?.templates;
        return {
          ...current,
          templates: Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_TEMPLATES,
        };
      },
    },
  ),
);
