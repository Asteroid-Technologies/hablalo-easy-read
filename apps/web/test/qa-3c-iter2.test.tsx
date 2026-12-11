import type { Lang, Level } from "@hablalo/easy-read";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { createI18n } from "../src/i18n";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { AppStateProvider } from "../src/state/AppStateProvider";
import { installSpeechSynthesis } from "./speechFakes";

const HOME = "Háblalo Easy Read · Inicio";

function deferredSimplifier() {
  const pending: { text: string; resolve: (o: SimplifyOutcome) => void }[] = [];
  const simplifier = vi.fn(
    (text: string, lang: Lang, level: Level) =>
      new Promise<SimplifyOutcome>((resolve) => {
        pending.push({
          text: `${text}|${level}`,
          resolve: (o) => {
            resolve({ ...o, lang });
          },
        });
      }),
  );
  const answer = async (index: number, line: string) => {
    await act(async () => {
      pending[index]?.resolve({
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

function renderStrict(simplifier: ReturnType<typeof deferredSimplifier>["simplifier"]) {
  return render(
    <StrictMode>
      <I18nextProvider i18n={createI18n("es")}>
        <AppStateProvider initialPrefs={DEFAULT_PREFS} simplifier={simplifier}>
          <App />
        </AppStateProvider>
      </I18nextProvider>
    </StrictMode>,
  );
}

function shownLines(): string[] {
  return [...document.querySelectorAll(".results li")].map((li) => li.textContent);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("QA 3c iter 2 — run control under StrictMode", () => {
  it("Leémelo from home still reads after StrictMode mounts Results", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderStrict(simplifier);
    await user.type(screen.getByRole("textbox"), "Un texto.");
    await user.click(screen.getByRole("button", { name: "Leémelo" }));
    await answer(0, "Fácil.");
    expect(speech.said().map((u) => u.text)).toEqual(["Fácil."]);
  });

  it("logo before the run ends: no reading, stays home (StrictMode)", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderStrict(simplifier);
    await user.type(screen.getByRole("textbox"), "Un texto.");
    await user.click(screen.getByRole("button", { name: "Leémelo" }));
    await user.click(screen.getByRole("link", { name: HOME }));
    await answer(0, "Fácil.");
    expect(document.body).not.toHaveClass("has-results");
    expect(speech.said()).toHaveLength(0);
  });

  it("logo while reading aloud stops the voice", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderStrict(simplifier);
    await user.type(screen.getByRole("textbox"), "Un texto.");
    await user.click(screen.getByRole("button", { name: "Leémelo" }));
    await answer(0, "Fácil.");
    speech.start(speech.said()[0]);
    const before = speech.synth.cancel.mock.calls.length;
    await user.click(screen.getByRole("link", { name: HOME }));
    expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(before);
  });

  it("after cancel, a normal run and Leémelo still work", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderStrict(simplifier);
    await user.type(screen.getByRole("textbox"), "Uno.");
    await user.click(screen.getByRole("button", { name: "Simplificar" }));
    await user.click(screen.getByRole("link", { name: HOME }));
    await user.type(screen.getByRole("textbox"), "Dos.");
    await user.click(screen.getByRole("button", { name: "Simplificar" }));
    await answer(1, "Segundo.");
    expect(shownLines()).toEqual([expect.stringContaining("Segundo.")]);
    await answer(0, "Primero.");
    expect(shownLines()).toEqual([expect.stringContaining("Segundo.")]);
    await user.click(screen.getByRole("link", { name: HOME }));
    await user.type(screen.getByRole("textbox"), "Tres.");
    await user.click(screen.getByRole("button", { name: "Leémelo" }));
    await answer(2, "Tercero.");
    expect(shownLines()).toEqual([expect.stringContaining("Tercero.")]);
    expect(speech.said().map((u) => u.text)).toEqual(["Tercero."]);
  });

  it("changing level during a run uses the new level and drops the old answer", async () => {
    const user = userEvent.setup();
    const { simplifier, answer } = deferredSimplifier();
    renderStrict(simplifier);
    await user.type(screen.getByRole("textbox"), "Uno.");
    await user.click(screen.getByRole("button", { name: "Simplificar" }));
    await user.click(screen.getByRole("button", { name: "Muy simple" }));
    expect(simplifier).toHaveBeenLastCalledWith("Uno.", "es", "very");
    await answer(1, "Muy.");
    await answer(0, "Viejo.");
    expect(shownLines()).toEqual([expect.stringContaining("Muy.")]);
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Enter}");
    expect(simplifier).toHaveBeenCalledTimes(3);
    expect(simplifier).toHaveBeenLastCalledWith("Uno.", "es", "very");
  });

  it("a run after switching interface language uses the new language", async () => {
    const user = userEvent.setup();
    const { simplifier } = deferredSimplifier();
    renderStrict(simplifier);
    await user.click(screen.getByRole("button", { name: "English" }));
    await user.type(screen.getByRole("textbox"), "One.");
    await user.click(screen.getByRole("button", { name: /^simplify$/i }));
    await waitFor(() => {
      expect(simplifier).toHaveBeenLastCalledWith("One.", "en", "easy");
    });
  });
});
