import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NARROW_SCREEN_QUERY } from "../src/components/SearchBox";
import { DEFAULT_API_URL } from "../src/lib/config";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { Simplifier } from "../src/lib/simplify";
import { createSimplifier } from "../src/lib/simplifyService";
import { TOAST_DURATION_MS } from "../src/state/toastContext";
import { setMediaMatches } from "./matchMedia";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

const LONG_PLACEHOLDER = "Pegá un texto, subí un PDF o dictá…";
const SHORT_PLACEHOLDER = "Pegá un texto o un PDF";
const CLEAR = "Borrar el texto";

function clearButton(): HTMLElement | null {
  return screen.queryByRole("button", { name: CLEAR });
}

function queryBox(): HTMLTextAreaElement {
  return screen.getByRole("textbox", { name: LONG_PLACEHOLDER });
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("SearchBox on the home page", () => {
  it("is a search landmark with the long label and the prototype controls", () => {
    renderApp("es");
    const form = screen.getByRole("search");
    expect(within(form).getByRole("textbox")).toHaveAccessibleName(LONG_PLACEHOLDER);
    expect(within(form).getByRole("button", { name: "Simplificar" })).toHaveAttribute(
      "type",
      "submit",
    );
    expect(queryBox()).toHaveAttribute("placeholder", LONG_PLACEHOLDER);
  });

  it("enables the 3c controls and keeps the camera really disabled", () => {
    renderApp("es");
    for (const name of ["Agregar archivo", "Dictar", "Leémelo"]) {
      const button = screen.getByRole("button", { name });
      expect(button).not.toHaveAttribute("aria-disabled");
      expect(button).not.toBeDisabled();
    }
    const plus = screen.getByRole("button", { name: "Agregar archivo" });
    expect(plus).toHaveAttribute("title", "Agregar archivo");
    expect(plus).toHaveAttribute("aria-haspopup", "menu");
    expect(plus).toHaveAttribute("aria-expanded", "false");
    const mic = screen.getByRole("button", { name: "Dictar" });
    expect(mic).toHaveAttribute("title", "Dictar");
    expect(mic).toHaveAttribute("aria-pressed", "false");
    const camera = screen.getByRole("button", { name: "Foto de un papel (próximamente)" });
    expect(camera).toBeDisabled();
    expect(camera).toHaveClass("icon-btn", "cam");
    expect(document.body).not.toHaveClass("has-results");
    expect(toast()).toHaveTextContent("");
  });

  it("sends with Enter", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.type(queryBox(), "Hola mundo de prueba.{Enter}");
    expect(document.body).toHaveClass("has-results");
    expect(queryBox()).toHaveValue("Hola mundo de prueba.");
  });

  it("adds a line break with Shift+Enter without sending", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.type(queryBox(), "Primera{Shift>}{Enter}{/Shift}Segunda");
    expect(queryBox()).toHaveValue("Primera\nSegunda");
    expect(document.body).not.toHaveClass("has-results");
  });

  it("does not send with Enter while an input method is composing", () => {
    renderApp("es");
    fireEvent.change(queryBox(), { target: { value: "日本" } });
    fireEvent.keyDown(queryBox(), { key: "Enter", isComposing: true });
    expect(document.body).not.toHaveClass("has-results");
    fireEvent.keyDown(queryBox(), { key: "Enter" });
    expect(document.body).toHaveClass("has-results");
  });

  it.each(["button", "Enter"])(
    "shows the empty toast and keeps focus in the box when sending blank text with %s",
    async (via) => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      renderApp("es");
      await user.type(queryBox(), "   ");
      if (via === "button") await user.click(screen.getByRole("button", { name: "Simplificar" }));
      else await user.keyboard("{Enter}");

      expect(toast()).toHaveTextContent("Escribí o pegá un texto primero.");
      expect(toast()).toHaveClass("show");
      expect(queryBox()).toHaveFocus();
      expect(document.body).not.toHaveClass("has-results");

      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS);
      });
      expect(toast()).toHaveTextContent("");
      expect(toast()).not.toHaveClass("show");
    },
  );

  it("uses the short placeholder on narrow screens and reacts to resizing", () => {
    setMediaMatches(NARROW_SCREEN_QUERY, true);
    renderApp("es");
    expect(queryBox()).toHaveAttribute("placeholder", SHORT_PLACEHOLDER);
    expect(queryBox()).toHaveAccessibleName(LONG_PLACEHOLDER);

    act(() => {
      setMediaMatches(NARROW_SCREEN_QUERY, false);
    });
    expect(queryBox()).toHaveAttribute("placeholder", LONG_PLACEHOLDER);

    act(() => {
      setMediaMatches(NARROW_SCREEN_QUERY, true);
    });
    expect(queryBox()).toHaveAttribute("placeholder", SHORT_PLACEHOLDER);
  });

  it("grows with its content and recalculates on window resize", async () => {
    const user = userEvent.setup();
    let contentHeight = 44;
    vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockImplementation(
      () => contentHeight,
    );
    renderApp("es");
    expect(queryBox().style.height).toBe("44px");

    contentHeight = 120;
    await user.type(queryBox(), "a{Shift>}{Enter}{/Shift}b");
    expect(queryBox().style.height).toBe("120px");

    contentHeight = 96;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(queryBox().style.height).toBe("96px");
  });
});

