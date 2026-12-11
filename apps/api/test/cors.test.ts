import { describe, expect, it } from "vitest";
import {
  API_ORIGIN,
  callApi,
  createTestEnv,
  expectError,
  postJson,
  SCHOOL_TEXT,
} from "./fixtures/api.js";

const BODY = { text: SCHOOL_TEXT };
const ALLOWED = "https://allowed.example, https://other.example";

function expectBaseCors(response: Response): void {
  expect(response.headers.get("Vary")).toBe("Origin");
  expect(response.headers.get("Access-Control-Allow-Methods")).toBe("POST, OPTIONS");
  expect(response.headers.get("Access-Control-Allow-Headers")).toBe("Content-Type");
  expect(response.headers.get("Access-Control-Max-Age")).toBe("86400");
}

describe("CORS", () => {
  it("answers * when ALLOWED_ORIGINS is *", async () => {
    const { env } = createTestEnv({ allowedOrigins: "*" });
    const response = await postJson(env, BODY, { Origin: "https://anywhere.example" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expectBaseCors(response);
  });

  it.each([undefined, "", "   "])(
    "allows only the API's own origin when ALLOWED_ORIGINS is %j",
    async (allowedOrigins) => {
      const options = allowedOrigins === undefined ? {} : { allowedOrigins };
      const own = await postJson(createTestEnv(options).env, BODY, { Origin: API_ORIGIN });
      expect(own.status).toBe(200);
      expect(own.headers.get("Access-Control-Allow-Origin")).toBe(API_ORIGIN);

      const { env, ai } = createTestEnv(options);
      const foreign = await postJson(env, BODY, { Origin: "https://anywhere.example" });
      expect(foreign.headers.get("Access-Control-Allow-Origin")).toBeNull();
      await expectError(foreign, "origin_not_allowed");
      expect(ai).not.toHaveBeenCalled();
    },
  );

  it("serves same-site requests without Origin when ALLOWED_ORIGINS is empty", async () => {
    const { env } = createTestEnv({ allowedOrigins: "" });
    const response = await postJson(env, BODY);
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("echoes an origin from the comma-separated list", async () => {
    const { env } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY, { Origin: "https://other.example" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://other.example");
    expectBaseCors(response);
  });

  it("always allows the API's own origin", async () => {
    const { env } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY, { Origin: API_ORIGIN });
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(API_ORIGIN);
  });

  it("rejects an origin that is not allowed with 403 and keeps CORS headers", async () => {
    const { env, ai, limiter } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY, { Origin: "https://evil.example" });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expectBaseCors(response);
    await expectError(response, "origin_not_allowed");
    expect(limiter).not.toHaveBeenCalled();
    expect(ai).not.toHaveBeenCalled();
  });

  it("serves requests without Origin and omits Allow-Origin when the list has no *", async () => {
    const { env } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY);
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expectBaseCors(response);
  });

  it("answers the preflight with 204 and CORS headers, without rate limiting or AI", async () => {
    const { env, ai, limiter } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await callApi(env, {
      method: "OPTIONS",
      headers: { Origin: "https://allowed.example", "Access-Control-Request-Method": "POST" },
    });
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://allowed.example");
    expectBaseCors(response);
    expect(limiter).not.toHaveBeenCalled();
    expect(ai).not.toHaveBeenCalled();
  });

  it("adds CORS headers to error responses", async () => {
    const { env } = createTestEnv({ allowedOrigins: "*" });
    const response = await callApi(env, {}, `${API_ORIGIN}/unknown`);
    expectBaseCors(response);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    await expectError(response, "not_found");
  });
});

describe("CORS allow-list does not reflect lookalike origins", () => {
  it.each([
    "https://allowed.example.evil.test",
    "https://evil.allowed.example",
    "http://allowed.example",
    "https://allowed.example:8443",
    "null",
    "https://ALLOWED.example",
  ])("rejects %s with 403 and no Allow-Origin", async (origin) => {
    const { env, ai } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await postJson(env, BODY, { Origin: origin });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    await expectError(response, "origin_not_allowed");
    expect(ai).not.toHaveBeenCalled();
  });

  it("does not grant a lookalike origin on preflight", async () => {
    const { env } = createTestEnv({ allowedOrigins: ALLOWED });
    const response = await callApi(env, {
      method: "OPTIONS",
      headers: { Origin: "https://allowed.example.evil.test" },
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
