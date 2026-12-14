import type { Lang, Level } from "@hablalo/easy-read";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EXAMPLES } from "../src/lib/examples";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { PICTOGRAM_WAIT_MS } from "../src/hooks/usePictogramProgress";
import { createSimplifier } from "../src/lib/simplifyService";
import { TOAST_DURATION_MS } from "../src/state/toastContext";
import { jsonResponse, mockGlobalFetch, sentBody, simplifyCalls } from "./apiHelpers";
import { renderApp } from "./renderApp";

const OWN_TEXT =
  "El centro de salud atenderá solamente por la mañana durante enero. Pedí tu turno por teléfono.";
const STEP_WRITE = "Hacemos el texto más simple.";
const STEP_PICTOS = "Buscamos los pictogramas.";
const PICTOGRAM_LINES = [
  { text: "La feria abre el sábado.", keywords: ["feria-etapas"] },
  { text: "Hay juegos.", keywords: ["svg:calendar"] },
];
const SLOW_PICTOGRAM_LINES = [{ text: "Hay música.", keywords: ["musica-lenta"] }];
const AI_LINES = [
  { text: "El centro de salud abre a la mañana.", keywords: [] },
  { text: "Pedí turno por teléfono.", keywords: [] },
];

function queryBox(): HTMLTextAreaElement {
  return screen.getByRole("textbox");
}

function status(): HTMLElement {
  const element = document.querySelector<HTMLElement>("p.status");
  if (!element) throw new Error("Missing status.");
  return element;
}

function loaderStatus(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".erl [role=status]");
  if (!element) throw new Error("Missing loader status.");
  return element;
}

