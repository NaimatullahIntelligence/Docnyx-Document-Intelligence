import { z } from "zod";
import { createInsertSchema, createUpdateSchema } from "drizzle-zod";
import { documents } from "@/lib/schema/documents";

export const insertDocumentSchema = createInsertSchema(documents, {
  name: z.string().min(1).max(300),
  tool: z.string().min(1).max(60),
  toolLabel: z.string().min(1).max(120),
  size: z.number().int().min(0),
  pages: z.number().int().min(0).nullable().optional(),
  status: z.enum(["completed", "failed"]).default("completed"),
  note: z.string().max(2000).nullable().optional(),
  preview: z.string().max(10000).nullable().optional(),
}).omit({ id: true, userId: true, createdAt: true });

export const updateDocumentSchema = createUpdateSchema(documents, {
  name: z.string().min(1).max(300).optional(),
  note: z.string().max(2000).nullable().optional(),
}).omit({ id: true, userId: true, createdAt: true });

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type UpdateDocument = z.infer<typeof updateDocumentSchema>;
