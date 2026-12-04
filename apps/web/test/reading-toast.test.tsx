import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";

const READING = "Leyendo el archivo…";

function slowTextFile(name = "lento.txt") {
  let resolveText: (text: string) => void = () => undefined;
  let rejectText: (error: Error) => void = () => undefined;
  const file = new File(["x"], name, { type: "text/plain" });
  Object.defineProperty(file, "text", {
    value: () =>
      new Promise<string>((resolve, reject) => {
        resolveText = resolve;
        rejectText = reject;
      }),
  });
  return {
    file,
    finish: async (text: string) => {
      await act(async () => {
        resolveText(text);
        await Promise.resolve();
      });
    },
    fail: async () => {
      await act(async () => {
        rejectText(new Error("broken"));
        await Promise.resolve();
      });
    },
  };
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

function fileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('.plus-wrap input[type="file"]');
  if (!input) throw new Error("Missing file input.");
  return input;
}

describe("Reading toast", () => {
  it("stays visible while the file is read and hides when it ends", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    const slow = slowTextFile();
    await user.upload(fileInput(), slow.file);
    expect(toast()).toHaveTextContent(READING);
    await slow.finish("Una frase leída del archivo.");
    await waitFor(() => {
      expect(screen.getByRole("textbox")).toHaveValue("Una frase leída del archivo.");
    });
    expect(toast()).toHaveTextContent("");
  });

  it("is replaced by the error when the file fails", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    const slow = slowTextFile();
    await user.upload(fileInput(), slow.file);
    await slow.fail();
    await waitFor(() => {
      expect(toast()).toHaveTextContent("No pude leer ese archivo.");
    });
  });

  it("hides as soon as another text runs, and the file result is never shown", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    const slow = slowTextFile();
    await user.upload(fileInput(), slow.file);
    expect(toast()).toHaveTextContent(READING);
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    expect(toast()).toHaveTextContent("");
    await slow.finish("Texto que llegó tarde.");
    expect(screen.getByRole("textbox")).not.toHaveValue("Texto que llegó tarde.");
    expect(document.querySelector("p.status")).toHaveTextContent("2 frases fáciles");
  });

  it("does not hide a later aiDown message", async () => {
    const user = userEvent.setup();
    let answer: (outcome: SimplifyOutcome) => void = () => undefined;
    const simplifier = () =>
      new Promise<SimplifyOutcome>((resolve) => {
        answer = resolve;
      });
    renderApp("es", DEFAULT_PREFS, { simplifier });
    const slow = slowTextFile();
    await user.upload(fileInput(), slow.file);
    await user.type(screen.getByRole("textbox"), "Otro texto");
    await user.click(screen.getByRole("button", { name: "Hacerlo fácil" }));
    await act(async () => {
      answer({ lines: [], lang: "es", source: "basic", aiDown: true });
      await Promise.resolve();
    });
    expect(toast()).toHaveTextContent("La IA no está disponible ahora.");
    await slow.finish("Texto que llegó tarde.");
    expect(toast()).toHaveTextContent("La IA no está disponible ahora.");
  });

  it("lets the last chosen file win when two files are read at the same time", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    const first = slowTextFile("primero.txt");
    const second = slowTextFile("segundo.txt");
    await user.upload(fileInput(), first.file);
    await user.upload(fileInput(), second.file);
    expect(toast()).toHaveTextContent(READING);
    await first.finish("Texto del primer archivo.");
    expect(screen.getByRole("textbox")).not.toHaveValue("Texto del primer archivo.");
    expect(toast()).toHaveTextContent(READING);
    await second.finish("Texto del segundo archivo.");
    await waitFor(() => {
      expect(screen.getByRole("textbox")).toHaveValue("Texto del segundo archivo.");
    });
    expect(toast()).toHaveTextContent("");
  });

  it("ignores an older file that finishes after the last chosen one", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    const first = slowTextFile("primero.txt");
    const second = slowTextFile("segundo.txt");
    await user.upload(fileInput(), first.file);
    await user.upload(fileInput(), second.file);
    await second.finish("Texto del segundo archivo.");
    await waitFor(() => {
      expect(screen.getByRole("textbox")).toHaveValue("Texto del segundo archivo.");
    });
    await first.finish("Texto del primer archivo.");
    expect(screen.getByRole("textbox")).toHaveValue("Texto del segundo archivo.");
  });

  it("hides when the run is cancelled with the logo", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    const slow = slowTextFile();
    await user.upload(fileInput(), slow.file);
    expect(toast()).toHaveTextContent(READING);
    await user.click(screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" }));
    expect(toast()).toHaveTextContent("");
    await slow.finish("Texto que llegó tarde.");
    expect(document.body).not.toHaveClass("has-results");
  });
});
