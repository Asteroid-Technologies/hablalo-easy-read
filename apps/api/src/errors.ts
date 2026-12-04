import { ERROR_STATUS } from "@hablalo/easy-read";
import type { ErrorCode, ErrorResponse } from "@hablalo/easy-read";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

const QUOTA_PATTERN = /4006|daily|neurons|quota/i;

export function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export function errorResponse(code: ErrorCode): Response {
  const body: ErrorResponse = { error: code };
  return jsonResponse(body, ERROR_STATUS[code]);
}

function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (typeof error !== "object" || error === null || !("message" in error)) return "";
  return typeof error.message === "string" ? error.message : "";
}

export function classifyAiError(error: unknown): ErrorCode {
  return QUOTA_PATTERN.test(errorMessage(error)) ? "quota_exceeded" : "ai_error";
}
