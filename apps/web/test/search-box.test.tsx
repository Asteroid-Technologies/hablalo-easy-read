import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NARROW_SCREEN_QUERY } from "../src/components/SearchBox";
import { TOAST_DURATION_MS } from "../src/state/toastContext";
import { setMediaMatches } from "./matchMedia";
import { renderApp } from "./renderApp";

const LONG_PLACEHOLDER = "Pegá un texto, subí un PDF o dictá…";
const SHORT_PLACEHOLDER = "Pegá un texto o un PDF";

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
    expect(within(form).getByRole("button", { name: "Hacerlo fácil" })).toHaveAttribute(
      "type",
      "submit",
    );
    expect(queryBox()).toHaveAttribute("placeholder", LONG_PLACEHOLDER);
  });

  it("marks the 3c controls with aria-disabled and keeps the camera really disabled", async () => {
    const user = userEvent.setup();
    renderApp("es");
    for (const name of ["Agregar archivo", "Dictar", "Leémelo"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).not.toHaveAttribute("disabled");
      await user.click(button);
    }
    expect(screen.getByRole("button", { name: "Agregar archivo" })).toHaveAttribute(
      "title",
      "Agregar archivo",
    );
    expect(screen.getByRole("button", { name: "Agregar archivo" })).not.toHaveAttribute(
      "aria-haspopup",
    );
    expect(screen.getByRole("button", { name: "Dictar" })).toHaveAttribute("title", "Dictar");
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
      if (via === "button") await user.click(screen.getByRole("button", { name: "Hacerlo fácil" }));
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
