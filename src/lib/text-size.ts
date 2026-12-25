/**
 * In-app text size (Wave 3, approved by the owner 2026-12-25).
 * Small/Medium/Large scale the root font size; the choice persists
 * in localStorage and is re-applied on load by Providers. Motion and
 * contrast follow the system (no in-app override, no conformance
 * claim).
 */
export type TextSize = "small" | "medium" | "large";

export const TEXT_SIZE_STORAGE_KEY = "docnyx-text-size";

export const TEXT_SIZE_SCALE: Record<TextSize, string> = {
  small: "93.75%",
  medium: "100%",
  large: "112.5%",
};

export function isTextSize(value: string | null): value is TextSize {
  return value === "small" || value === "medium" || value === "large";
}

export function storedTextSize(): TextSize {
  try {
    const value = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    return isTextSize(value) ? value : "medium";
  } catch {
    return "medium";
  }
}

export function applyTextSize(size: TextSize): void {
  document.documentElement.style.fontSize = TEXT_SIZE_SCALE[size];
  try {
    window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, size);
  } catch {
    // Storage unavailable (private mode): size still applies this session.
  }
  notifyTextSize();
}

const listeners = new Set<() => void>();

export function subscribeTextSize(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyTextSize(): void {
  for (const listener of listeners) listener();
}
