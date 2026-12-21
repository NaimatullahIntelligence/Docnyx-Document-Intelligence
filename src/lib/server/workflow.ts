import { runOperation } from "@/lib/server/operations";
import { base64, decodeFiles, type DecodedFile } from "@/lib/server/files";
import type { WorkflowRunStep, WorkflowStep } from "@/lib/schema/automation";

export type WorkflowRunResult = {
  status: "completed" | "failed";
  steps: WorkflowRunStep[];
  outputs: { name: string; mime: string; data: string }[];
  warnings: string[];
  error?: string;
};

export class WorkflowError extends Error {}

/**
 * Runs a workflow definition over one input file.
 *
 * Each step receives the outputs of the previous step when it produces a
 * document, so a chain like extract → compress → watermark works on the same
 * bytes. Steps that produce only text (for example PDF to text) keep the
 * original file for the next step, because most operations need a document.
 */
export async function runWorkflow(
  steps: WorkflowStep[],
  files: { name: string; data: string }[],
): Promise<WorkflowRunResult> {
  if (steps.length === 0) {
    throw new WorkflowError("Add at least one step to the workflow.");
  }

  let decoded = decodeFiles(files);
  const outputs: { name: string; mime: string; data: string }[] = [];
  const warnings: string[] = [];
  const recorded: WorkflowRunStep[] = [];
  let lastOutputs: { name: string; mime: string; data: string; size: number }[] = [];

  for (const [index, step] of steps.entries()) {
    const started = Date.now();
    try {
      const result = await runOperation(step.op, decoded, step.options ?? {});
      warnings.push(...result.warnings);

      const stepOutputs = result.outputs.map((output) => ({
        name: output.name,
        mime: output.mime,
        data: output.data,
        size: Math.floor((output.data.length * 3) / 4),
      }));

      recorded.push({
        op: step.op,
        status: "completed",
        outputs: stepOutputs.map(({ name, mime, size }) => ({ name, mime, size })),
        timingMs: Date.now() - started,
      });

      if (step.as === "export") {
        outputs.push(...stepOutputs);
        return { status: "completed", steps: recorded, outputs, warnings };
      }

      lastOutputs = stepOutputs;

      // Carry document outputs into the next step when they are usable inputs.
      const documentOutputs = stepOutputs.filter(
        (output) => output.mime === "application/pdf" || output.mime.includes("wordprocessingml"),
      );
      if (documentOutputs.length > 0) {
        decoded = documentOutputs.map((output, outputIndex) => ({
          name: output.name,
          data: base64ToBytes(output.data),
          mime: output.mime,
        })) as DecodedFile[];
      }
    } catch (error) {
      recorded.push({
        op: step.op,
        status: "failed",
        error: error instanceof Error ? error.message : "Step failed.",
        timingMs: Date.now() - started,
      });
      return {
        status: "failed",
        steps: recorded,
        outputs: [],
        warnings,
        error: `Step ${index + 1} (${step.op}) failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  // No explicit export step: the last step's outputs are the run's outputs.
  return { status: "completed", steps: recorded, outputs: lastOutputs, warnings };
}

function base64ToBytes(data: string): Uint8Array {
  return Uint8Array.from(Buffer.from(data, "base64"));
}
