/**
 * Light load-style checks for the bounded processing queue, result cache and
 * page budgets. These are structural checks (limits respected, cache bounded,
 * clear errors) rather than a real benchmark on the target VM.
 */

import { createInvoiceTablePdf } from "./fixtures/fidelity";
import { operationWeight, runOperation } from "../src/lib/server/operations";
import {
  acquireProcessingSlot,
  assertFileCount,
  assertPageBudget,
  BusyError,
  configureProcessingForTests,
  LimitError,
  processingSnapshot,
  resetProcessingState,
  withProcessingSlot,
} from "../src/lib/server/limits";
import {
  operationCacheKey,
  resetResultCache,
  resultCacheStats,
  withResultCache,
} from "../src/lib/server/result-cache";

process.env.RESULT_CACHE = "on";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function expectBusy(run: () => Promise<unknown>, label: string): Promise<BusyError> {
  try {
    await run();
  } catch (error) {
    if (error instanceof BusyError) return error;
    throw new Error(`${label}: expected BusyError, got ${String(error)}`);
  }
  throw new Error(`${label}: expected BusyError, but the call succeeded`);
}

async function testConcurrency(): Promise<void> {
  configureProcessingForTests({ capacity: 2, queueMax: 2, waitMs: 1_000 });
  let active = 0;
  let peak = 0;
  let completed = 0;

  await Promise.all(
    Array.from({ length: 4 }, () =>
      withProcessingSlot(1, "load", async () => {
        active += 1;
        peak = Math.max(peak, active);
        await sleep(30);
        active -= 1;
        completed += 1;
      }),
    ),
  );

  assert(peak <= 2, `concurrency guard allowed ${peak} simultaneous jobs (limit 2)`);
  assert(peak === 2, `expected the queue to use both slots, peak was ${peak}`);
  assert(completed === 4, `expected all queued jobs to finish, got ${completed}`);
  assert(processingSnapshot().queued === 0, "queue should be empty after the load test");
  console.log(`queue: peak ${peak}/2 concurrent, ${completed} jobs served`);
}

async function testOverflowAndTimeout(): Promise<void> {
  configureProcessingForTests({ capacity: 1, queueMax: 1, waitMs: 500 });
  const release = await acquireProcessingSlot(1, "holder");
  const queued = withProcessingSlot(1, "queued", async () => {
    await sleep(10);
  });

  const overflow = await expectBusy(() => withProcessingSlot(1, "overflow", async () => {}), "overflow");
  assert(overflow.retryAfterSeconds >= 1, "busy error should carry a retry delay");
  assert(/busy/i.test(overflow.message), "busy error should explain that the server is busy");

  release();
  await queued;

  configureProcessingForTests({ capacity: 1, queueMax: 2, waitMs: 25 });
  const held = await acquireProcessingSlot(1, "timeout-holder");
  const timedOut = await expectBusy(() => withProcessingSlot(1, "timeout", async () => {}), "timeout");
  assert(/still busy|busy/i.test(timedOut.message), "timeout error should mention the server being busy");
  held();
  console.log("queue: overflow and wait-timeout produce clear BusyError responses");
}

async function testPageBudgets(): Promise<void> {
  try {
    assertPageBudget(51, 50, "OCR scan");
  } catch (error) {
    assert(error instanceof LimitError, "page budget should throw LimitError");
    assert(error.code === "page_limit", "page budget should use the page_limit code");
    assert(/split/i.test(error.message), "page budget message should tell the user to split the file");
  }
  try {
    assertFileCount(21, 20, "OCR image");
  } catch (error) {
    assert(error instanceof LimitError, "file budget should throw LimitError");
    assert(/fewer files/i.test(error.message), "file budget message should tell the user what to do");
  }
  assertPageBudget(50, 50, "OCR scan");
  assertFileCount(20, 20, "OCR image");
  console.log("limits: page and file budgets pass at the cap and explain how to recover");
}

async function testResultCache(): Promise<void> {
  resetResultCache();
  let calls = 0;
  const compute = async () => {
    calls += 1;
    await sleep(20);
    return { value: "result" };
  };

  const first = await withResultCache("same-key", compute, () => 100);
  const second = await withResultCache("same-key", compute, () => 100);
  assert(first.value.value === "result" && second.value.value === "result", "cache should return the computed value");
  assert(first.cached === false, "first call should be a miss");
  assert(second.cached === true, "second call should be a cache hit");
  assert(calls === 1, `cache should compute once, computed ${calls} times`);

  resetResultCache();
  calls = 0;
  const [a, b] = await Promise.all([
    withResultCache("inflight", compute, () => 100),
    withResultCache("inflight", compute, () => 100),
  ]);
  assert(a.value.value === "result" && b.value.value === "result", "in-flight sharing should return the value");
  assert(calls === 1, `in-flight requests should share one computation, computed ${calls} times`);
  assert(resultCacheStats().shared >= 1, "stats should record the shared in-flight request");

  resetResultCache();
  const huge = { data: "x".repeat(64) };
  await withResultCache("huge", async () => huge, () => 8 * 1024 * 1024);
  await withResultCache("huge", async () => huge, () => 8 * 1024 * 1024);
  assert(resultCacheStats().entries === 0, "oversized results must not be cached");
  assert(resultCacheStats().skipped >= 1, "oversized results should be counted as skipped");

  resetResultCache();
  for (let index = 0; index < 260; index += 1) {
    await withResultCache(`bounded-${index}`, async () => ({ data: "y".repeat(256) }), () => 512);
  }
  const stats = resultCacheStats();
  assert(stats.entries <= 200, `cache should cap entries at 200, found ${stats.entries}`);
  assert(stats.bytes <= stats.maxBytes, `cache bytes ${stats.bytes} exceeded max ${stats.maxBytes}`);
  console.log(`cache: hits ${stats.hits}, bounding to ${stats.entries} entries / ${stats.bytes} bytes`);
}

