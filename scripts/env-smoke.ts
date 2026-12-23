/**
 * Server-free checks for the production environment guard.
 * Run with: bun run smoke:env
 */
import assert from "node:assert/strict";
import { assertProductionEnv, validateProductionEnv } from "../src/lib/env";

const good: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://user:pass@ep-example-pooler.eu-central-1.aws.neon.tech/docnyx?sslmode=require",
  BETTER_AUTH_SECRET: "x".repeat(48),
  BETTER_AUTH_URL: "https://docnyx.example.com",
};

assert.deepEqual(validateProductionEnv({ NODE_ENV: "development" }), [], "development must not be validated");

const missing = validateProductionEnv({ NODE_ENV: "production" });
assert.equal(missing.length, 3, "all three critical vars are reported");
assert.deepEqual(
  missing.map((issue) => issue.key).sort(),
  ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "DATABASE_URL"],
  "missing keys are exactly the critical set",
);

assert.deepEqual(validateProductionEnv(good), [], "a complete production env passes");

assert.equal(
  validateProductionEnv({ ...good, DATABASE_URL: "mysql://user:pass@host/db" }).length,
  1,
  "a non-postgres DATABASE_URL is rejected",
);

assert.equal(
  validateProductionEnv({ ...good, BETTER_AUTH_URL: "not a url" }).length,
  1,
  "an unparseable BETTER_AUTH_URL is rejected",
);

assert.equal(
  validateProductionEnv({ ...good, BETTER_AUTH_URL: "ftp://docnyx.example.com" }).length,
  1,
  "a non-http(s) BETTER_AUTH_URL is rejected",
);

assert.throws(
  () => assertProductionEnv({ NODE_ENV: "production" }),
  /refused to start/i,
  "assertProductionEnv throws in production",
);

assert.doesNotThrow(() => assertProductionEnv({ NODE_ENV: "development" }), "dev startup is unaffected");
assert.doesNotThrow(() => assertProductionEnv(good), "complete production env passes");

console.log("env smoke passed");
