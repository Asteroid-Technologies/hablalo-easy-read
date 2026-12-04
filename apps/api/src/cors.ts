import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "./env.js";
import { errorResponse } from "./errors.js";

const WILDCARD = "*";

const BASE_CORS_HEADERS = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
} as const;

export function parseAllowedOrigins(value: string | undefined): string[] {
  const raw = value?.trim() ? value : WILDCARD;
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function resolveAllowedOrigin(request: Request, allowedOrigins: string): string | null {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = parseAllowedOrigins(allowedOrigins);
  const self = new URL(request.url).origin;
  if (allowed.includes(WILDCARD)) return WILDCARD;
  if (allowed.includes(origin) || origin === self) return origin || self;
  return null;
}

export function corsHeaders(request: Request, allowedOrigins: string): Record<string, string> {
  const allowOrigin = resolveAllowedOrigin(request, allowedOrigins);
  if (allowOrigin === null) return { ...BASE_CORS_HEADERS };
  return { ...BASE_CORS_HEADERS, "Access-Control-Allow-Origin": allowOrigin };
}

export const cors: MiddlewareHandler<AppEnv> = async (c, next) => {
  const headers = corsHeaders(c.req.raw, c.env.ALLOWED_ORIGINS ?? "");
  if (c.req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  await next();
  for (const [name, value] of Object.entries(headers)) c.res.headers.set(name, value);
};

export const originGuard: MiddlewareHandler<AppEnv> = async (c, next) => {
  const hasOrigin = Boolean(c.req.header("Origin"));
  if (hasOrigin && resolveAllowedOrigin(c.req.raw, c.env.ALLOWED_ORIGINS ?? "") === null) {
    return errorResponse("origin_not_allowed");
  }
  await next();
};
