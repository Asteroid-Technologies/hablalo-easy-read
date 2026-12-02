import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors, originGuard } from "./cors.js";
import type { AppEnv } from "./env.js";
import { errorResponse } from "./errors.js";
import { rateLimit } from "./rate-limit.js";
import { simplifyHandler } from "./simplify.js";

export const SIMPLIFY_PATH = "/api/simplify";
export const MAX_BODY_BYTES = 64 * 1024;

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use("*", cors);
  app.post(
    SIMPLIFY_PATH,
    originGuard,
    rateLimit,
    bodyLimit({ maxSize: MAX_BODY_BYTES, onError: () => errorResponse("payload_too_large") }),
    simplifyHandler,
  );
  app.all(SIMPLIFY_PATH, () => errorResponse("method_not_allowed"));
  app.notFound(() => errorResponse("not_found"));
  app.onError(() => errorResponse("ai_error"));
  return app;
}
