import { ErrorResponseSchema, ERROR_STATUS } from "@hablalo/easy-read";
import type { ErrorCode } from "@hablalo/easy-read";
import { expect, vi } from "vitest";
import { createApp } from "../../src/app.js";
import type { AiRunner, Bindings, RateLimiter } from "../../src/env.js";

export const API_ORIGIN = "https://api.example.test";
export const SIMPLIFY_URL = `${API_ORIGIN}/api/simplify`;
export const SCHOOL_TEXT =
  "La escuela permanecerá cerrada el lunes debido a trabajos programados de mantenimiento del edificio.";
export const DEFAULT_AI_OUTPUT = {
  response: '{"lines":[{"text":"No hay escuela el lunes.","keywords":["escuela","lunes"]}]}',
};

export function fakeAi(output: unknown = DEFAULT_AI_OUTPUT) {
  return vi.fn<AiRunner["run"]>(() => Promise.resolve(output));
}

export function failingAi(error: unknown) {
  // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- tests also cover non-Error rejections from the AI binding
  return vi.fn<AiRunner["run"]>(() => Promise.reject(error));
}

export function fakeLimiter(success = true) {
  return vi.fn<RateLimiter["limit"]>(() => Promise.resolve({ success }));
}

export interface TestEnvOptions {
  readonly ai?: ReturnType<typeof fakeAi>;
  readonly limiter?: ReturnType<typeof fakeLimiter>;
  readonly model?: string;
  readonly allowedOrigins?: string;
}

export function createTestEnv(options: TestEnvOptions = {}) {
  const ai = options.ai ?? fakeAi();
  const limiter = options.limiter ?? fakeLimiter();
  const env: Bindings = {
    AI: { run: ai },
    RATE_LIMITER: { limit: limiter },
    ...(options.model === undefined ? {} : { MODEL: options.model }),
    ...(options.allowedOrigins === undefined ? {} : { ALLOWED_ORIGINS: options.allowedOrigins }),
  };
  return { env, ai, limiter };
}

export function callApi(env: Bindings, init: RequestInit = {}, url = SIMPLIFY_URL) {
  return createApp().fetch(new Request(url, init), env);
}

export function postJson(env: Bindings, body: unknown, headers: Record<string, string> = {}) {
  return callApi(env, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

export function postRaw(env: Bindings, body: string, headers: Record<string, string> = {}) {
  return callApi(env, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

export async function expectError(response: Response, code: ErrorCode): Promise<void> {
  expect(response.status).toBe(ERROR_STATUS[code]);
  expect(ErrorResponseSchema.parse(await response.json())).toEqual({ error: code });
  expectJsonHeaders(response);
}

export function expectJsonHeaders(response: Response): void {
  expect(response.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
}

export function sentAiInput(ai: ReturnType<typeof fakeAi>) {
  const call = ai.mock.calls[0];
  if (!call) throw new Error("AI was not called");
  const [model, input] = call;
  return { model, input };
}
