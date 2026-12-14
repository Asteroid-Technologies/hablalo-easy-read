import {
  buildPrompt,
  LEVELS,
  parseLines,
  readAiText,
  SimplifyRequestSchema,
  truncateText,
} from "@hablalo/easy-read";
import type { ErrorCode, Lang, Level, SimplifyResponse } from "@hablalo/easy-read";
import type { Handler } from "hono";
import type { AiChatInput, AiRunner, AppEnv } from "./env.js";
import { classifyAiError, errorResponse, jsonResponse } from "./errors.js";

export const DEFAULT_MODEL = "@cf/google/gemma-4-26b-a4b-it";
export const MAX_TOKENS = 1200;
export const TEMPERATURE = 0.2;
export const THINKING_TOGGLE_MODELS: readonly string[] = [
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/qwen/qwen3.8-27b",
];
export const JSON_SCHEMA_MODELS: readonly string[] = ["@cf/google/gemma-4-26b-a4b-it"];

export const LINES_JSON_SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          keywords: { type: "array", items: { type: "string" } },
          backups: { type: "array", items: { type: "string" } },
        },
        required: ["text", "keywords"],
      },
    },
  },
  required: ["lines"],
} as const;

interface ValidRequest {
  readonly text: string;
  readonly lang: Lang;
  readonly level: Level;
}

type Validation = { ok: true; request: ValidRequest } | { ok: false; error: ErrorCode };

type ParsedBody = { ok: true; body: unknown } | { ok: false };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(body: Record<string, unknown>): boolean {
  return typeof body.text === "string" && body.text.trim() !== "";
}

export function validateBody(body: unknown): Validation {
  if (!isPlainObject(body)) return { ok: false, error: "invalid_request" };
  if (!hasText(body)) return { ok: false, error: "empty_text" };
  const parsed = SimplifyRequestSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: "invalid_request" };
  const { text, lang, level } = parsed.data;
  return { ok: true, request: { text: truncateText(text), lang, level } };
}

export function resolveModel(model: string | undefined): string {
  return model?.trim() ? model : DEFAULT_MODEL;
}

export function supportsThinkingToggle(model: string): boolean {
  return THINKING_TOGGLE_MODELS.includes(model);
}

export function supportsJsonSchema(model: string): boolean {
  return JSON_SCHEMA_MODELS.includes(model);
}

function withJsonSchema(input: AiChatInput, model: string): AiChatInput {
  if (!supportsJsonSchema(model)) return input;
  return { ...input, response_format: { type: "json_schema", json_schema: LINES_JSON_SCHEMA } };
}

export function buildAiInput({ text, lang, level }: ValidRequest, model: string): AiChatInput {
  const input: AiChatInput = {
    messages: [
      { role: "system", content: buildPrompt(lang, level) },
      { role: "user", content: text },
    ],
    max_tokens: MAX_TOKENS,
    temperature: TEMPERATURE,
  };
  const structured = withJsonSchema(input, model);
  if (!supportsThinkingToggle(model)) return structured;
  return { ...structured, chat_template_kwargs: { enable_thinking: false } };
}

async function readBody(request: Request): Promise<ParsedBody> {
  try {
    const body: unknown = await request.json();
    return { ok: true, body };
  } catch {
    return { ok: false };
  }
}

async function runSimplification(ai: AiRunner, model: string, request: ValidRequest) {
  try {
    const output = await ai.run(model, buildAiInput(request, model));
    const lines = parseLines(readAiText(output), LEVELS[request.level].lines);
    if (!lines.length) return errorResponse("empty_result");
    const response: SimplifyResponse = { lines };
    return jsonResponse(response, 200);
  } catch (error) {
    return errorResponse(classifyAiError(error));
  }
}

export const simplifyHandler: Handler<AppEnv> = async (c) => {
  const parsed = await readBody(c.req.raw);
  if (!parsed.ok) return errorResponse("invalid_json");
  const validation = validateBody(parsed.body);
  if (!validation.ok) return errorResponse(validation.error);
  return runSimplification(c.env.AI, resolveModel(c.env.MODEL), validation.request);
};
