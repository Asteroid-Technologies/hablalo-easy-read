import type { Lang } from "@hablalo/easy-read";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EXAMPLES } from "../src/lib/examples";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import type { SimplifyOutcome } from "../src/lib/simplify";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

const CHILD_RIGHTS = "Derechos del niño";

function lines(lang: Lang = "es", level: "easy" | "very" = "easy"): string[] {
  return (EXAMPLES[lang][1]?.[level] ?? []).map((line) => line.text);
}

function cardsView(name = "Tarjetas"): HTMLElement {
  return screen.getByRole("region", { name });
}

function counter(): string {
  return cardsView().querySelector('.counter [aria-hidden="true"]')?.textContent ?? "";
}

function cardText(): string {
  return cardsView().querySelector(".card p")?.textContent ?? "";
}

function list(): HTMLElement {
  const element = document.querySelector<HTMLElement>("main ol.easy");
  if (!element) throw new Error("Missing list.");
  return element;
}

function viewButton(name: string): HTMLElement {
  return within(screen.getByRole("group", { name: "Ver como" })).getByRole("button", { name });
}

async function showResults(user: ReturnType<typeof userEvent.setup>, lang: Lang = "es") {
  await user.click(screen.getByRole("button", { name: EXAMPLES[lang][1]?.label ?? CHILD_RIGHTS }));
  await waitFor(() => {
    expect(document.querySelectorAll("ol.easy li")).toHaveLength(lines(lang).length);
  });
}

describe("Cards view", () => {
  it("shows the first card inside the results by default, without a dialog and silent", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);

    const view = cardsView();
    expect(view.tagName).toBe("SECTION");
    expect(view).toHaveClass("cards-view");
    expect(view.closest(".results")).not.toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    for (const selector of ["header", "main", "footer"]) {
      expect(document.querySelector(selector)).not.toHaveAttribute("inert");
    }
    expect(within(view).queryByRole("button", { name: "Cerrar" })).toBeNull();
    expect(cardText()).toBe(lines()[0]);
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
    expect(view.querySelector(".counter .sr")).toHaveTextContent(
      `Tarjeta 1 de ${String(lines().length)}`,
    );
    expect(view.querySelector(".card .pictos")).toHaveAttribute("aria-hidden", "true");
    expect(view.querySelectorAll(".card .picto").length).toBeGreaterThan(0);
    expect(view.querySelector(".card p")).toHaveAttribute("aria-live", "polite");
    expect(view.querySelector(".card p")).not.toHaveAttribute("lang");
    expect(list()).not.toBeVisible();
    expect(list()).toHaveAttribute("hidden");
    expect(document.querySelector("p.status")).toHaveFocus();
    expect(speech.said()).toHaveLength(0);
  });

  it("moves with the buttons and the arrows, clamped, reading every change", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    const count = lines().length;
    const previous = within(cardsView()).getByRole("button", { name: "Anterior" });
    const next = within(cardsView()).getByRole("button", { name: "Siguiente" });

    await user.click(previous);
    expect(counter()).toBe(`1 / ${String(count)}`);
    expect(previous).not.toBeDisabled();

    await user.click(next);
    expect(counter()).toBe(`2 / ${String(count)}`);
    expect(cardText()).toBe(lines()[1]);
    expect(next).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(counter()).toBe(`3 / ${String(count)}`);
    await user.keyboard("{ArrowLeft}");
    expect(counter()).toBe(`2 / ${String(count)}`);
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(counter()).toBe(`2 / ${String(count)}`);

    for (let step = 0; step < count + 2; step += 1) await user.keyboard("{ArrowRight}");
    expect(counter()).toBe(`${String(count)} / ${String(count)}`);
    expect(next).not.toBeDisabled();

    const texts = speech.said().map((utterance) => utterance.text);
    expect(texts.at(-1)).toBe(lines().at(-1));
    expect(texts.at(-2)).toBe(lines().at(-1));
    expect(texts.slice(0, 3)).toEqual([lines()[0], lines()[1], lines()[2]]);
  });

  it("reads the first card before moving when it was not heard yet", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    const next = within(cardsView()).getByRole("button", { name: "Siguiente" });

    await user.click(next);
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
    expect(speech.said().map((utterance) => utterance.text)).toEqual([lines()[0]]);

    await user.click(next);
    expect(counter()).toBe(`2 / ${String(lines().length)}`);
    expect(speech.said().map((utterance) => utterance.text)).toEqual([lines()[0], lines()[1]]);
  });

  it("ignores the arrows while the focus is outside the cards", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    screen.getByRole("textbox").focus();
    await user.keyboard("{ArrowRight}");
    viewButton("Tarjetas").focus();
    await user.keyboard("{ArrowRight}");
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
    expect(speech.said()).toHaveLength(0);
  });

  it("is in the tab order after the tools: Anterior, then Siguiente", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    within(screen.getByRole("group", { name: "Nivel de lectura" }))
      .getByRole("button", { name: "Muy simple" })
      .focus();
    await user.tab();
    expect(within(cardsView()).getByRole("button", { name: "Anterior" })).toHaveFocus();
    await user.tab();
    expect(within(cardsView()).getByRole("button", { name: "Siguiente" })).toHaveFocus();
  });

  it("does not show a card while there are no lines", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const simplifier = vi.fn(() => new Promise<SimplifyOutcome>(() => undefined));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), "Un texto.{Enter}");
    expect(screen.queryByRole("region", { name: "Tarjetas" })).toBeNull();
    expect(document.querySelector(".cards-nav")).toBeNull();
    expect(document.querySelector(".erl [role=status]")).toHaveTextContent(
      "Hacemos el texto más simple.",
    );
    expect(speech.said()).toHaveLength(0);
  });

  it("uses the English names", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("en");
    await showResults(user, "en");
    const view = cardsView("Cards");
    expect(within(view).getByRole("button", { name: "Previous" })).toBeInTheDocument();
    expect(within(view).getByRole("button", { name: "Next" })).toBeInTheDocument();
    expect(view.querySelector(".counter .sr")).toHaveTextContent(
      `Card 1 of ${String(lines("en").length)}`,
    );
    const group = screen.getByRole("group", { name: "Show as" });
    expect(within(group).getByRole("button", { name: "Cards" })).toBeInTheDocument();
    expect(within(group).getByRole("button", { name: "List" })).toBeInTheDocument();
  });

  it("marks the card text with the lines language when it differs from the interface", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("pt");
    await user.click(screen.getByRole("textbox"));
    await user.paste(EXAMPLES.es[1]?.text ?? "");
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(document.querySelectorAll("ol.easy li").length).toBeGreaterThan(0);
    });
    expect(cardsView("Cartões").querySelector(".card p")).toHaveAttribute("lang", "es");
  });

  it("moves without speechSynthesis and stays silent", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await showResults(user);
    await user.click(within(cardsView()).getByRole("button", { name: "Siguiente" }));
    expect(cardText()).toBe(lines()[1]);
    expect(document.querySelector(".toast")).toHaveTextContent("");
  });
});

