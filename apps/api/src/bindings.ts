import type { AiChatInput, AiRunner, Bindings } from "./env.js";

export function createWorkersAiRunner(ai: Ai): AiRunner {
  return {
    run: (model: string, input: AiChatInput) => ai.run(model, { ...input }),
  };
}

export function toBindings(env: Env): Bindings {
  return {
    AI: createWorkersAiRunner(env.AI),
    RATE_LIMITER: env.RATE_LIMITER,
    MODEL: env.MODEL,
    ALLOWED_ORIGINS: env.ALLOWED_ORIGINS,
  };
}
