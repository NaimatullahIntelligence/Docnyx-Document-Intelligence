export type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = { role: ChatRole; content: string };

export type ProviderPreset = {
  id: string;
  label: string;
  baseUrl: string;
  defaultModel: string;
  keyEnv: string[];
  free: boolean;
};

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keyEnv: ["AI_API_KEY", "OPENAI_API_KEY"],
    free: false,
  },
  {
    id: "groq",
    label: "Groq (free tier)",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    keyEnv: ["AI_API_KEY", "GROQ_API_KEY"],
    free: true,
  },
  {
    id: "together",
    label: "Together AI (free tier)",
    baseUrl: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    keyEnv: ["AI_API_KEY", "TOGETHER_API_KEY"],
    free: true,
  },
  {
    id: "ollama",
    label: "Ollama (local)",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.1",
    keyEnv: ["AI_API_KEY"],
    free: true,
  },
];

export type ResolvedProvider = {
  id: string;
  label: string;
  baseUrl: string;
  model: string;
  apiKey: string | null;
};

export function resolveProvider(): ResolvedProvider {
  const id = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  const preset = PROVIDER_PRESETS.find((p) => p.id === id) ?? PROVIDER_PRESETS[0];
  const baseUrl = (process.env.AI_BASE_URL ?? preset.baseUrl).replace(/\/$/, "");
  const model = process.env.AI_MODEL ?? preset.defaultModel;
  const apiKey =
    preset.keyEnv.map((key) => process.env[key]).find((value) => Boolean(value && value.trim())) ??
    null;
  return { id: preset.id, label: preset.label, baseUrl, model, apiKey };
}

export function aiConfigured(): boolean {
  const provider = resolveProvider();
  if (provider.id === "ollama") return true;
  return Boolean(provider.apiKey);
}

export type AiResult = {
  ok: boolean;
  text: string;
  model: string;
  provider: string;
  error?: string;
};

export async function chatCompletion(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number; json?: boolean } = {},
): Promise<AiResult> {
  const provider = resolveProvider();

  if (!aiConfigured()) {
    return {
      ok: false,
      text: "",
      model: provider.model,
      provider: provider.label,
      error: "No AI provider is connected. Set AI_PROVIDER and AI_API_KEY in .env to enable AI features.",
    };
  }

  const body: Record<string, unknown> = {
    model: provider.model,
    messages,
    temperature: options.temperature ?? 0.2,
  };
  if (options.maxTokens) body.max_tokens = options.maxTokens;
  if (options.json) body.response_format = { type: "json_object" };

  try {
    const response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const detail = await response.text();
      return {
        ok: false,
        text: "",
        model: provider.model,
        provider: provider.label,
        error: `Provider returned ${response.status}: ${detail.slice(0, 300)}`,
      };
    }

    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    return { ok: true, text, model: provider.model, provider: provider.label };
  } catch (error) {
    return {
      ok: false,
      text: "",
      model: provider.model,
      provider: provider.label,
      error: error instanceof Error ? error.message : "Unknown provider error",
    };
  }
}

export async function chatJson<T>(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number } = {},
): Promise<{ ok: boolean; data: T | null; error?: string; model: string; provider: string }> {
  const result = await chatCompletion(messages, { ...options, json: true });
  if (!result.ok) {
    return { ok: false, data: null, error: result.error, model: result.model, provider: result.provider };
  }
  const raw = result.text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return { ok: true, data: JSON.parse(raw) as T, model: result.model, provider: result.provider };
  } catch {
    const match = raw.match(/[[{][\s\S]*[\]}]/);
    if (match) {
      try {
        return { ok: true, data: JSON.parse(match[0]) as T, model: result.model, provider: result.provider };
      } catch {
        /* fall through */
      }
    }
    return { ok: false, data: null, error: "Provider did not return valid JSON.", model: result.model, provider: result.provider };
  }
}