function lineTexts(): string[] {
  return [...document.querySelectorAll("ol.easy li > span")].map((span) => span.textContent);
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

function linesOf(lang: Lang, index: number, level: Level): string[] {
  return (EXAMPLES[lang][index]?.[level] ?? []).map((line) => line.text);
}

function answerWithAi() {
  mockGlobalFetch((url) =>
    url === "/api/simplify"
      ? Promise.resolve(jsonResponse({ lines: AI_LINES }))
      : Promise.reject(new Error("offline")),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Results from an example", () => {
  it("shows the manual lines without fetch and moves focus to the status", async () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));

    expect(document.body).toHaveClass("has-results");
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(status()).toHaveFocus();
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });

    expect(lineTexts()).toEqual(linesOf("es", 0, "easy"));
    expect(queryBox()).toHaveValue(EXAMPLES.es[0]?.text);
    expect(fetch).not.toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });

    const head = document.querySelector(".results-head");
    expect(head?.querySelector(".logo-small")).not.toBeNull();
    expect(head?.querySelector("form.search")).not.toBeNull();
    expect(document.querySelector(".actions")).toBeNull();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);

    const results = screen.getByRole("region", { name: "Texto simplificado" });
    expect(results).toHaveClass("results");
    expect(results).not.toHaveAttribute("aria-live");
    expect(status()).toHaveAttribute("aria-live", "polite");
    expect(results.querySelector("ol.easy")).toHaveAttribute("role", "list");
    expect(results.querySelector("ol.easy")).toHaveAttribute("lang", "es");
    expect(results.querySelector("details.orig p")).toHaveTextContent(EXAMPLES.es[0]?.text ?? "");
    expect(within(results).getByText("Ver texto original").tagName).toBe("SUMMARY");
    expect(results.querySelector("p.note")).toHaveTextContent(
      "Texto simplificado con IA. Revisá siempre la información importante.",
    );
    expect(results.querySelector(".picto svg text")).toHaveTextContent("LUN");
  });

  it("focuses the status only once the results view is visible", async () => {
    const bodyClassOnFocus: boolean[] = [];
    const realFocus = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "focus")?.value as (
      this: HTMLElement,
      options?: FocusOptions,
    ) => void;
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
      this: HTMLElement,
      options?: FocusOptions,
    ) {
      if (this.classList.contains("status")) {
        bodyClassOnFocus.push(document.body.classList.contains("has-results"));
      }
      realFocus.call(this, options);
    });
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));

    expect(bodyClassOnFocus.length).toBeGreaterThan(0);
    expect(bodyClassOnFocus.every(Boolean)).toBe(true);
  });

  it("enables the result tools without aria-disabled", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    for (const name of ["Escuchar", "Imprimir"]) {
      const tool = screen.getByRole("button", { name });
      expect(tool).toHaveClass("tool");
      expect(tool).not.toHaveAttribute("aria-disabled");
      expect(tool).not.toBeDisabled();
      expect(tool).toHaveAttribute("type", "button");
    }
  });

  it("re-runs with the very simple level from the current box text", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Derechos del niño" }));
    const group = screen.getByRole("group", { name: "Nivel de lectura" });
    expect(group).toHaveAttribute("title", "Nivel de lectura");
    const simple = within(group).getByRole("button", { name: "Simple" });
    const verySimple = within(group).getByRole("button", { name: "Muy simple" });
    expect(simple).toHaveAttribute("aria-pressed", "true");

    await user.click(verySimple);
    expect(verySimple).toHaveAttribute("aria-pressed", "true");
    expect(simple).toHaveAttribute("aria-pressed", "false");
    expect(verySimple).toHaveFocus();
    await waitFor(() => {
      expect(lineTexts()).toEqual(linesOf("es", 1, "very"));
    });
    expect(status()).toHaveTextContent("5 frases simples");
  });

  it("finds an example written in another language, ignoring extra spaces", async () => {
    const user = userEvent.setup();
    renderApp("en");
    await user.click(queryBox());
    await user.paste(`   ${EXAMPLES.es[0]?.text ?? ""}  `);
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(lineTexts()).toEqual(linesOf("es", 0, "easy"));
    });
    expect(status()).toHaveTextContent("2 simple sentences");
    expect(document.querySelector("ol.easy")).toHaveAttribute("lang", "es");
    expect(document.querySelector(".picto svg text")).toHaveTextContent("LUN");
    expect(simplifyCalls()).toHaveLength(0);
  });

  it("goes back home with the small logo, with an empty box and the focus in it", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de vacunas" }));
    await user.click(screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" }));

    expect(document.body).not.toHaveClass("has-results");
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(queryBox()).toHaveValue("");
    expect(queryBox()).toHaveFocus();
  });

  it("goes back home with Enter on the small logo", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de vacunas" }));
    screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" }).focus();
    await user.keyboard("{Enter}");
    expect(document.body).not.toHaveClass("has-results");
    expect(queryBox()).toHaveFocus();
  });

  it("shows a Volver button before the logo that goes home with an empty box and focus", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de vacunas" }));
    const back = screen.getByRole("button", { name: "Volver" });
    const logo = screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" });
    expect(back).toHaveAttribute("type", "button");
    expect(back.compareDocumentPosition(logo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(back).toHaveClass("volver");
    expect(back).not.toHaveAttribute("aria-label");
    expect(back).toHaveTextContent("Volver");
    const arrow = back.querySelector(".flecha svg");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
    expect(arrow).toHaveAttribute("focusable", "false");

    await user.click(back);

    expect(document.body).not.toHaveClass("has-results");
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(queryBox()).toHaveValue("");
    expect(queryBox()).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Borrar el texto" })).toBeNull();
  });

  it("cancels a pending run with Volver and stays home", async () => {
    const user = userEvent.setup();
    mockGlobalFetch(() => new Promise(() => undefined));
    renderApp("es");
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");
    expect(loaderStatus()).toHaveTextContent(STEP_WRITE);
    await user.click(screen.getByRole("button", { name: "Volver" }));

    expect(document.body).not.toHaveClass("has-results");
    expect(queryBox()).toHaveValue("");
    expect(queryBox()).toHaveFocus();
  });

  it("translates the Volver button when the language changes", async () => {
    const user = userEvent.setup();
    const { i18n } = renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de vacunas" }));
    await act(async () => {
      await i18n.changeLanguage("pt");
    });
    expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
  });

  it("reloads the same example in the new language", async () => {
    const user = userEvent.setup();
    const { i18n } = renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });

    await act(async () => {
      await i18n.changeLanguage("pt");
    });
    await waitFor(() => {
      expect(lineTexts()).toEqual(linesOf("pt", 0, "easy"));
    });
    expect(queryBox()).toHaveValue(EXAMPLES.pt[0]?.text);
    expect(status()).toHaveTextContent("2 frases simples");
    expect(document.querySelector("details.orig p")).toHaveTextContent(EXAMPLES.pt[0]?.text ?? "");
    expect(document.querySelector(".picto svg text")).toHaveTextContent("SEG");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("Language change", () => {
  it("does not run or replace the text on the home view", async () => {
    const simplifier = vi.fn(createSimplifier(""));
    const { i18n } = renderApp("es", DEFAULT_PREFS, { simplifier });
    fireEvent.change(queryBox(), { target: { value: EXAMPLES.es[0]?.text } });

    await act(async () => {
      await i18n.changeLanguage("pt");
    });
    expect(simplifier).not.toHaveBeenCalled();
    expect(document.body).not.toHaveClass("has-results");
    expect(queryBox()).toHaveValue(EXAMPLES.es[0]?.text);
  });

  it("keeps the very simple level when it reloads an example in another language", async () => {
    const user = userEvent.setup();
    const { i18n } = renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de vacunas" }));
    await user.click(screen.getByRole("button", { name: "Muy simple" }));
    await waitFor(() => {
      expect(lineTexts()).toEqual(linesOf("es", 2, "very"));
    });

    await act(async () => {
      await i18n.changeLanguage("en");
    });
    await waitFor(() => {
      expect(lineTexts()).toEqual(linesOf("en", 2, "very"));
    });
    expect(screen.getByRole("button", { name: "Very simple" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(simplifyCalls()).toHaveLength(0);
  });
});

describe("Results from the AI", () => {
  it("shows the loading state, then the AI lines, and uses the cache on repeat", async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mockGlobalFetch(async (url) => {
      if (url !== "/api/simplify") throw new Error("offline");
      await gate;
      return jsonResponse({ lines: AI_LINES });
    });
    renderApp("es");
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");

    expect(loaderStatus()).toHaveTextContent(STEP_WRITE);
    expect(status()).toHaveTextContent("");
    expect(lineTexts()).toEqual([]);
    release();
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });
    expect(lineTexts()).toEqual(AI_LINES.map((line) => line.text));
    expect(simplifyCalls()).toHaveLength(1);
    expect(sentBody(simplifyCalls()[0]?.[1])).toEqual({
      text: OWN_TEXT,
      lang: "es",
      level: "easy",
    });

    queryBox().focus();
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });
    expect(simplifyCalls()).toHaveLength(1);
    expect(toast()).toHaveTextContent("");
  });

  it("shows the loader steps and the pictogram count, then the sentences", async () => {
    const user = userEvent.setup();
    let releaseAi: () => void = () => undefined;
    let releasePictograms: () => void = () => undefined;
    const aiGate = new Promise<void>((resolve) => {
      releaseAi = resolve;
    });
    const pictogramGate = new Promise<void>((resolve) => {
      releasePictograms = resolve;
    });
    mockGlobalFetch(async (url) => {
      if (url === "/api/simplify") {
        await aiGate;
        return jsonResponse({ lines: PICTOGRAM_LINES });
      }
      await pictogramGate;
      return jsonResponse([], 404);
    });
    renderApp("es");
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");

    const loader = screen.getByRole("region", { name: "Estamos preparando tu texto" });
    expect(loader).toHaveAttribute("aria-busy", "true");
    expect(loaderStatus()).toHaveTextContent(STEP_WRITE);
    expect(loaderStatus()).toHaveAttribute("aria-live", "polite");
    expect(loader.querySelector('li[aria-current="step"]')).toHaveTextContent(STEP_WRITE);

    releaseAi();
    await waitFor(() => {
      expect(loaderStatus()).toHaveTextContent(STEP_PICTOS);
    });
    expect(loader).toHaveTextContent("Encontramos 0 de 1 pictogramas.");
    expect(document.querySelector(".card")).toBeNull();
    expect(document.querySelector("ol.easy")).not.toBeVisible();
    expect(status()).toHaveTextContent("");

    releasePictograms();
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });
    expect(document.querySelector(".erl")).toBeNull();
    expect(status()).toHaveAttribute("aria-live", "polite");
    expect(lineTexts()).toEqual(PICTOGRAM_LINES.map((line) => line.text));
    expect(document.querySelector(".card .picto")).toHaveTextContent("F");
  });

  it("tells that the AI is not available while it looks for the pictograms", async () => {
    const user = userEvent.setup();
    mockGlobalFetch((url) =>
      url === "/api/simplify"
        ? Promise.resolve(jsonResponse({ error: "ai_unavailable" }, 503))
        : new Promise(() => undefined),
    );
    renderApp("es");
    await user.click(queryBox());
    await user.paste("Mañana no hay clases en la escuela del barrio.");
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(loaderStatus()).toHaveTextContent(STEP_PICTOS);
    });
    const loader = screen.getByRole("region", { name: "Estamos preparando tu texto" });
    expect(loader).toHaveTextContent("La inteligencia artificial no está disponible.");
    expect(loader).toHaveTextContent("Hacemos el texto más simple, sin inteligencia artificial.");
  });

  it("shows the sentences after 10 s when the pictograms do not answer", async () => {
    vi.useFakeTimers();
    mockGlobalFetch((url) =>
      url === "/api/simplify"
        ? Promise.resolve(jsonResponse({ lines: SLOW_PICTOGRAM_LINES }))
        : new Promise(() => undefined),
    );
    renderApp("es");
    fireEvent.change(queryBox(), { target: { value: OWN_TEXT } });
    fireEvent.keyDown(queryBox(), { key: "Enter" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(loaderStatus()).toHaveTextContent(STEP_PICTOS);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(PICTOGRAM_WAIT_MS - 1);
    });
    expect(loaderStatus()).toHaveTextContent(STEP_PICTOS);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(status()).toHaveTextContent("1 frase simple");
  });

  it("translates the interface on a language change without asking again", async () => {
    const user = userEvent.setup();
    answerWithAi();
    const { i18n } = renderApp("es");
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });

    await act(async () => {
      await i18n.changeLanguage("pt");
    });
    expect(status()).toHaveTextContent("2 frases simples");
    expect(screen.getByRole("button", { name: "Ouvir" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Nível de leitura" })).toBeInTheDocument();
    expect(screen.getByText("Ver texto original")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAccessibleName(
      "Cole um texto, envie um PDF ou dite…",
    );
    expect(lineTexts()).toEqual(AI_LINES.map((line) => line.text));
    expect(queryBox()).toHaveValue(OWN_TEXT);
    expect(document.querySelector("ol.easy")).toHaveAttribute("lang", "es");
    expect(simplifyCalls()).toHaveLength(1);
  });

  it("warns with the aiDown toast for 2.6 s and shows the basic version when the API fails", async () => {
    vi.useFakeTimers();
    mockGlobalFetch(() => Promise.resolve(jsonResponse({ error: "quota_exceeded" }, 429)));
    renderApp("es");
    fireEvent.change(queryBox(), { target: { value: OWN_TEXT } });
    fireEvent.keyDown(queryBox(), { key: "Enter" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(toast()).toHaveTextContent(
      "La IA no está disponible ahora. Te muestro una versión básica.",
    );
    expect(toast()).toHaveClass("show");
    expect(lineTexts()).toEqual([
      "El centro de salud atenderá solamente por la mañana durante enero.",
      "Pedí tu turno por teléfono.",
    ]);

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(toast()).toHaveClass("show");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(toast()).not.toHaveClass("show");
    expect(toast()).toHaveTextContent("");
  });

  it("uses the basic version without toast or fetch when the API URL is empty", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });
    expect(toast()).toHaveTextContent("");
    expect(simplifyCalls()).toHaveLength(0);
  });

  it("shows zero sentences for a text the basic version cannot split", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.type(queryBox(), "Hola{Enter}");
    await waitFor(() => {
      expect(status()).toHaveTextContent("0 frases simples");
    });
    expect(document.querySelector("ol.easy")).toBeEmptyDOMElement();
  });

  it("keeps the line breaks of the original text", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.type(queryBox(), "Primera frase larga.{Shift>}{Enter}{/Shift}Segunda frase larga.");
    await user.keyboard("{Enter}");
    const original = document.querySelector("details.orig p");
    expect(original?.textContent).toBe("Primera frase larga.\nSegunda frase larga.");
  });
});

