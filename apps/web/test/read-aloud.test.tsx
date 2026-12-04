import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

const READ = "Leémelo";

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

function outcome(text: string): SimplifyOutcome {
  return { lines: [{ text, keywords: [] }], lang: "es", source: "ai", aiDown: false };
}

function deferredSimplifier() {
  const pending = new Map<string, (result: SimplifyOutcome) => void>();
  const simplifier = vi.fn(
    (text: string) =>
      new Promise<SimplifyOutcome>((resolve) => {
        pending.set(text, resolve);
      }),
  );
  const answer = (text: string, line: string) => {
    act(() => {
      pending.get(text)?.(outcome(line));
    });
  };
  return { simplifier, answer };
}

describe("Read it to me", () => {
  it("unlocks the voice in the click, simplifies and then reads the result", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), "Un texto para leer.");
    await user.click(screen.getByRole("button", { name: READ }));

    expect(speech.spoken.map((utterance) => utterance.text)).toEqual([""]);
    expect(document.body).toHaveClass("has-results");
    expect(document.querySelector("p.status")).toHaveFocus();

    answer("Un texto para leer.", "Texto fácil.");
    await waitFor(() => {
      expect(speech.said().map((utterance) => utterance.text)).toEqual(["Texto fácil."]);
    });
    expect(screen.getByRole("button", { name: "Parar" })).toBeInTheDocument();
  });

  it("shows the empty toast and does not speak with an empty box", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: READ }));
    expect(toast()).toHaveTextContent("Escribí o pegá un texto primero.");
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(speech.synth.speak).not.toHaveBeenCalled();
  });

  it("does not read an older run that finishes after a newer one", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), "Primero.");
    await user.click(screen.getByRole("button", { name: READ }));
    await user.clear(screen.getByRole("textbox"));
    await user.type(screen.getByRole("textbox"), "Segundo.{Enter}");

    answer("Segundo.", "Segunda línea.");
    answer("Primero.", "Primera línea.");
    await act(async () => {
      await Promise.resolve();
    });
    expect(speech.said()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
  });

  it("shows the result and the noVoice toast without speechSynthesis", async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, "error");
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.type(
      screen.getByRole("textbox"),
      "El centro de salud atenderá solamente por la mañana durante enero.",
    );
    await user.click(screen.getByRole("button", { name: READ }));
    await waitFor(() => {
      expect(toast()).toHaveTextContent("Tu navegador no puede leer en voz alta.");
    });
    expect(document.querySelectorAll("ol.easy li").length).toBeGreaterThan(0);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
