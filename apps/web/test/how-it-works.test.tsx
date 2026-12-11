import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import rawExamples from "../src/examples/examples.json";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";

const HOW = "¿Cómo funciona?";

function howLink(name = HOW): HTMLElement {
  return screen.getByRole("button", { name });
}

function dialog(name = HOW): HTMLElement {
  return screen.getByRole("dialog", { name });
}

function partOf(container: HTMLElement, selector: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}.`);
  return element;
}

async function openHow(name = HOW) {
  const user = userEvent.setup();
  await user.click(howLink(name));
  return user;
}

describe("How it works link", () => {
  it("is the last item of the home, underlined button that opens a dialog", () => {
    renderApp("es");
    const link = howLink();
    expect(link).toHaveClass("how-link");
    expect(link).toHaveAttribute("type", "button");
    expect(link).toHaveAttribute("aria-haspopup", "dialog");
    expect(link.closest("section.home")?.lastElementChild).toBe(link);
    expect(link.previousElementSibling).toHaveClass("offered");
  });

  it("is not shown on the results view", async () => {
    const user = userEvent.setup();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    expect(screen.queryByRole("button", { name: HOW })).toBeNull();
  });
});

describe("How it works window", () => {
  it("shows the exact school example with local icons, without network, focusing the close button", async () => {
    renderApp("es");
    await openHow();
    const modal = dialog();
    const example = rawExamples.es[0];
    expect(modal).toHaveClass("modal");
    expect(modal).toHaveAttribute("aria-modal", "true");
    expect(modal).not.toHaveAttribute("title");
    expect(within(modal).getByText("Ejemplo")).toHaveClass("lbl");
    expect(modal.querySelector("blockquote")).toHaveTextContent(`“${example?.text ?? ""}”`);
    const arrow = modal.querySelector(".arrow");
    expect(arrow).toHaveTextContent("↓ Texto simplificado");
    expect(arrow?.querySelector('[aria-hidden="true"]')).toHaveTextContent("↓");
    const list = partOf(modal, "ol.easy.ex-lines");
    expect(list).toHaveAttribute("role", "list");
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.querySelector("span")?.textContent)).toEqual(
      example?.easy.map(([text]) => text),
    );
    expect(items[0]?.querySelector(".picto")).toHaveTextContent("LUN");
    expect(modal.querySelectorAll(".picto svg")).toHaveLength(3);
    expect(modal.querySelector(".picto img")).toBeNull();
    expect(within(modal).getByRole("button", { name: "Cerrar" })).toHaveFocus();
    expect(within(modal).getByRole("button", { name: "Cerrar" })).toHaveAttribute(
      "title",
      "Cerrar",
    );
    expect(within(modal).getByRole("button", { name: "Probalo con este texto" })).toHaveClass(
      "btn",
      "primary",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("explains the process step by step before the example", async () => {
    renderApp("es");
    await openHow();
    const modal = dialog();
    const title = within(modal).getByRole("heading", { level: 2, name: "Paso a paso" });
    expect(title).toHaveClass("how-title");
    const steps = partOf(modal, "ol.how-list");
    expect(steps).toHaveAttribute("role", "list");
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Escribí, pegá o dictá un texto. También podés subir un PDF.",
      "La IA lo cambia por frases cortas y simples.",
      "Cada frase tiene uno o dos pictogramas de ARASAAC.",
      "Si la IA no funciona, igual ves una versión básica.",
      "Podés escucharlo, verlo en tarjetas o imprimirlo.",
    ]);
    const privacy = partOf(modal, "p.how-privacy");
    expect(privacy).toHaveTextContent(
      "Tu texto no se guarda. Los archivos se leen en tu dispositivo.",
    );
    const order = [title, steps, privacy, partOf(modal, ".ex-card")];
    for (const [index, element] of order.slice(1).entries()) {
      const before = order[index];
      expect(
        (before?.compareDocumentPosition(element) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(modal).toHaveAccessibleName(HOW);
  });

  it("is placed after the footer and makes header, main and footer inert", async () => {
    renderApp("es");
    await openHow();
    const footer = screen.getByRole("contentinfo", { hidden: true });
    expect(footer.nextElementSibling).toBe(dialog());
    for (const selector of ["header", "main", "footer"]) {
      expect(document.querySelector(selector)).toHaveAttribute("inert");
    }
  });

  it("keeps Tab between the close button and the try button", async () => {
    renderApp("es");
    const user = await openHow();
    const close = screen.getByRole("button", { name: "Cerrar" });
    const tryIt = screen.getByRole("button", { name: "Probalo con este texto" });
    await user.tab();
    expect(tryIt).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(tryIt).toHaveFocus();
  });

  it.each([
    ["Escape", async (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
    [
      "the close button",
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole("button", { name: "Cerrar" })),
    ],
    [
      "a click on the backdrop",
      async (user: ReturnType<typeof userEvent.setup>) => user.click(dialog()),
    ],
  ])("closes with %s and returns focus to the link", async (_label, close) => {
    renderApp("es");
    const user = await openHow();
    await close(user);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(howLink()).toHaveFocus();
    expect(document.querySelector("main")).not.toHaveAttribute("inert");
  });

  it("stays open with a click inside the box", async () => {
    renderApp("es");
    const user = await openHow();
    await user.click(partOf(dialog(), ".ex-card"));
    fireEvent.click(partOf(dialog(), ".modal-box"));
    expect(dialog()).toBeInTheDocument();
  });

  it("runs the example with its manual lines, without the API, and focuses the status", async () => {
    renderApp("es");
    const user = await openHow();
    await user.click(screen.getByRole("button", { name: "Probalo con este texto" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("textbox")).toHaveValue(rawExamples.es[0]?.text);
    await waitFor(() => {
      expect(document.querySelector("p.status")).toHaveTextContent("2 frases simples");
    });
    expect(
      [...document.querySelectorAll("ol.easy li span")].map((span) => span.textContent),
    ).toEqual(rawExamples.es[0]?.easy.map(([text]) => text));
    expect(document.querySelector("p.status")).toHaveFocus();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["pt", "Como funciona?", "SEG", "Fechar"],
    ["en", "How does it work?", "MON", "Close"],
  ] as const)("shows the %s example and window name", async (lang, name, day, close) => {
    renderApp(lang);
    await openHow(name);
    const modal = dialog(name);
    const example = rawExamples[lang][0];
    expect(modal.querySelector("blockquote")).toHaveTextContent(`“${example?.text ?? ""}”`);
    expect(modal.querySelector(".picto")).toHaveTextContent(day);
    expect(within(modal).getByRole("button", { name: close })).toHaveFocus();
  });

  it("follows a language change while open", async () => {
    const { i18n } = renderApp("es");
    await openHow();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    const modal = dialog("How does it work?");
    expect(modal.querySelector("blockquote")).toHaveTextContent(rawExamples.en[0]?.text ?? "");
    expect(within(modal).getByRole("heading", { name: "Step by step" })).toBeInTheDocument();
    expect(modal.querySelector("ol.how-list li")).toHaveTextContent(
      "Type, paste or dictate a text. You can also upload a PDF.",
    );
    expect(modal.querySelector("p.how-privacy")).toHaveTextContent(
      "Your text is not saved. Files are read on your device.",
    );
    await act(async () => {
      await i18n.changeLanguage("pt");
    });
    expect(
      within(dialog("Como funciona?")).getByRole("heading", { name: "Passo a passo" }),
    ).toBeInTheDocument();
  });
});