describe("Run order", () => {
  it("shows the latest run when an older answer arrives later", async () => {
    const user = userEvent.setup();
    const pending = new Map<string, (outcome: SimplifyOutcome) => void>();
    const simplifier = vi.fn(
      (text: string) =>
        new Promise<SimplifyOutcome>((resolve) => {
          pending.set(text, resolve);
        }),
    );
    renderApp("es", DEFAULT_PREFS, { simplifier });

    await user.type(queryBox(), "Primer texto.{Enter}");
    await user.clear(queryBox());
    await user.type(queryBox(), "Segundo texto.{Enter}");
    expect(simplifier).toHaveBeenCalledTimes(2);

    act(() => {
      pending.get("Segundo texto.")?.({
        lines: [{ text: "Segundo.", keywords: [] }],
        lang: "es",
        source: "ai",
        aiDown: false,
      });
    });
    await waitFor(() => {
      expect(lineTexts()).toEqual(["Segundo."]);
    });

    act(() => {
      pending.get("Primer texto.")?.({
        lines: [{ text: "Primero.", keywords: [] }],
        lang: "es",
        source: "basic",
        aiDown: true,
      });
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(lineTexts()).toEqual(["Segundo."]);
    expect(status()).toHaveTextContent("1 frase simple");
    expect(toast()).toHaveTextContent("");
    expect(document.querySelector("details.orig p")).toHaveTextContent("Segundo texto.");
  });

  it("falls back to the basic version with the aiDown toast when the simplifier rejects", async () => {
    const user = userEvent.setup();
    const simplifier = vi.fn(() => Promise.reject(new Error("boom")));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.click(queryBox());
    await user.paste(OWN_TEXT);
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(status()).toHaveTextContent("2 frases simples");
    });
    expect(lineTexts()).toEqual([
      "El centro de salud atenderá solamente por la mañana durante enero.",
      "Pedí tu turno por teléfono.",
    ]);
    expect(toast()).toHaveTextContent(
      "La IA no está disponible ahora. Te muestro una versión básica.",
    );
  });

  it("ignores a rejection of an older run", async () => {
    const user = userEvent.setup();
    let rejectFirst: (reason: Error) => void = () => undefined;
    const simplifier = vi.fn((text: string) =>
      text === "Primer texto."
        ? new Promise<SimplifyOutcome>((_resolve, reject) => {
            rejectFirst = reject;
          })
        : Promise.resolve<SimplifyOutcome>({
            lines: [{ text: "Segundo.", keywords: [] }],
            lang: "es",
            source: "ai",
            aiDown: false,
          }),
    );
    renderApp("es", DEFAULT_PREFS, { simplifier });

    await user.type(queryBox(), "Primer texto.{Enter}");
    await user.clear(queryBox());
    await user.type(queryBox(), "Segundo texto.{Enter}");
    await waitFor(() => {
      expect(lineTexts()).toEqual(["Segundo."]);
    });

    await act(async () => {
      rejectFirst(new Error("late"));
      await Promise.resolve();
    });
    expect(lineTexts()).toEqual(["Segundo."]);
    expect(toast()).toHaveTextContent("");
  });

  it("shows the empty toast and focuses the box when the results box is cleared", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await user.clear(queryBox());
    await user.keyboard("{Enter}");
    expect(toast()).toHaveTextContent("Escribí o pegá un texto primero.");
    expect(queryBox()).toHaveFocus();
    expect(document.body).toHaveClass("has-results");
    expect(lineTexts()).toEqual(linesOf("es", 0, "easy"));
  });
});
