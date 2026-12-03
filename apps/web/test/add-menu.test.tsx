import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";

const UPLOAD = "Subir PDF o TXT";
const PHOTO = "Foto de un papel (próximamente)";

function plus(): HTMLElement {
  return screen.getByRole("button", { name: "Agregar archivo" });
}

function fileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('.plus-wrap input[type="file"]');
  if (!input) throw new Error("Missing file input.");
  return input;
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

function queryBox(): HTMLTextAreaElement {
  return screen.getByRole("textbox");
}

function renderBasic() {
  return renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
}

describe("AddMenu", () => {
  it("is a menu button whose menu stays in the DOM, hidden while closed", () => {
    renderBasic();
    const menuId = plus().getAttribute("aria-controls") ?? "";
    const menu = document.getElementById(menuId);
    expect(menu).toHaveAttribute("role", "menu");
    expect(menu).toHaveAttribute("aria-label", "Agregar archivo");
    expect(menu).not.toBeVisible();
    expect(screen.queryByRole("menuitem")).toBeNull();
    const input = fileInput();
    expect(input).toHaveAttribute("accept", ".pdf,.txt,application/pdf,text/plain");
    expect(input).toHaveAttribute("tabindex", "-1");
    expect(input).toHaveAttribute("aria-hidden", "true");
    expect(input).toHaveClass("sr");
  });

  it("opens with a click and focuses the upload item", async () => {
    const user = userEvent.setup();
    renderBasic();
    await user.click(plus());
    expect(plus()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu", { name: "Agregar archivo" })).toBeVisible();
    expect(screen.getByRole("menuitem", { name: UPLOAD })).toHaveFocus();
    const photo = screen.getByRole("menuitem", { name: PHOTO });
    expect(photo).toHaveAttribute("aria-disabled", "true");
    expect(photo).not.toBeDisabled();
    expect(screen.getAllByRole("menuitem").every((item) => item.tabIndex === -1)).toBe(true);

    await user.click(plus());
    expect(plus()).toHaveAttribute("aria-expanded", "false");
  });

  it.each(["{Enter}", " ", "{ArrowDown}"])("opens with %s on the first item", async (key) => {
    const user = userEvent.setup();
    renderBasic();
    plus().focus();
    await user.keyboard(key);
    expect(plus()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: UPLOAD })).toHaveFocus();
  });

  it("opens with ArrowUp on the last item", async () => {
    const user = userEvent.setup();
    renderBasic();
    plus().focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: PHOTO })).toHaveFocus();
  });

  it("moves with the arrows, Home and End, and closes with Escape on the plus button", async () => {
    const user = userEvent.setup();
    renderBasic();
    await user.click(plus());
    const upload = screen.getByRole("menuitem", { name: UPLOAD });
    const photo = screen.getByRole("menuitem", { name: PHOTO });

    await user.keyboard("{ArrowDown}");
    expect(photo).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(upload).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(photo).toHaveFocus();
    await user.keyboard("{Home}");
    expect(upload).toHaveFocus();
    await user.keyboard("{End}");
    expect(photo).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(plus()).toHaveAttribute("aria-expanded", "false");
    expect(plus()).toHaveFocus();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes with Tab and with a pointer down outside", async () => {
    const user = userEvent.setup();
    renderBasic();
    await user.click(plus());
    await user.keyboard("{Tab}");
    expect(plus()).toHaveAttribute("aria-expanded", "false");

    await user.click(plus());
    expect(plus()).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("heading", { level: 1 }));
    expect(plus()).toHaveAttribute("aria-expanded", "false");
  });

  it("does nothing when the photo item is activated", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLInputElement.prototype, "click");
    renderBasic();
    await user.click(plus());
    await user.click(screen.getByRole("menuitem", { name: PHOTO }));
    await user.keyboard("{Enter}");
    expect(click).not.toHaveBeenCalled();
    expect(plus()).toHaveAttribute("aria-expanded", "true");
    expect(toast()).toHaveTextContent("");
  });

  it("closes, focuses the plus button and opens the file picker from the upload item", async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (
      this: HTMLInputElement,
    ) {
      order.push(document.activeElement === plus() ? "click with focus on plus" : "click");
    });
    renderBasic();
    await user.click(plus());
    await user.click(screen.getByRole("menuitem", { name: UPLOAD }));
    expect(order).toEqual(["click with focus on plus"]);
    expect(plus()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Importing a file", () => {
  it("reads a TXT, fills the box with the trimmed text and runs", async () => {
    const user = userEvent.setup();
    renderBasic();
    await user.upload(
      fileInput(),
      new File(["  Primera frase larga. Segunda frase larga.\n"], "nota.txt", {
        type: "text/plain",
      }),
    );
    expect(toast()).toHaveTextContent("Leyendo el archivo…");
    await waitFor(() => {
      expect(document.body).toHaveClass("has-results");
    });
    expect(queryBox()).toHaveValue("Primera frase larga. Segunda frase larga.");
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("2 frases fáciles");
    });
    expect(document.querySelector("p.status")).toHaveFocus();
    expect(fileInput().value).toBe("");
  });

  it("moves focus to the status when a file is read from the results view", async () => {
    const user = userEvent.setup();
    renderBasic();
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    plus().focus();
    await user.upload(
      fileInput(),
      new File(["Otro texto largo."], "b.txt", { type: "text/plain" }),
    );
    await waitFor(() => {
      expect(queryBox()).toHaveValue("Otro texto largo.");
    });
    expect(document.querySelector("p.status")).toHaveFocus();
  });

  it("processes the same file twice in a row", async () => {
    const user = userEvent.setup();
    const simplifier = vi.fn(createSimplifier(""));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    const file = new File(["Una frase de prueba."], "a.txt", { type: "text/plain" });
    await user.upload(fileInput(), file);
    await waitFor(() => {
      expect(simplifier).toHaveBeenCalledTimes(1);
    });
    await user.upload(fileInput(), file);
    await waitFor(() => {
      expect(simplifier).toHaveBeenCalledTimes(2);
    });
  });

  it.each([
    ["an unsupported type", new File(["PK"], "carta.docx", { type: "application/msword" })],
    ["an empty text", new File(["   "], "vacio.txt", { type: "text/plain" })],
  ])("shows fileErr for %s, keeps the box and focuses the plus button", async (_label, file) => {
    const user = userEvent.setup({ applyAccept: false });
    renderBasic();
    await user.type(queryBox(), "Texto previo");
    await user.upload(fileInput(), file);
    await waitFor(() => {
      expect(toast()).toHaveTextContent("No pude leer ese archivo.");
    });
    expect(queryBox()).toHaveValue("Texto previo");
    expect(plus()).toHaveFocus();
    expect(document.body).not.toHaveClass("has-results");
  });

  it("ignores a change without files", () => {
    renderBasic();
    act(() => {
      fireEvent.change(fileInput(), { target: { files: [] } });
    });
    expect(toast()).toHaveTextContent("");
  });
});
