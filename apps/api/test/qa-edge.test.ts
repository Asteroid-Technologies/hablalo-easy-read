import { MAX_CHARS } from "@hablalo/easy-read";
import { describe, expect, it } from "vitest";
import {
  createTestEnv,
  expectError,
  failingAi,
  postJson,
  SCHOOL_TEXT,
  sentAiInput,
} from "./fixtures/api.js";

const ALLOWED = "https://allowed.example";
const BODY = { text: SCHOOL_TEXT };

describe("origin guard edge cases", () => {
  it.each([
    "null",
    "https://allowed.example/",
    "HTTPS://ALLOWED.EXAMPLE",
    "http://allowed.example",
  ])("rejects Origin %j with 403 when it is not literally allow-listed", async (origin) => {
    const { env, ai, limiter } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY, { Origin: origin });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    await expectError(response, "origin_not_allowed");
    expect(ai).not.toHaveBeenCalled();
    expect(limiter).not.toHaveBeenCalled();
  });

  it("accepts any Origin when the list contains * among other entries", async () => {
    const { env } = createTestEnv({ allowedOrigins: `${ALLOWED}, *` });
    const response = await postJson(env, BODY, { Origin: "https://anything.example" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  it("keeps the allowed Origin on AI error responses so the web can fall back", async () => {
    const { env } = createTestEnv({
      allowedOrigins: ALLOWED,
      ai: failingAi(new Error("4006: daily allocation")),
    });
    const response = await postJson(env, BODY, { Origin: ALLOWED });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(ALLOWED);
    await expectError(response, "quota_exceeded");
  });
});

describe("rate limit key without CF-Connecting-IP", () => {
  it("shares a single bucket for every request lacking the header", async () => {
    const { env, limiter } = createTestEnv();
    await postJson(env, BODY);
    await postJson(env, BODY, { "X-Forwarded-For": "198.51.100.1" });
    const [first, second] = limiter.mock.calls.map(([options]) => options.key);
    expect(first).toBe(second);
  });

  it("does not trust X-Forwarded-For or X-Real-IP as client identity", async () => {
    const { env, limiter } = createTestEnv();
    await postJson(env, BODY, { "X-Forwarded-For": "198.51.100.1" });
    await postJson(env, BODY, { "X-Real-IP": "198.51.100.2" });
    const [first, second] = limiter.mock.calls.map(([options]) => options.key);
    expect(first).toBe(second);
  });
});

describe("text length boundary", () => {
  it("sends a text of exactly MAX_CHARS untouched", async () => {
    const { env, ai } = createTestEnv();
    const text = "c".repeat(MAX_CHARS);
    expect((await postJson(env, { text })).status).toBe(200);
    expect(sentAiInput(ai).input.messages[1]?.content).toBe(text);
  });

  it("truncates MAX_CHARS + 1 to MAX_CHARS instead of rejecting", async () => {
    const { env, ai } = createTestEnv();
    expect((await postJson(env, { text: "d".repeat(MAX_CHARS + 1) })).status).toBe(200);
    expect(sentAiInput(ai).input.messages[1]?.content).toHaveLength(MAX_CHARS);
  });
});

describe("emoji at the MAX_CHARS border", () => {
  it("sends a well-formed text to the AI when an emoji straddles the cut", async () => {
    const { env, ai } = createTestEnv();
    const text = `${"a".repeat(MAX_CHARS - 1)}😀 tail`;
    expect((await postJson(env, { text })).status).toBe(200);
    const sent = sentAiInput(ai).input.messages[1]?.content ?? "";
    expect(sent).toBe("a".repeat(MAX_CHARS - 1));
    expect(() => encodeURIComponent(sent)).not.toThrow();
  });

  it("keeps an emoji that ends exactly at MAX_CHARS", async () => {
    const { env, ai } = createTestEnv();
    const text = `${"a".repeat(MAX_CHARS - 2)}😀b`;
    expect((await postJson(env, { text })).status).toBe(200);
    const sent = sentAiInput(ai).input.messages[1]?.content ?? "";
    expect(sent).toBe(`${"a".repeat(MAX_CHARS - 2)}😀`);
    expect(sent).toHaveLength(MAX_CHARS);
  });
});

describe("quota classification does not over-match", () => {
  it.each([
    "5021: The input exceeded the context window limit",
    "3040: Capacity temporarily exceeded",
    "Rate limit exceeded for model",
  ])("maps %j to 502 ai_error", async (message) => {
    const { env } = createTestEnv({ ai: failingAi(new Error(message)) });
    await expectError(await postJson(env, BODY), "ai_error");
  });
});
