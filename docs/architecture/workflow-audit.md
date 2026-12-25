# Workflow automation audit (Stage 7W)

`src/lib/server/workflow.ts` `runWorkflow(steps, files)`:
steps run in sequence via runOperation, document outputs
(PDF/DOCX) carry into next step, text-only steps keep
original file, `as:"export"` step ends run with outputs,
no export step → last outputs. Step failure stops run:
status failed, recorded steps with timing, error names
step number + op, outputs empty (no partial claim).
Empty workflow throws WorkflowError. Run route rate
limited (7V), CRUD session-gated. No paid/external call
in engine; ops are local catalog operations. Arabic
filenames survive decode (7M sanitize).

Smoke (os): empty throws; bad op on Arabic file fails
cleanly naming Step 1.