describe("View switch", () => {
  it("is a pressed group between print and the level, with an icon and a visible label", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    const group = screen.getByRole("group", { name: "Ver como" });
    expect(group).toHaveClass("seg", "view-switch");
    expect(group).toHaveAttribute("title", "Ver como");
    const tools = group.closest(".tools");
    const names = [...(tools?.querySelectorAll("button") ?? [])].map((button) =>
      button.textContent.trim(),
    );
    expect(names).toEqual([
      "EscucharParar",
      "Imprimir",
      "Tarjetas",
      "Lista",
      "Simple",
      "Muy simple",
    ]);
    expect(viewButton("Tarjetas")).toHaveAttribute("aria-pressed", "true");
    expect(viewButton("Lista")).toHaveAttribute("aria-pressed", "false");
    for (const name of ["Tarjetas", "Lista"]) {
      const button = viewButton(name);
      expect(button).toHaveAttribute("type", "button");
      expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.queryAllByRole("button", { name: "Tarjetas" })).toHaveLength(1);
  });

  it("shows the list and goes back to the same card, keeping the focus on the pressed button", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    const next = within(cardsView()).getByRole("button", { name: "Siguiente" });
    await user.click(next);
    await user.click(next);
    const spoken = speech.said().length;

    await user.click(viewButton("Lista"));
    expect(viewButton("Lista")).toHaveAttribute("aria-pressed", "true");
    expect(viewButton("Lista")).toHaveFocus();
    expect(screen.queryByRole("region", { name: "Tarjetas" })).toBeNull();
    expect(list()).toBeVisible();
    expect(list()).not.toHaveAttribute("hidden");

    await user.click(viewButton("Tarjetas"));
    expect(viewButton("Tarjetas")).toHaveAttribute("aria-pressed", "true");
    expect(viewButton("Tarjetas")).toHaveFocus();
    expect(counter()).toBe(`2 / ${String(lines().length)}`);
    expect(speech.said()).toHaveLength(spoken);
  });

  it("keeps the list after a level change and the cards restart on the first card", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    await user.click(within(cardsView()).getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Muy simple" }));
    await waitFor(() => {
      expect(cardText()).toBe(lines("es", "very")[0]);
    });

    await user.click(viewButton("Lista"));
    await user.click(screen.getByRole("button", { name: "Simple" }));
    await waitFor(() => {
      expect(document.querySelectorAll("ol.easy li")).toHaveLength(lines().length);
    });
    expect(viewButton("Lista")).toHaveAttribute("aria-pressed", "true");
    expect(list()).toBeVisible();
    expect(screen.queryByRole("region", { name: "Tarjetas" })).toBeNull();
  });
});

describe("Cards while listening", () => {
  it("follows the line being read and stays on the last one when stopped", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said().map((utterance) => utterance.text)).toEqual(lines());

    speech.start(speech.said()[0]);
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
    expect(cardsView().querySelector(".card")).toHaveClass("speaking");
    speech.start(speech.said()[2]);
    expect(cardText()).toBe(lines()[2]);
    expect(cardsView().querySelector(".card")).toHaveClass("speaking");

    await user.click(screen.getByRole("button", { name: "Parar" }));
    expect(cardText()).toBe(lines()[2]);
    expect(cardsView().querySelector(".card")).not.toHaveClass("speaking");
  });

  it("does not move the hidden card while the list is shown", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showResults(user);
    await user.click(viewButton("Lista"));
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    speech.start(speech.said()[2]);
    expect(document.querySelectorAll("ol.easy li")[2]).toHaveClass("speaking");
    await user.click(screen.getByRole("button", { name: "Parar" }));
    await user.click(viewButton("Tarjetas"));
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
  });
});
