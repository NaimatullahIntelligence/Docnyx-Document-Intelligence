/**
 * Duplicate naming (Stage 6I). Pure helper so the copy name is
 * deterministic: "Copy of {name}", then "Copy of {name} (2)", (3), …
 * matching the duplicate.nameValue / nameValueNumbered copy.
 */
export function copyName(name: string, existingNames: Iterable<string>): string {
  const taken = new Set(existingNames);
  const first = `Copy of ${name}`;
  if (!taken.has(first)) return first;
  for (let count = 2; ; count += 1) {
    const candidate = `Copy of ${name} (${count})`;
    if (!taken.has(candidate)) return candidate;
  }
}
