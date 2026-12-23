/**
 * Production environment guard.
 *
 * The app must not boot in production without the few variables that make it
 * secure and reachable. This module is only called from instrumentation at
 * server startup, so `next build` and local development are unaffected.
 */

export type EnvIssue = { key: string; reason: string };

type Requirement = { key: string; hint: string };

const REQUIRED: Requirement[] = [
  {
    key: "DATABASE_URL",
    hint: "Use the Neon pooled (-pooler) connection string.",
  },
  {
    key: "BETTER_AUTH_SECRET",
    hint: "Generate one with: openssl rand -base64 32",
  },
  {
    key: "BETTER_AUTH_URL",
    hint: "Set the exact public origin, e.g. https://docnyx.example.com",
  },
];

function hasValue(value: string | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

export function validateProductionEnv(env: NodeJS.ProcessEnv = process.env): EnvIssue[] {
  if (env.NODE_ENV !== "production") return [];

  const issues: EnvIssue[] = [];

  for (const requirement of REQUIRED) {
    if (!hasValue(env[requirement.key])) {
      issues.push({ key: requirement.key, reason: `is missing. ${requirement.hint}` });
    }
  }

  const databaseUrl = env.DATABASE_URL?.trim();
  if (databaseUrl && !/^postgres(ql)?:\/\//i.test(databaseUrl)) {
    issues.push({
      key: "DATABASE_URL",
      reason: "must be a postgres:// or postgresql:// connection string.",
    });
  }

  const authUrl = env.BETTER_AUTH_URL?.trim();
  if (authUrl) {
    try {
      const parsed = new URL(authUrl);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        issues.push({
          key: "BETTER_AUTH_URL",
          reason: "must be an http(s) origin, e.g. https://docnyx.example.com",
        });
      }
    } catch {
      issues.push({
        key: "BETTER_AUTH_URL",
        reason: "must be a valid absolute URL, e.g. https://docnyx.example.com",
      });
    }
  }

  return issues;
}

export function assertProductionEnv(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== "production") return;

  const secret = env.BETTER_AUTH_SECRET?.trim();
  if (secret && secret.length < 32) {
    console.warn(
      "[DOCNYX] BETTER_AUTH_SECRET is shorter than 32 characters. Generate a stronger one with: openssl rand -base64 32",
    );
  }

  const issues = validateProductionEnv(env);
  if (issues.length === 0) return;

  const details = issues.map((issue) => `  - ${issue.key}: ${issue.reason}`).join("\n");
  throw new Error(
    `DOCNYX refused to start: ${issues.length} required production environment variable${
      issues.length === 1 ? " is" : "s are"
    } missing or invalid.\n${details}\n\n` +
      "See .env.example and docs/DEPLOYMENT.md. This check only runs when NODE_ENV=production; local development is unaffected.",
  );
}
