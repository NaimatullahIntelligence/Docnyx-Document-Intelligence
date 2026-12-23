import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Migrations run against the direct (non-pooled) Neon connection. The pooled
// URL is for the app at runtime; DDL and advisory locks need a direct session.
const migrationUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  out: "./drizzle",
  schema: "./src/lib/schema/index.ts",
  dbCredentials: {
    url: migrationUrl!,
  },
});
