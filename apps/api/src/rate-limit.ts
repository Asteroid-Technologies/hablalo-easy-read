import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "./env.js";
import { errorResponse } from "./errors.js";

const CLIENT_IP_HEADER = "CF-Connecting-IP";
const LOCAL_CLIENT = "local";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function rateLimitKey(request: Request): Promise<string> {
  const client = request.headers.get(CLIENT_IP_HEADER) ?? LOCAL_CLIENT;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(client));
  return toHex(digest);
}

export const rateLimit: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { success } = await c.env.RATE_LIMITER.limit({ key: await rateLimitKey(c.req.raw) });
  if (!success) return errorResponse("rate_limited");
  await next();
};
