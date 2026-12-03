import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

function deferredSimplifier() {
  const pending = new Map<string, (result: SimplifyOutcome) => void>();
  const simplifier = vi.fn(
    (text: string) =>
      new Promise<SimplifyOutcome>((resolve) => {
        pending.set(text, resolve);
      }),
  );
  const answer = async (text: string, line: string) => {
    await act(async () => {
      pending.get(text)?.({
        lines: [{ text: line, keywords: [] }],
        lang: "es",
        source: "ai",
        aiDown: false,
      });
      await Promise.resolve();
    });
  };
  return { simplifier, answer };
}

describe("Read it to me races", () => {
  it("does not start reading on the home page when the logo was used before the run finished", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), "Un texto para leer.");
    await user.click(screen.getByRole("button", { name: "Leémelo" }));
    await user.click(screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" }));
    expect(document.body).not.toHaveClass("has-results");

    await answer("Un texto para leer.", "Texto fácil.");

    expect(document.body).not.toHaveClass("has-results");
    expect(speech.said()).toHaveLength(0);
  });
});