async function testOperationCache(pdf: Uint8Array): Promise<void> {
  resetResultCache();
  const file = { name: "invoice.pdf", data: pdf, mime: "application/pdf" };
  const first = await runOperation("pdfToText", [file]);
  const second = await runOperation("pdfToText", [file]);
  assert(first.outputs.length === 1 && second.outputs.length === 1, "pdfToText should return one output");
  assert(second.cached === true, "identical operation should be served from cache");
  assert(first.outputs[0].data === second.outputs[0].data, "cached output should be identical");

  const keyA = operationCacheKey("pdfToCsv", [file], { a: 1, b: 2 });
  const keyB = operationCacheKey("pdfToCsv", [file], { b: 2, a: 1 });
  assert(keyA === keyB, "cache key should ignore option key order");

  const changed = operationCacheKey("pdfToCsv", [file], { a: 1, b: 3 });
  assert(keyA !== changed, "cache key should change when options change");
  console.log("cache: runOperation reuses identical input and the key is order-stable");
}

async function testLoadWithRealOperations(pdf: Uint8Array): Promise<void> {
  resetResultCache();
  configureProcessingForTests({ capacity: 2, queueMax: 8, waitMs: 5_000 });
  const file = { name: "invoice.pdf", data: pdf, mime: "application/pdf" };
  const jobs: { op: string; options: Record<string, unknown> }[] = [
    { op: "pdfToText", options: {} },
    { op: "pdfToHtml", options: {} },
    { op: "pdfToCsv", options: {} },
    { op: "pdfToXlsx", options: {} },
  ];

  let activeWeight = 0;
  let peakWeight = 0;
  const results = await Promise.all(
    jobs.map((job) =>
      withProcessingSlot(operationWeight(job.op), job.op, async () => {
        activeWeight += operationWeight(job.op);
        peakWeight = Math.max(peakWeight, activeWeight);
        try {
          return await runOperation(job.op, [file], job.options);
        } finally {
          activeWeight -= operationWeight(job.op);
        }
      }),
    ),
  );

  assert(peakWeight <= 2, `real load used ${peakWeight} weight units (limit 2)`);
  for (const result of results) {
    assert(result.outputs.length > 0, "each operation in the load test should produce output");
  }
  const snapshot = processingSnapshot();
  assert(snapshot.served === jobs.length, `expected ${jobs.length} served jobs, got ${snapshot.served}`);
  console.log(`load: ${jobs.length} mixed conversions under a peak weight of ${peakWeight}/2`);
}

async function testRenderBounds(pdf: Uint8Array): Promise<void> {
  const pageCount = (await runOperation("pdfToImages", [{ name: "invoice.pdf", data: pdf, mime: "application/pdf" }], {
    scale: 100,
    format: "jpeg",
  })) as { meta: { resolution?: number; pages?: number }; outputs: unknown[] };
  assert(pageCount.outputs.length === 2, "pdfToImages should render both fixture pages");
  assert(pageCount.meta.resolution === 288, `scale 100 should clamp to 4x (288 dpi), got ${pageCount.meta.resolution}`);
  console.log(`render: oversized scale clamped to ${pageCount.meta.resolution} dpi`);
}

async function main(): Promise<void> {
  const pdf = await createInvoiceTablePdf();
  await testConcurrency();
  await testOverflowAndTimeout();
  await testPageBudgets();
  await testResultCache();
  await testOperationCache(pdf);
  await testRenderBounds(pdf);
  await testLoadWithRealOperations(pdf);

  const before = process.memoryUsage().rss;
  for (let index = 0; index < 12; index += 1) {
    await runOperation("pdfToText", [{ name: `copy-${index}.pdf`, data: pdf, mime: "application/pdf" }]);
  }
  const after = process.memoryUsage().rss;
  const growth = Math.round((after - before) / 1024 / 1024);
  assert(growth < 400, `RSS grew by ${growth} MB during a light repeat load`);

  resetProcessingState();
  resetResultCache();
  console.log(`scale smoke passed (RSS growth ${growth} MB during repeat load)`);
}

await main();
