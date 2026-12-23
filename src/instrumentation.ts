/**
 * Runs once when a Next.js server instance starts, before it accepts requests.
 * In production this refuses to boot with missing critical configuration rather
 * than silently running with insecure defaults. Build and dev are unaffected.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertProductionEnv } = await import("./lib/env");
    assertProductionEnv();
  }
}
