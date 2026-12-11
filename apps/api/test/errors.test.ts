import { describe, expect, it } from "vitest";
import {
  API_ORIGIN,
  callApi,
  createTestEnv,
  expectError,
  failingAi,
  fakeAi,
  postJson,
  SCHOOL_TEXT,
} from "./fixtures/api.js";

const BODY = { text: SCHOOL_TEXT };

describe("routing errors", () => {
  it.each(["/", "/api", "/api/simplify/", "/api/other", "/index.html"])(
    "answers 404 not_found for %s",
    async (path) => {
      const { env } = createTestEnv();
      await expectError(
        await callApi(env, { method: "POST" }, `${API_ORIGIN}${path}`),
        "not_found",
      );
    },
  );

  it.each(["GET", "PUT", "PATCH", "DELETE"])(
    "answers 405 method_not_allowed for %s",
    async (method) => {
      const { env, ai } = createTestEnv();
      await expectError(await callApi(env, { method }), "method_not_allowed");
      expect(ai).not.toHaveBeenCalled();
    },
  );
});

describe("AI errors", () => {
  it.each([
    new Error("AiError: 4006: you have used up your daily free allocation"),
    new Error("Daily limit reached"),
    new Error("Not enough NEURONS left"),
    new Error("Quota exceeded"),
    new Error("4006: you have used up your daily free allocation of 10,000 neurons"),
    "4006",
    { message: "daily allocation exhausted" },
  ])("maps quota error %j to 429 quota_exceeded", async (error) => {
    const { env } = createTestEnv({ ai: failingAi(error) });
    await expectError(await postJson(env, BODY), "quota_exceeded");
  });

  it.each([
    new Error("Model unavailable"),
    new TypeError("boom"),
    null,
    42,
    { code: 500 },
    new Error("Rate LIMIT for model"),
    new Error("5021: The input exceeded the context window limit"),
    new Error("3036: Account limited"),
    new Error("max_tokens limit exceeded"),
  ])("maps other AI errors (%j) to 502 ai_error", async (error) => {
    const { env } = createTestEnv({ ai: failingAi(error) });
    await expectError(await postJson(env, BODY), "ai_error");
  });

  it("never returns the AI error message", async () => {
    const { env } = createTestEnv({ ai: failingAi(new Error("secret internal detail")) });
    const response = await postJson(env, BODY);
    expect(await response.text()).not.toContain("secret internal detail");
  });

  it.each([
    "",
    { response: "" },
    { response: "   " },
    { response: '{"lines":[{"text":"Hola."' },
    { response: '{"lines":[]}' },
    { choices: [] },
    null,
  ])("maps empty or broken output %j to 502 empty_result", async (output) => {
    const { env } = createTestEnv({ ai: fakeAi(output) });
    await expectError(await postJson(env, BODY), "empty_result");
  });

  it("maps unexpected failures to 502 ai_error through the global handler", async () => {
    const { env } = createTestEnv();
    const brokenEnv = {
      ...env,
      RATE_LIMITER: { limit: () => Promise.reject(new Error("binding down")) },
    };
    const response = await postJson(brokenEnv, BODY, { Origin: API_ORIGIN });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(API_ORIGIN);
    await expectError(response, "ai_error");
  });
});
