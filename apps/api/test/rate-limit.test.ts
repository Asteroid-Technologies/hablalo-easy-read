import { env as workerEnv } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createApp, MAX_BODY_BYTES } from "../src/app.js";
import { rateLimitKey } from "../src/rate-limit.js";
import {
  createTestEnv,
  expectError,
  fakeLimiter,
  postJson,
  postRaw,
  SCHOOL_TEXT,
} from "./fixtures/api.js";

const CLIENT_IP = "203.0.113.7";

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

describe("rate limiting", () => {
  it("answers 429 rate_limited without calling the AI", async () => {
    const { env, ai } = createTestEnv({ limiter: fakeLimiter(false) });
    await expectError(await postJson(env, { text: SCHOOL_TEXT }), "rate_limited");
    expect(ai).not.toHaveBeenCalled();
  });

  it("limits before reading the body", async () => {
    const { env } = createTestEnv({ limiter: fakeLimiter(false) });
    await expectError(await postRaw(env, "{broken"), "rate_limited");
  });

  it("uses the SHA-256 of CF-Connecting-IP as key, never the IP", async () => {
    const { env, limiter } = createTestEnv();
    const response = await postJson(env, { text: SCHOOL_TEXT }, { "CF-Connecting-IP": CLIENT_IP });
    const [options] = limiter.mock.calls[0] ?? [];
    expect(options?.key).toBe(await sha256Hex(CLIENT_IP));
    expect(options?.key).toMatch(/^[0-9a-f]{64}$/);
    expect(options?.key).not.toContain(CLIENT_IP);
    expect(await response.text()).not.toContain(CLIENT_IP);
    expect([...response.headers.values()].join(" ")).not.toContain(CLIENT_IP);
  });

  it("falls back to the hash of 'local' when the IP header is missing", async () => {
    const key = await rateLimitKey(new Request("https://api.example.test/api/simplify"));
    expect(key).toBe(await sha256Hex("local"));
  });

  it("the configured binding allows 20 requests per key and then blocks", async () => {
    const key = await sha256Hex(`binding-test-${String(Date.now())}`);
    const outcomes: boolean[] = [];
    for (let attempt = 0; attempt < 21; attempt += 1) {
      outcomes.push((await workerEnv.RATE_LIMITER.limit({ key })).success);
    }
    expect(outcomes.slice(0, 20).every(Boolean)).toBe(true);
    expect(outcomes[20]).toBe(false);
  });
});

function trackedRequest() {
  const state = { pulls: 0 };
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        state.pulls += 1;
        controller.enqueue(new TextEncoder().encode(JSON.stringify({ text: SCHOOL_TEXT })));
        controller.close();
      },
    },
    { highWaterMark: 0 },
  );
  const request = new Request("https://api.example.test/api/simplify", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json" },
  });
  return { request, state };
}

describe("rate limiting order", () => {
  it("never pulls the request body when the client is rate limited", async () => {
    const { env, ai } = createTestEnv({ limiter: fakeLimiter(false) });
    const { request, state } = trackedRequest();
    await expectError(await createApp().fetch(request, env), "rate_limited");
    expect(state.pulls).toBe(0);
    expect(ai).not.toHaveBeenCalled();
  });

  it("does pull the body once the client is allowed (control)", async () => {
    const { env } = createTestEnv();
    const { request, state } = trackedRequest();
    expect((await createApp().fetch(request, env)).status).toBe(200);
    expect(state.pulls).toBeGreaterThan(0);
  });

  it("answers 429 before 413 for an oversized body from a limited client", async () => {
    const { env } = createTestEnv({ limiter: fakeLimiter(false) });
    const oversized = JSON.stringify({ text: "a".repeat(MAX_BODY_BYTES * 2) });
    await expectError(await postRaw(env, oversized), "rate_limited");
  });

  it("calls the limiter once per request with the hashed key only", async () => {
    const { env, limiter } = createTestEnv();
    await postJson(env, { text: SCHOOL_TEXT }, { "CF-Connecting-IP": "2001:db8::1" });
    expect(limiter).toHaveBeenCalledTimes(1);
    expect(limiter.mock.calls[0]?.[0]).toEqual({ key: await sha256Hex("2001:db8::1") });
  });
});
