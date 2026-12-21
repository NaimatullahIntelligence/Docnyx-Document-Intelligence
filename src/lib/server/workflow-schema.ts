import { z } from "zod";

export const workflowStepSchema = z.object({
  op: z.string().min(1).max(60),
  options: z.record(z.string(), z.unknown()).optional(),
  as: z.enum(["next", "export"]).optional(),
});

export const workflowSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).nullable().optional(),
  trigger: z.enum(["manual", "webhook", "schedule"]).default("manual"),
  steps: z.array(workflowStepSchema).min(1).max(10),
  enabled: z.boolean().default(true),
});

export const workflowUpdateSchema = workflowSchema.partial();

export type WorkflowInput = z.infer<typeof workflowSchema>;
