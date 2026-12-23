/**
 * Small, bounded, in-process cache for deterministic document operations.
 *
 * Converting the same unchanged file twice is common (a user retries, several
 * tabs, a shared link). Caching the finished outputs saves the most expensive
 * work on a small VM. The cache is deliberately conservative:
 *
 *  - only successful results are stored;
 *  - one entry is skipped when its outputs exceed the per-entry byte cap;
 *  - the whole store is evicted LRU-style to stay under the total byte cap;
 *  - entries expire, so stale results cannot pile up;
 *  - identical requests that arrive while the first is still running share one
 *    promise instead of duplicating the work.
 *
 * The key is a SHA-256 over the operation, its options and the input bytes, so
 * it never depends on file names alone. Set RESULT_CACHE=off to disable.
 */

import { createHash } from "node:crypto";
import { envInt } from "./env";

type CacheEntry<T> = {
  value: T;
  bytes: number;
  expiresAt: number;
};

const store = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

let hits = 0;
let misses = 0;
let shared = 0;
let evictions = 0;
let skipped = 0;
let totalBytes = 0;

function cacheEnabled(): boolean {
  const raw = process.env.RESULT_CACHE?.trim().toLowerCase();
  return raw !== "off" && raw !== "0" && raw !== "false" && raw !== "no";
}

function ttlMs(): number {
  return envInt("RESULT_CACHE_TTL_MS", 10 * 60 * 1000);
}

function maxBytes(): number {
  return envInt("RESULT_CACHE_MAX_BYTES", 32 * 1024 * 1024);
}

function maxEntryBytes(): number {
  return envInt("RESULT_CACHE_MAX_ENTRY_BYTES", 4 * 1024 * 1024);
}

function maxEntries(): number {
  return envInt("RESULT_CACHE_MAX_ENTRIES", 200);
}

/** Stable JSON so option key order never changes the cache key. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
}

export function operationCacheKey(
  op: string,
  files: { data: Uint8Array }[],
  options: Record<string, unknown> = {},
): string {
  const hash = createHash("sha256");
  hash.update(op);
  hash.update("\u0000");
  hash.update(stableStringify(options));
  hash.update("\u0000");
  for (const file of files) {
    hash.update(String(file.data.byteLength));
    hash.update("\u0000");
    hash.update(file.data);
    hash.update("\u0000");
  }
  return hash.digest("hex");
}

function pruneExpired(now: number): void {
  for (const [key, entry] of store) {
    if (entry.expiresAt > now) continue;
    store.delete(key);
    totalBytes -= entry.bytes;
  }
}

function evictToFit(needed: number): void {
  while (
    store.size > 0 &&
    (totalBytes + needed > maxBytes() || store.size >= maxEntries())
  ) {
    const oldest = store.keys().next();
    if (oldest.done) break;
    const entry = store.get(oldest.value);
    store.delete(oldest.value);
    if (entry) totalBytes -= entry.bytes;
    evictions += 1;
  }
}

/** Approximate serialized output size without stringifying twice. */
function estimateBytes(value: { outputs?: { data?: string }[]; warnings?: string[]; meta?: unknown }): number {
  let bytes = 64;
  for (const output of value.outputs ?? []) bytes += (output.data?.length ?? 0) + 64;
  for (const warning of value.warnings ?? []) bytes += warning.length + 8;
  try {
    bytes += JSON.stringify(value.meta ?? {}).length;
  } catch {
    bytes += 256;
  }
  return bytes;
}

export function readOperationCache<T>(key: string): T | null {
  if (!cacheEnabled()) return null;
  const now = Date.now();
  pruneExpired(now);
  const entry = store.get(key);
  if (!entry) {
    misses += 1;
    return null;
  }
  // Refresh LRU position.
  store.delete(key);
  store.set(key, entry);
  hits += 1;
  return entry.value as T;
}

export function writeOperationCache<T>(key: string, value: T, bytes: number): void {
  if (!cacheEnabled()) return;
  if (bytes > maxEntryBytes()) {
    skipped += 1;
    return;
  }
  const existing = store.get(key);
  if (existing) {
    store.delete(key);
    totalBytes -= existing.bytes;
  }
  evictToFit(bytes);
  store.set(key, { value, bytes, expiresAt: Date.now() + ttlMs() });
  totalBytes += bytes;
}

/**
 * Return a cached result, join an identical in-flight request, or compute and
 * store. Failures are never cached.
 */
export async function withResultCache<T>(
  key: string,
  compute: () => Promise<T>,
  sizeOf: (value: T) => number = () => 1024,
): Promise<{ value: T; cached: boolean }> {
  if (!cacheEnabled()) return { value: await compute(), cached: false };

  const cached = readOperationCache<T>(key);
  if (cached !== null) return { value: cached, cached: true };

  const pending = inFlight.get(key);
  if (pending) {
    shared += 1;
    return { value: (await pending) as T, cached: true };
  }

  const promise = (async () => {
    try {
      const value = await compute();
      writeOperationCache(key, value, sizeOf(value));
      return value;
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, promise);
  return { value: await promise, cached: false };
}

export type ResultCacheStats = {
  enabled: boolean;
  entries: number;
  bytes: number;
  maxBytes: number;
  hits: number;
  misses: number;
  shared: number;
  evictions: number;
  skipped: number;
  inFlight: number;
};

export function resultCacheStats(): ResultCacheStats {
  return {
    enabled: cacheEnabled(),
    entries: store.size,
    bytes: totalBytes,
    maxBytes: maxBytes(),
    hits,
    misses,
    shared,
    evictions,
    skipped,
    inFlight: inFlight.size,
  };
}

/** Test hook: clear entries and counters. */
export function resetResultCache(): void {
  store.clear();
  inFlight.clear();
  hits = 0;
  misses = 0;
  shared = 0;
  evictions = 0;
  skipped = 0;
  totalBytes = 0;
}

/** Exposed for callers that already computed a result size. */
export function operationResultBytes(value: {
  outputs?: { data?: string }[];
  warnings?: string[];
  meta?: unknown;
}): number {
  return estimateBytes(value);
}
