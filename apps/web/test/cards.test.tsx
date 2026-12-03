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

function lines(lang: Lang = "es"): string[] {
  return (EXAMPLES[lang][1]?.easy ?? []).map((line) => line.text);
}

function dialog(): HTMLElement {
  return screen.getByRole("dialog");
}

function counter(): string {
  return dialog().querySelector(".counter")?.textContent ?? "";
}

function cardText(): string {
  return dialog().querySelector(".card p")?.textContent ?? "";
}

async function openCards(user: ReturnType<typeof userEvent.setup>, lang: Lang = "es") {
  await user.click(screen.getByRole("button", { name: EXAMPLES[lang][1]?.label ?? CHILD_RIGHTS }));
  await waitFor(() => {
    expect(document.querySelectorAll("ol.easy li")).toHaveLength(lines(lang).length);
  });
  const cardsButton = screen.getByRole("button", { name: lang === "en" ? "Cards" : "Tarjetas" });
  await user.click(cardsButton);
  return cardsButton;
}

describe("Cards mode", () => {
  it("opens on the first card after the footer, reads it and focuses Siguiente", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await openCards(user);

    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(dialog()).toHaveAccessibleName("Tarjetas");
    expect(dialog()).toHaveClass("cards");
    expect(dialog().closest("main")).toBeNull();
    const footer = document.querySelector("footer");
    expect(
      (footer?.compareDocumentPosition(dialog()) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(cardText()).toBe(lines()[0]);
    expect(counter()).toBe(`1 / ${String(lines().length)}`);
    expect(dialog().querySelector(".card .pictos")).toHaveAttribute("aria-hidden", "true");
    expect(dialog().querySelectorAll(".card .picto").length).toBeGreaterThan(0);
    expect(dialog().querySelector(".card p")).toHaveAttribute("aria-live", "polite");
    expect(within(dialog()).getByRole("button", { name: "Siguiente" })).toHaveFocus();
    expect(speech.said().map((utterance) => utterance.text)).toEqual([lines()[0]]);
    expect(speech.said()[0]?.lang).toBe("es-AR");
  });

  it("moves with the buttons and the arrows, clamped, reading every change", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await openCards(user);
    const count = lines().length;
    const previous = within(dialog()).getByRole("button", { name: "Anterior" });
    const next = within(dialog()).getByRole("button", { name: "Siguiente" });

    await user.click(previous);
    expect(counter()).toBe(`1 / ${String(count)}`);
    expect(previous).not.toBeDisabled();

    await user.click(next);
    expect(counter()).toBe(`2 / ${String(count)}`);
    expect(cardText()).toBe(lines()[1]);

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
    expect(texts.slice(0, 3)).toEqual([lines()[0], lines()[0], lines()[1]]);
  });

  it("traps the focus and makes header, main and footer inert", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("es");
    await openCards(user);
    for (const selector of ["header", "main", "footer"]) {
      expect(document.querySelector(selector)).toHaveAttribute("inert");
    }
    const close = within(dialog()).getByRole("button", { name: "Cerrar" });
    const previous = within(dialog()).getByRole("button", { name: "Anterior" });
    const next = within(dialog()).getByRole("button", { name: "Siguiente" });

    await user.tab();
    expect(close).toHaveFocus();
    await user.tab();
    expect(previous).toHaveFocus();
    await user.tab();
    expect(next).toHaveFocus();
    await user.tab({ shift: true });
    expect(previous).toHaveFocus();
    await user.tab({ shift: true });
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(next).toHaveFocus();
  });

  it.each(["Escape", "close button"])(
    "closes with %s, cancels the voice and focuses Tarjetas",
    async (via) => {
      const user = userEvent.setup();
      const speech = installSpeechSynthesis();
      renderApp("es");
      const cardsButton = await openCards(user);
      const cancels = speech.synth.cancel.mock.calls.length;
      if (via === "Escape") await user.keyboard("{Escape}");
      else await user.click(within(dialog()).getByRole("button", { name: "Cerrar" }));

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(cancels);
      expect(cardsButton).toHaveFocus();
      for (const selector of ["header", "main", "footer"]) {
        expect(document.querySelector(selector)).not.toHaveAttribute("inert");
      }
    },
  );

  it("does not open while there are no lines", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    const simplifier = vi.fn(() => new Promise<SimplifyOutcome>(() => undefined));
    renderApp("es", DEFAULT_PREFS, { simplifier });
    await user.type(screen.getByRole("textbox"), "Un texto.{Enter}");
    await user.click(screen.getByRole("button", { name: "Tarjetas" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(speech.said()).toHaveLength(0);
  });

  it("uses the English names", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("en");
    await openCards(user, "en");
    expect(dialog()).toHaveAccessibleName("Cards");
    expect(within(dialog()).getByRole("button", { name: "Close" })).toHaveAttribute(
      "title",
      "Close",
    );
    expect(within(dialog()).getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(within(dialog()).getByRole("button", { name: "Next" })).toBeInTheDocument();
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
    await user.click(screen.getByRole("button", { name: "Cartões" }));
    expect(dialog().querySelector(".card p")).toHaveAttribute("lang", "es");
  });

  it("opens without speechSynthesis and stays silent", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await openCards(user);
    expect(cardText()).toBe(lines()[0]);
    expect(document.querySelector(".toast")).toHaveTextContent("");
  });
});
