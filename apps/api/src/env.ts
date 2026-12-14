export interface ChatMessage {
  readonly role: "system" | "user";
  readonly content: string;
}

export interface AiChatInput {
  readonly messages: readonly ChatMessage[];
  readonly max_tokens: number;
  readonly temperature: number;
  readonly chat_template_kwargs?: { readonly enable_thinking: boolean };
  readonly response_format?: { readonly type: "json_schema"; readonly json_schema: object };
}

export interface AiRunner {
  run(model: string, input: AiChatInput): Promise<unknown>;
}

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Bindings {
  readonly AI: AiRunner;
  readonly RATE_LIMITER: RateLimiter;
  readonly MODEL?: string;
  readonly ALLOWED_ORIGINS?: string;
}

export interface AppEnv {
  Bindings: Bindings;
}
