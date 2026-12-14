import { buildPrompt, LEVELS, SimplifyResponseSchema } from "@hablalo/easy-read";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_MODEL,
  JSON_SCHEMA_MODELS,
  LINES_JSON_SCHEMA,
  MAX_TOKENS,
  supportsThinkingToggle,
  TEMPERATURE,
  THINKING_TOGGLE_MODELS,
} from "../src/simplify.js";
import {
  createTestEnv,
  expectJsonHeaders,
  fakeAi,
  postJson,
  SCHOOL_TEXT,
  sentAiInput,
} from "./fixtures/api.js";
import {
  LANG_CODES,
  LEVEL_CODES,
  manualLines,
  overflowLines,
  REAL_FORMATS,
} from "./fixtures/core.js";
import type { ExampleLine } from "./fixtures/core.js";

function expectedLines(lines: readonly ExampleLine[]) {
  return lines.map((line) => ({
    text: line.text,
    keywords: line.keywords.map((keyword) => keyword.toLowerCase().replace(":", "")),
  }));
}

describe.each(LANG_CODES.flatMap((lang) => LEVEL_CODES.map((level) => ({ lang, level }))))(
  "simplify $lang/$level",
  ({ lang, level }) => {
    const source = manualLines("vaccines", lang, level);
    const payload = { lines: source };

    it("returns the parsed lines and sends the exact prompt", async () => {
      const { env, ai } = createTestEnv({ ai: fakeAi(REAL_FORMATS.responseString(payload)) });
      const response = await postJson(env, { text: SCHOOL_TEXT, lang, level });
      expect(response.status).toBe(200);
      expectJsonHeaders(response);
      const body = SimplifyResponseSchema.parse(await response.json());
      expect(body).toEqual({ lines: expectedLines(source) });
      const { input } = sentAiInput(ai);
      expect(input).toEqual({
        messages: [
          { role: "system", content: buildPrompt(lang, level) },
          { role: "user", content: SCHOOL_TEXT },
        ],
        max_tokens: 1200,
        temperature: 0.2,
        response_format: { type: "json_schema", json_schema: LINES_JSON_SCHEMA },
        chat_template_kwargs: { enable_thinking: false },
      });
    });

    it(`cuts long outputs at ${String(LEVELS[level].lines)} lines`, async () => {
      const { env } = createTestEnv({ ai: fakeAi(overflowLines(payload)) });
      const response = await postJson(env, { text: SCHOOL_TEXT, lang, level });
      const body = SimplifyResponseSchema.parse(await response.json());
      expect(body.lines).toHaveLength(LEVELS[level].lines);
    });
  },
);

describe("AI call", () => {
  it.each([undefined, "", "   "])("uses the default model when MODEL is %j", async (model) => {
    const { env, ai } = createTestEnv(model === undefined ? {} : { model });
    await postJson(env, { text: SCHOOL_TEXT });
    expect(sentAiInput(ai).model).toBe(DEFAULT_MODEL);
    expect(DEFAULT_MODEL).toBe("@cf/google/gemma-4-26b-a4b-it");
  });

  it("uses MODEL when it is set", async () => {
    const { env, ai } = createTestEnv({ model: "@cf/meta/other-model" });
    await postJson(env, { text: SCHOOL_TEXT });
    expect(sentAiInput(ai).model).toBe("@cf/meta/other-model");
  });

  it("sends max_tokens 1200 and temperature 0.2", async () => {
    const { env, ai } = createTestEnv();
    await postJson(env, { text: SCHOOL_TEXT });
    expect(MAX_TOKENS).toBe(1200);
    expect(TEMPERATURE).toBe(0.2);
    expect(sentAiInput(ai).input).toMatchObject({ max_tokens: 1200, temperature: 0.2 });
  });

  it.each([undefined, "", "   "])(
    "disables thinking for the default model when MODEL is %j",
    async (model) => {
      const { env, ai } = createTestEnv(model === undefined ? {} : { model });
      await postJson(env, { text: SCHOOL_TEXT });
      expect(sentAiInput(ai).input).toEqual({
        messages: [
          { role: "system", content: buildPrompt("es", "easy") },
          { role: "user", content: SCHOOL_TEXT },
        ],
        max_tokens: 1200,
        temperature: 0.2,
        response_format: { type: "json_schema", json_schema: LINES_JSON_SCHEMA },
        chat_template_kwargs: { enable_thinking: false },
      });
    },
  );

  it.each(["@cf/google/gemma-4-26b-a4b-it", "@cf/qwen/qwen3.8-27b"])(
    "disables thinking for allowlisted model %s",
    async (model) => {
      const { env, ai } = createTestEnv({ model });
      await postJson(env, { text: SCHOOL_TEXT });
      const { input } = sentAiInput(ai);
      expect(input.chat_template_kwargs?.enable_thinking).toBe(false);
    },
  );

  it.each([
    "@cf/meta/other-model",
    "@cf/mistralai/mistral-small-3.1-24b-instruct",
    "@cf/qwen/qwen3.8-27b-external",
    "@cf/google/gemma-4",
    "@CF/QWEN/QWEN3.8-27B",
  ])("omits chat_template_kwargs for model %s", async (model) => {
    const { env, ai } = createTestEnv({ model });
    await postJson(env, { text: SCHOOL_TEXT });
    expect(Object.keys(sentAiInput(ai).input)).not.toContain("chat_template_kwargs");
  });

  it("asks the default model for JSON that matches the lines schema", async () => {
    const { env, ai } = createTestEnv();
    await postJson(env, { text: SCHOOL_TEXT });
    expect(sentAiInput(ai).input.response_format).toEqual({
      type: "json_schema",
      json_schema: LINES_JSON_SCHEMA,
    });
    expect(JSON_SCHEMA_MODELS).toEqual(["@cf/google/gemma-4-26b-a4b-it"]);
  });

  it.each(["@cf/meta/other-model", "@cf/qwen/qwen3.8-27b"])(
    "omits response_format for model %s",
    async (model) => {
      const { env, ai } = createTestEnv({ model });
      await postJson(env, { text: SCHOOL_TEXT });
      expect(Object.keys(sentAiInput(ai).input)).not.toContain("response_format");
    },
  );

  it("keeps the allowlist to exact model ids", () => {
    expect(THINKING_TOGGLE_MODELS).toEqual([
      "@cf/google/gemma-4-26b-a4b-it",
      "@cf/qwen/qwen3.8-27b",
    ]);
    expect(supportsThinkingToggle(DEFAULT_MODEL)).toBe(true);
    expect(supportsThinkingToggle("@cf/qwen/qwen3.8-27b")).toBe(true);
    expect(supportsThinkingToggle("@cf/qwen/qwen3.8")).toBe(false);
    expect(supportsThinkingToggle("")).toBe(false);
  });

  it.each(["responseString", "responseObject", "openAiChoices", "surroundingText"] as const)(
    "reads the %s output format",
    async (format) => {
      const payload = { lines: manualLines("school", "en", "easy") };
      const { env } = createTestEnv({ ai: fakeAi(REAL_FORMATS[format](payload)) });
      const response = await postJson(env, { text: SCHOOL_TEXT, lang: "en" });
      expect(response.status).toBe(200);
      expect(SimplifyResponseSchema.parse(await response.json())).toEqual({
        lines: expectedLines(payload.lines),
      });
    },
  );
});
