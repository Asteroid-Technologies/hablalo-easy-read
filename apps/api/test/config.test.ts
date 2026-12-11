import { parse } from "jsonc-parser";
import type { ParseError } from "jsonc-parser";
import { describe, expect, it } from "vitest";
import devVarsExample from "../.dev.vars.example?raw";
import wranglerSource from "../wrangler.jsonc?raw";

interface WranglerConfig {
  name?: string;
  main?: string;
  assets?: {
    directory?: string;
    binding?: string;
    not_found_handling?: string;
    run_worker_first?: string[] | boolean;
  };
  ai?: { binding?: string };
  vars?: Record<string, string>;
  observability?: { enabled?: boolean };
  ratelimits?: {
    name?: string;
    namespace_id?: string;
    simple?: { limit?: number; period?: number };
  }[];
}

function readConfig(): WranglerConfig {
  const errors: ParseError[] = [];
  const config = parse(wranglerSource, errors) as WranglerConfig;
  expect(errors).toEqual([]);
  return config;
}

describe("wrangler.jsonc", () => {
  const config = readConfig();

  it("disables observability", () => {
    expect(config.observability?.enabled).toBe(false);
  });

  it("has no account id, tokens or secrets", () => {
    expect(wranglerSource).not.toMatch(/account_id|api_token|apiToken|secret|password/i);
    expect(wranglerSource).not.toMatch(/\b[0-9a-f]{32}\b/i);
  });

  it("binds Workers AI as AI and configures the default model", () => {
    expect(config.ai?.binding).toBe("AI");
    expect(config.vars).toEqual({
      MODEL: "@cf/google/gemma-4-26b-a4b-it",
      ALLOWED_ORIGINS: "",
    });
  });

  it("serves the web build as a SPA and runs the worker first only for /api routes", () => {
    expect(config.assets).toEqual({
      directory: "../web/dist",
      not_found_handling: "single-page-application",
      run_worker_first: ["/api", "/api/*"],
    });
  });

  it("limits 20 requests per 60 seconds with RATE_LIMITER", () => {
    expect(config.ratelimits).toHaveLength(1);
    const [limiter] = config.ratelimits ?? [];
    expect(limiter?.name).toBe("RATE_LIMITER");
    expect(limiter?.namespace_id).toMatch(/^[1-9]\d*$/);
    expect(limiter?.simple).toEqual({ limit: 20, period: 60 });
  });

  it("points to the TypeScript entry point", () => {
    expect(config.name).toBe("hablalo-easy-reading");
    expect(config.main).toBe("src/index.ts");
  });
});

describe(".dev.vars.example", () => {
  it("declares the variables without secrets, with only local dev origins", () => {
    const assignments = devVarsExample
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#"));
    expect(assignments).toEqual([
      "MODEL=",
      "ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173",
    ]);
  });
});
