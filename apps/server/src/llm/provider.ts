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
