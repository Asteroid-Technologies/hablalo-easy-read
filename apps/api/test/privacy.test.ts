import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import {
  callApi,
  createTestEnv,
  failingAi,
  fakeAi,
  fakeLimiter,
  postJson,
  postRaw,
} from "./fixtures/api.js";

const SENTINEL = "SENTINEL-private-text-7f3a";

const CONSOLE_METHODS = [
  "log",
  "info",
  "warn",
  "error",
  "debug",
  "trace",
  "dir",
  "table",
  "group",
  "groupCollapsed",
] as const;

let spies: MockInstance[] = [];

beforeEach(() => {
  spies = CONSOLE_METHODS.map((method) =>
    vi.spyOn(console, method).mockImplementation(() => undefined),
  );
});

afterEach(() => {
  for (const spy of spies) expect(spy).not.toHaveBeenCalled();
});

describe("privacy", () => {
  it("does not log on success", async () => {
    const { env } = createTestEnv();
    expect((await postJson(env, { text: SENTINEL })).status).toBe(200);
  });

  it.each([new Error(`quota ${SENTINEL}`), new Error(`model failed for ${SENTINEL}`), SENTINEL])(
    "does not log nor return the text or error on AI failure (%#)",
    async (error) => {
      const { env } = createTestEnv({ ai: failingAi(error) });
      const response = await postJson(env, { text: SENTINEL });
      expect(await response.text()).not.toContain(SENTINEL);
    },
  );

  it.each([
    { text: SENTINEL, lang: "fr" },
    { text: SENTINEL, level: "hard" },
  ])("does not log nor echo the text on validation errors (%j)", async (body) => {
    const { env } = createTestEnv();
    const response = await postJson(env, body);
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain(SENTINEL);
  });

  it("does not echo broken JSON", async () => {
    const { env } = createTestEnv();
    const response = await postRaw(env, `{"text":"${SENTINEL}"`);
    expect(await response.text()).not.toContain(SENTINEL);
  });

  it("does not log on empty results, rate limiting or routing errors", async () => {
    const empty = createTestEnv({ ai: fakeAi({ response: "" }) });
    expect(await (await postJson(empty.env, { text: SENTINEL })).text()).not.toContain(SENTINEL);
    const limited = createTestEnv({ limiter: fakeLimiter(false) });
    expect(await (await postJson(limited.env, { text: SENTINEL })).text()).not.toContain(SENTINEL);
    const routing = createTestEnv();
    expect((await callApi(routing.env, { method: "GET" })).status).toBe(405);
  });
});
