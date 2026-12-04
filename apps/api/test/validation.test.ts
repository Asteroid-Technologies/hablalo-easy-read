import { buildPrompt, MAX_CHARS } from "@hablalo/easy-read";
import { describe, expect, it } from "vitest";
import { MAX_BODY_BYTES } from "../src/app.js";
import {
  createTestEnv,
  expectError,
  postJson,
  postRaw,
  SCHOOL_TEXT,
  sentAiInput,
} from "./fixtures/api.js";

describe("request validation", () => {
  it("defaults lang to es and level to easy", async () => {
    const { env, ai } = createTestEnv();
    const response = await postJson(env, { text: SCHOOL_TEXT });
    expect(response.status).toBe(200);
    const { input } = sentAiInput(ai);
    expect(input.messages[0]?.content).toBe(buildPrompt("es", "easy"));
  });

  it.each([
    { lang: "fr" },
    { lang: "ES" },
    { level: "hard" },
    { level: "simple" },
    { lang: 1 },
    { level: null },
  ])("rejects an invalid lang/level %j with invalid_request", async (extra) => {
    const { env, ai } = createTestEnv();
    await expectError(await postJson(env, { text: SCHOOL_TEXT, ...extra }), "invalid_request");
    expect(ai).not.toHaveBeenCalled();
  });

  it.each([{ text: "" }, { text: "   \n\t" }, { text: 42 }, { text: null }, {}, { lang: "es" }])(
    "rejects %j with empty_text",
    async (body) => {
      const { env, ai } = createTestEnv();
      await expectError(await postJson(env, body), "empty_text");
      expect(ai).not.toHaveBeenCalled();
    },
  );

  it.each(['{"text": "hola"', "not json", "", "{'text':'hola'}"])(
    "rejects broken JSON %j with invalid_json",
    async (raw) => {
      const { env, ai } = createTestEnv();
      await expectError(await postRaw(env, raw), "invalid_json");
      expect(ai).not.toHaveBeenCalled();
    },
  );

  it.each([[], ["hola"], null, "hola", 42, true])(
    "rejects a JSON body that is not an object (%j) with invalid_request",
    async (body) => {
      const { env } = createTestEnv();
      await expectError(await postJson(env, body), "invalid_request");
    },
  );

  it("rejects bodies over 64 KB with 413 payload_too_large", async () => {
    const { env, ai } = createTestEnv();
    const body = JSON.stringify({ text: "a".repeat(MAX_BODY_BYTES) });
    await expectError(await postRaw(env, body), "payload_too_large");
    expect(ai).not.toHaveBeenCalled();
  });

  it("rejects streamed bodies over 64 KB without Content-Length", async () => {
    const { env } = createTestEnv();
    const bytes = new TextEncoder().encode(JSON.stringify({ text: "a".repeat(MAX_BODY_BYTES) }));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    });
    const { createApp } = await import("../src/app.js");
    const request = new Request("https://api.example.test/api/simplify", {
      method: "POST",
      body: stream,
      headers: { "Content-Type": "application/json" },
    });
    await expectError(await createApp().fetch(request, env), "payload_too_large");
  });

  it("trims and truncates the text to MAX_CHARS before calling the AI", async () => {
    const { env, ai } = createTestEnv();
    const text = `   ${"b".repeat(MAX_CHARS + 1000)}   `;
    const response = await postJson(env, { text, lang: "en", level: "very" });
    expect(response.status).toBe(200);
    const { input } = sentAiInput(ai);
    expect(input.messages[1]?.content).toBe("b".repeat(MAX_CHARS));
    expect(input.messages[1]?.content).toHaveLength(6000);
  });
});
