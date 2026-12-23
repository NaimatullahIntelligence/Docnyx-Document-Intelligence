/**
 * Download naming convention: docnyx-<tool>-YYYY-MM-DD[-n].<ext>
 * Keeps every exported file easy to identify and date-stamp, whatever the
 * server called it.
 */
export function datedDownloadName(
  tool: string,
  ext: string,
  options: { index?: number; total?: number } = {},
): string {
  const date = new Date().toISOString().slice(0, 10);
  const total = options.total ?? 1;
  const suffix = total > 1 ? `-${(options.index ?? 0) + 1}` : "";
  const cleanExt = ext.replace(/^\./, "").toLowerCase() || "bin";
  return `docnyx-${tool}-${date}${suffix}.${cleanExt}`;
}

export function extensionOf(name: string, fallback = "bin"): string {
  const dot = name.lastIndexOf(".");
  return dot > -1 && dot < name.length - 1 ? name.slice(dot + 1) : fallback;
}
