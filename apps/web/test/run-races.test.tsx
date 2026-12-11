import type { Lang } from "@hablalo/easy-read";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

const READ = "Leémelo";
const HOME = "Háblalo Easy Read · Inicio";
const TEXT = "Un texto para leer.";

function deferredSimplifier() {
  const pending = new Map<string, (result: SimplifyOutcome) => void>();
  const simplifier = vi.fn(
    (text: string, lang: Lang) =>
      new Promise<SimplifyOutcome>((resolve) => {
        pending.set(text, (result) => {
          resolve({ ...result, lang });
        });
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

function toastText(): string {
  return document.querySelector(".toast")?.textContent ?? "";
}

function fileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('.plus-wrap input[type="file"]');
  if (!input) throw new Error("Missing file input.");
  return input;
}

function slowTextFile(name: string) {
  const file = new File([""], name, { type: "text/plain" });
  let finish: (text: string) => void = () => undefined;
  const text = new Promise<string>((resolve) => {
    finish = resolve;
  });
  Object.defineProperty(file, "text", { value: () => text });
  const resolveText = async (content: string) => {
    await act(async () => {
      finish(content);
      await text;
      await Promise.resolve();
    });
  };
  return { file, resolveText };
}

describe("Leaving the results before the run finishes", () => {
  it("does not show noVoice on the home page without speechSynthesis", async () => {
    const user = userEvent.setup();
    const { simplifier, answer } = deferredSimplifier();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), TEXT);
    await user.click(screen.getByRole("button", { name: READ }));
    await user.click(screen.getByRole("link", { name: HOME }));

    await answer(TEXT, "Texto fácil.");

    expect(document.body).not.toHaveClass("has-results");
    expect(toastText()).not.toContain("Tu navegador no puede leer en voz alta.");
  });

  it("still reads a new run started from the home page after leaving", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const { simplifier, answer } = deferredSimplifier();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), TEXT);
    await user.click(screen.getByRole("button", { name: READ }));
    await user.click(screen.getByRole("link", { name: HOME }));
    await user.clear(screen.getByRole("textbox"));
    await user.type(screen.getByRole("textbox"), "Otro texto.");
    await user.click(screen.getByRole("button", { name: READ }));

    await answer(TEXT, "Viejo.");
    await answer("Otro texto.", "Nuevo.");

    expect(speech.said().map((utterance) => utterance.text)).toEqual(["Nuevo."]);
    expect(screen.getByRole("button", { name: "Parar" })).toBeInTheDocument();
  });
});

describe("A slow file that finishes after another run", () => {
  it("is discarded when an example ran while the file was being read", async () => {
    const user = userEvent.setup();
    const simplifier = vi.fn(createSimplifier(""));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    const { file, resolveText } = slowTextFile("lento.txt");
    await user.upload(fileInput(), file);
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    const exampleText = screen.getByRole<HTMLTextAreaElement>("textbox").value;
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("frases simples");
    });
    const status = document.querySelector("p.status")?.textContent;

    await resolveText("Texto del archivo lento.");

    expect(screen.getByRole("textbox")).toHaveValue(exampleText);
    expect(document.querySelector("p.status")?.textContent).toBe(status);
    expect(simplifier).toHaveBeenCalledTimes(1);
    expect(simplifier).not.toHaveBeenCalledWith(
      "Texto del archivo lento.",
      expect.anything(),
      expect.anything(),
    );
  });

  it("runs with the language chosen while the file was being read", async () => {
    const user = userEvent.setup();
    const simplifier = vi.fn(createSimplifier(""));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    const { file, resolveText } = slowTextFile("lento.txt");
    await user.upload(fileInput(), file);
    await user.click(screen.getByRole("button", { name: "English" }));

    await resolveText("Texto del archivo lento.");

    await waitFor(() => {
      expect(simplifier).toHaveBeenCalledWith("Texto del archivo lento.", "en", "easy");
    });
    expect(screen.getByRole("textbox")).toHaveValue("Texto del archivo lento.");
  });
});
