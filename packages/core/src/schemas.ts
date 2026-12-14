import { z } from "zod";

export const LangSchema = z.enum(["es", "pt", "en"]);
export const LevelSchema = z.enum(["easy", "very"]);

export const SimplifyRequestSchema = z.object({
  text: z.string().trim().min(1),
  lang: LangSchema.default("es"),
  level: LevelSchema.default("easy"),
});

export const LineSchema = z.object({
  text: z.string().min(1),
  keywords: z.array(z.string()).max(2),
  backups: z.array(z.string()).max(2).optional(),
});

export const SimplifyResponseSchema = z.object({
  lines: z.array(LineSchema),
});

export const ErrorCodeSchema = z.enum([
  "not_found",
  "method_not_allowed",
  "origin_not_allowed",
  "invalid_json",
  "empty_text",
  "empty_result",
  "quota_exceeded",
  "ai_error",
  "invalid_request",
  "payload_too_large",
  "rate_limited",
]);

export const ErrorResponseSchema = z.object({
  error: ErrorCodeSchema,
});

export type Lang = z.infer<typeof LangSchema>;
export type Level = z.infer<typeof LevelSchema>;
export type SimplifyRequestInput = z.input<typeof SimplifyRequestSchema>;
export type SimplifyRequest = z.infer<typeof SimplifyRequestSchema>;
export type Line = z.infer<typeof LineSchema>;
export type SimplifyResponse = z.infer<typeof SimplifyResponseSchema>;
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export const ERROR_STATUS = {
  not_found: 404,
  method_not_allowed: 405,
  origin_not_allowed: 403,
  invalid_json: 400,
  empty_text: 400,
  empty_result: 502,
  quota_exceeded: 429,
  ai_error: 502,
  invalid_request: 400,
  payload_too_large: 413,
  rate_limited: 429,
} as const satisfies Record<ErrorCode, number>;
