/**
 * Chat-OS bridge (Stage 4B).
 *
 * Carries the OS working file into /chat so the user never re-uploads it.
 * The payload lives in sessionStorage (same tab, cleared on consume) and
 * includes the file bytes plus the OS context (document type, extracted
 * fields) so chat starts informed. Pure serialize/parse helpers keep the
 * contract smoke-testable without a browser.
 */

export const CHAT_BRIDGE_KEY = "docnyx:chat-bridge";
export const CHAT_BRIDGE_MAX_BYTES = 8 * 1024 * 1024;

export interface ChatBridgePayload {
  name: string;
  mime: string;
  /** Base64 file bytes, no data-URL prefix. */
  data: string;
  docType?: string;
  fields?: { label: string; value: string }[];
  source: "document-os";
}

export function serializeChatBridge(payload: ChatBridgePayload): string {
  return JSON.stringify(payload);
}

export function parseChatBridge(raw: string | null): ChatBridgePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ChatBridgePayload>;
    if (
      typeof parsed.name !== "string" ||
      typeof parsed.mime !== "string" ||
      typeof parsed.data !== "string" ||
      parsed.source !== "document-os"
    ) {
      return null;
    }
    if (parsed.data.length > CHAT_BRIDGE_MAX_BYTES * 1.4) return null;
    return {
      name: parsed.name,
      mime: parsed.mime,
      data: parsed.data,
      docType: typeof parsed.docType === "string" ? parsed.docType : undefined,
      fields: Array.isArray(parsed.fields)
        ? parsed.fields.filter(
            (field) =>
              typeof field?.label === "string" && typeof field?.value === "string",
          )
        : undefined,
      source: "document-os",
    };
  } catch {
    return null;
  }
}

/** Store the bridge payload; returns false when storage is unavailable/full. */
export function stashChatBridge(payload: ChatBridgePayload): boolean {
  try {
    sessionStorage.setItem(CHAT_BRIDGE_KEY, serializeChatBridge(payload));
    return true;
  } catch {
    return false;
  }
}

/** Read and clear the bridge payload (one-shot handoff). */
export function consumeChatBridge(): ChatBridgePayload | null {
  try {
    const raw = sessionStorage.getItem(CHAT_BRIDGE_KEY);
    sessionStorage.removeItem(CHAT_BRIDGE_KEY);
    return parseChatBridge(raw);
  } catch {
    return null;
  }
}

/** Rebuild a File from the payload so chat treats it like an upload. */
export function chatBridgeToFile(payload: ChatBridgePayload): File {
  const binary = atob(payload.data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], payload.name, { type: payload.mime });
}
