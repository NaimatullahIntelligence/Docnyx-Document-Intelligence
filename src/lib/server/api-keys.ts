import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiKeys } from "@/lib/schema/automation";

const KEY_PREFIX = "dnyx";
const SECRET_BYTES = 24;

export function hashApiKey(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function generateApiKey(): { name: string; prefix: string; secret: string; hash: string } {
  const secret = randomBytes(SECRET_BYTES).toString("base64url");
  const full = `${KEY_PREFIX}_${secret}`;
  return {
    name: `${KEY_PREFIX}_${secret.slice(0, 6)}`,
    prefix: full.slice(0, KEY_PREFIX.length + 7),
    secret: full,
    hash: hashApiKey(full),
  };
}

export type ApiKeyOwner = { id: string; userId: string; name: string };

/**
 * Resolves a bearer API key to its owner. Keys are stored hashed, so the raw
 * key is never recoverable and cannot be leaked from the database.
 */
export async function authenticateApiKey(request: Request): Promise<ApiKeyOwner | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  if (!match) return null;

  const raw = match[1];
  if (!raw.startsWith(`${KEY_PREFIX}_`)) return null;

  const hash = hashApiKey(raw);
  const rows = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.hash, hash), isNull(apiKeys.revokedAt)))
    .limit(1);

  if (rows.length === 0) return null;

  const row = rows[0];
  const expected = Buffer.from(row.hash, "hex");
  const actual = Buffer.from(hash, "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }

  void db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, row.id));

  return { id: row.id, userId: row.userId, name: row.name };
}
