export interface LLMProvider {
  complete(opts: { system: string; user: string; model?: string }): Promise<string>;
}

export class AnthropicProvider implements LLMProvider {
  constructor(
    private apiKey = process.env.ANTHROPIC_API_KEY ?? "",
    private model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5"
  ) {}

  async complete(opts: { system: string; user: string; model?: string }): Promise<string> {
    if (!this.apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: opts.model ?? this.model,
        max_tokens: 600,
        system: opts.system,
        messages: [{ role: "user", content: opts.user }]
      })
    });
    if (!response.ok) throw new Error(`Anthropic request failed: ${response.status}`);
    const payload = await response.json() as any;
    return String(payload.content?.[0]?.text ?? "");
  }
}

export class OpenAIProvider implements LLMProvider {
  constructor(
    private apiKey = process.env.OPENAI_API_KEY ?? "",
    private model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini"
  ) {}

  async complete(opts: { system: string; user: string; model?: string }): Promise<string> {
    if (!this.apiKey) throw new Error("OPENAI_API_KEY is not set");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: opts.model ?? this.model,
        input: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user }
        ]
      })
    });
    if (!response.ok) throw new Error(`OpenAI request failed: ${response.status}`);
    const payload = await response.json() as any;
    return String(payload.output_text ?? payload.output?.[0]?.content?.[0]?.text ?? "");
  }
}

export function providerFromEnv(role: "translation" | "adversarial"): LLMProvider | null {
  const prefix = role === "translation" ? "VIBE_TRANSLATION" : "VIBE_ADVERSARIAL";
  const provider = (process.env[`${prefix}_PROVIDER`] ?? process.env.VIBE_LLM_PROVIDER ?? "local").toLowerCase();
  if (provider === "anthropic" && (process.env[`${prefix}_ANTHROPIC_API_KEY`] || process.env.ANTHROPIC_API_KEY)) {
    return new AnthropicProvider(
      process.env[`${prefix}_ANTHROPIC_API_KEY`] ?? process.env.ANTHROPIC_API_KEY,
      process.env[`${prefix}_MODEL`] ?? process.env.ANTHROPIC_MODEL
    );
  }
  if (provider === "openai" && (process.env[`${prefix}_OPENAI_API_KEY`] || process.env.OPENAI_API_KEY)) {
    return new OpenAIProvider(
      process.env[`${prefix}_OPENAI_API_KEY`] ?? process.env.OPENAI_API_KEY,
      process.env[`${prefix}_MODEL`] ?? process.env.OPENAI_MODEL
    );
  }
  return null;
}
