import { exports } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { createWorkersAiRunner } from "../src/bindings.js";
import { buildAiInput, DEFAULT_MODEL } from "../src/simplify.js";

describe("worker entry point", () => {
  it("serves the real worker with the configured bindings without calling the AI", async () => {
    const response = await exports.default.fetch("https://api.example.test/api/simplify", {
      method: "OPTIONS",
    });
    expect(response.status).toBe(204);
    const notFound = await exports.default.fetch("https://api.example.test/nope");
    expect(notFound.status).toBe(404);
    expect(await notFound.json()).toEqual({ error: "not_found" });
  });

  it("forwards the model and the chat input to the Workers AI binding", async () => {
    const run = vi.fn(() => Promise.resolve({ response: "ok" }));
    const runner = createWorkersAiRunner({ run } as unknown as Ai);
    const input = buildAiInput({ text: "Hola.", lang: "es", level: "easy" }, DEFAULT_MODEL);
    await expect(runner.run(DEFAULT_MODEL, input)).resolves.toEqual({ response: "ok" });
    expect(run).toHaveBeenCalledWith(DEFAULT_MODEL, input);
    expect(input.chat_template_kwargs).toEqual({ enable_thinking: false });
  });
});
