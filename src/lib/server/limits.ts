/**
 * Bounded processing queue for a single-process deployment.
 *
 * Heavy document work (OCR, PDF rendering, conversion) is CPU- and
 * memory-hungry. On a small VM, letting every incoming request run at once ends
 * in swap thrash or an out-of-memory kill. This module caps the *weighted*
 * number of jobs that run concurrently and parks the rest in a short FIFO
 * queue. When the queue is full or a job waits too long, callers get a clear
 * "server busy" signal instead of degrading the whole machine.
 *
 * The state lives in process memory on purpose: production runs one Node
 * process per VM. The route handlers are the only call sites, so moving to a
 * shared queue later would not change their shape.
 */

import { envInt } from "./env";

export class BusyError extends Error {
  readonly status = 503;
  readonly retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds = 5) {
    super(message);
    this.name = "BusyError";
    this.retryAfterSeconds = Math.max(1, Math.round(retryAfterSeconds));
  }
}

export class LimitError extends Error {
  readonly status = 422;
  readonly code: string;

  constructor(message: string, code = "limit_exceeded") {
    super(message);
    this.name = "LimitError";
    this.code = code;
  }
}

type Waiter = {
  weight: number;
  label: string;
  resolve: (release: () => void) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

type Config = {
  capacity: number;
  queueMax: number;
  waitMs: number;
};

function defaultConfig(): Config {
  return {
    capacity: envInt("PROCESSING_CONCURRENCY", 2),
    queueMax: envInt("PROCESSING_QUEUE_MAX", 8),
    waitMs: envInt("PROCESSING_QUEUE_TIMEOUT_MS", 30_000),
  };
}

let config: Config = defaultConfig();
let activeWeight = 0;
let activeJobs = 0;
let served = 0;
let rejected = 0;
let timedOut = 0;
const waiters: Waiter[] = [];

function releaseWeight(weight: number): void {
  activeWeight = Math.max(0, activeWeight - weight);
  activeJobs = Math.max(0, activeJobs - 1);
  drain();
}

function drain(): void {
  while (waiters.length > 0) {
    const next = waiters[0];
    if (activeWeight + next.weight > config.capacity) return;
    waiters.shift();
    clearTimeout(next.timer);
    activeWeight += next.weight;
    activeJobs += 1;
    served += 1;
    const released = { done: false };
    next.resolve(() => {
      if (released.done) return;
      released.done = true;
      releaseWeight(next.weight);
    });
  }
}

/**
 * Acquire a weighted processing slot. Resolves with a `release` function that is
 * safe to call more than once. Rejects with `BusyError` when the queue is full
 * or the wait exceeds the configured timeout.
 */
export function acquireProcessingSlot(weight = 1, label = "job"): Promise<() => void> {
  const safeWeight = Math.max(1, Math.min(config.capacity, Math.round(weight)));

  if (waiters.length === 0 && activeWeight + safeWeight <= config.capacity) {
    activeWeight += safeWeight;
    activeJobs += 1;
    served += 1;
    const released = { done: false };
    return Promise.resolve(() => {
      if (released.done) return;
      released.done = true;
      releaseWeight(safeWeight);
    });
  }

  if (waiters.length >= config.queueMax) {
    rejected += 1;
    return Promise.reject(
      new BusyError(
        "The server is busy with other documents. Try again in a few seconds, or process fewer files at once.",
        5,
      ),
    );
  }

  return new Promise((resolve, reject) => {
    const waiter: Waiter = {
      weight: safeWeight,
      label,
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = waiters.indexOf(waiter);
        if (index >= 0) waiters.splice(index, 1);
        timedOut += 1;
        reject(
          new BusyError(
            "The server is still busy after waiting. Try again shortly, or reduce the file size or page count.",
            8,
          ),
        );
      }, config.waitMs),
    };
    waiters.push(waiter);
  });
}

/** Run `fn` while holding a weighted slot. Always releases, including on throw. */
export async function withProcessingSlot<T>(
  weight: number,
  label: string,
  fn: () => Promise<T>,
): Promise<T> {
  const release = await acquireProcessingSlot(weight, label);
  try {
    return await fn();
  } finally {
    release();
  }
}

export type ProcessingSnapshot = {
  capacity: number;
  activeWeight: number;
  activeJobs: number;
  queued: number;
  queueMax: number;
  waitMs: number;
  served: number;
  rejected: number;
  timedOut: number;
};

export function processingSnapshot(): ProcessingSnapshot {
  return {
    capacity: config.capacity,
    activeWeight,
    activeJobs,
    queued: waiters.length,
    queueMax: config.queueMax,
    waitMs: config.waitMs,
    served,
    rejected,
    timedOut,
  };
}

/** Enforce a page budget with a message that tells the user what to do next. */
export function assertPageBudget(pageCount: number, limit: number, workload = "OCR"): void {
  if (pageCount <= limit) return;
  throw new LimitError(
    `This document has ${pageCount} pages, but the ${workload} limit on this server is ${limit}. Split the file into smaller PDFs and run them separately.`,
    "page_limit",
  );
}

export function assertFileCount(files: number, limit: number, workload = "OCR"): void {
  if (files <= limit) return;
  throw new LimitError(
    `This request has ${files} files, but the ${workload} limit on this server is ${limit}. Upload fewer files at once.`,
    "file_limit",
  );
}

export function processingLimits() {
  return {
    concurrency: config.capacity,
    queue: config.queueMax,
    queueTimeoutMs: config.waitMs,
    ocrMaxPages: envInt("OCR_MAX_PAGES", 50),
    ocrMaxFiles: envInt("OCR_MAX_IMAGES", 20),
    embedImageMaxBytes: envInt("OCR_MAX_EMBED_IMAGE_BYTES", 24 * 1024 * 1024),
  };
}

/** Test hook: replace limits and clear queue state. */
export function configureProcessingForTests(next: Partial<Config>): void {
  for (const waiter of waiters.splice(0)) {
    clearTimeout(waiter.timer);
    waiter.reject(new BusyError("Processing limits were reconfigured.", 1));
  }
  activeWeight = 0;
  activeJobs = 0;
  served = 0;
  rejected = 0;
  timedOut = 0;
  config = { ...defaultConfig(), ...next };
}

/** Test hook: restore environment-derived limits and clear counters. */
export function resetProcessingState(): void {
  configureProcessingForTests({});
}