describe("Clear button", () => {
  it("shows only with text, named, between the text and the microphone", async () => {
    const user = userEvent.setup();
    renderApp("es");
    expect(clearButton()).toBeNull();
    await user.type(queryBox(), "Hola");
    const clear = clearButton();
    expect(clear).toHaveAttribute("title", CLEAR);
    expect(clear).toHaveAttribute("type", "button");
    expect(clear).toHaveClass("icon-btn", "clear");
    expect(clear?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const order = [...(document.querySelector(".box")?.children ?? [])].map(
      (element) => element.getAttribute("aria-label") ?? element.tagName.toLowerCase(),
    );
    expect(order.slice(-4)).toEqual([
      "textarea",
      CLEAR,
      "Dictar",
      "Foto de un papel (próximamente)",
    ]);
  });

  it.each(["click", "{Enter}", " "])(
    "empties the box with %s, focuses it and shrinks it to one line",
    async (via) => {
      const user = userEvent.setup();
      let contentHeight = 120;
      vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockImplementation(
        () => contentHeight,
      );
      renderApp("es");
      await user.type(queryBox(), "a{Shift>}{Enter}{/Shift}b");
      expect(queryBox().style.height).toBe("120px");
      contentHeight = 44;
      const clear = clearButton();
      if (clear === null) throw new Error("Missing clear button.");
      if (via === "click") {
        await user.click(clear);
      } else {
        clear.focus();
        await user.keyboard(via);
      }
      expect(queryBox()).toHaveValue("");
      expect(queryBox()).toHaveFocus();
      expect(queryBox().style.height).toBe("44px");
      expect(clearButton()).toBeNull();
      expect(document.body).not.toHaveClass("has-results");
    },
  );

  it("keeps the results and the voice on the results page", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("2 frases simples");
    });
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    speech.start(speech.said()[0]);
    const cancels = speech.synth.cancel.mock.calls.length;
    const lines = [...document.querySelectorAll("ol.easy li > span")].map((s) => s.textContent);

    await user.click(screen.getByRole("button", { name: CLEAR }));
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(document.body).toHaveClass("has-results");
    expect([...document.querySelectorAll("ol.easy li > span")].map((s) => s.textContent)).toEqual(
      lines,
    );
    expect(document.querySelector("p.status")).toHaveTextContent("2 frases simples");
    expect(screen.getByRole("region", { name: "Tarjetas" })).toBeInTheDocument();
    expect(speech.synth.cancel.mock.calls.length).toBe(cancels);
    expect(screen.getByRole("button", { name: "Parar" })).toBeInTheDocument();
  });
});

describe("Send button", () => {
  const SEND = "Simplificar";

  const NEW_TEXT = "Otro texto para leer.";

  function answeringSimplifier() {
    const examples = createSimplifier(DEFAULT_API_URL);
    return vi.fn<Simplifier>((text, lang, level) =>
      text === NEW_TEXT
        ? Promise.resolve({
            lines: [{ text: "Una frase nueva.", keywords: [] }],
            lang,
            source: "ai",
            aiDown: false,
          })
        : examples(text, lang, level),
    );
  }

  async function openResults(simplifier: Simplifier) {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("2 frases simples");
    });
    return user;
  }

  it("is not inside the box on the home page", () => {
    renderApp("es");
    expect(document.querySelector(".box .send")).toBeNull();
  });

  it("is the last named submit control in the box on the results page", async () => {
    await openResults(answeringSimplifier());
    const box = document.querySelector(".box");
    const send = within(box as HTMLElement).getByRole("button", { name: SEND });
    expect(send).toHaveAttribute("type", "submit");
    expect(send).toHaveAttribute("title", SEND);
    expect(send).toHaveClass("icon-btn", "send");
    expect(send.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(box?.lastElementChild).toBe(send);
  });

  it("runs a new search with the text in the box", async () => {
    const simplifier = answeringSimplifier();
    const user = await openResults(simplifier);
    await user.clear(screen.getByRole("textbox"));
    await user.type(screen.getByRole("textbox"), NEW_TEXT);
    await user.click(screen.getByRole("button", { name: SEND }));
    expect(simplifier.mock.lastCall?.[0]).toBe(NEW_TEXT);
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("1 frase simple");
    });
    expect(document.querySelector("ol.easy li > span")).toHaveTextContent("Una frase nueva.");
  });

  it("shows the empty toast when the box is empty", async () => {
    const simplifier = answeringSimplifier();
    const user = await openResults(simplifier);
    const calls = simplifier.mock.calls.length;
    await user.clear(screen.getByRole("textbox"));
    await user.click(screen.getByRole("button", { name: SEND }));
    expect(toast()).toHaveTextContent("Escribí o pegá un texto primero.");
    expect(simplifier.mock.calls).toHaveLength(calls);
  });
});
