import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  DARK_SCHEME_CLASS,
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  readStoredPrefs,
} from "../src/lib/prefs";
import { createSimplifier } from "../src/lib/simplifyService";
import { renderApp } from "./renderApp";
import { installSpeechSynthesis } from "./speechFakes";

function panelButton(name = "Accesibilidad"): HTMLElement {
  return screen.getByRole("button", { name });
}

function panel(): HTMLElement {
  const element = document.getElementById("panel");
  if (!element) throw new Error("Missing panel.");
  return element;
}

function stored(): unknown {
  return JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) ?? "null");
}

async function openPanel(user = userEvent.setup()) {
  await user.click(panelButton());
  return user;
}

describe("A11yPanel structure", () => {
  it("stays in the DOM hidden while closed, after the top bar and outside main", () => {
    renderApp("es");
    expect(panel()).not.toBeVisible();
    expect(panel()).toHaveAttribute("role", "dialog");
    expect(panel()).not.toHaveAttribute("aria-modal");
    expect(panel()).toHaveAttribute("tabindex", "-1");
    expect(panel().closest("main")).toBeNull();
    expect(panel().previousElementSibling).toHaveClass("topbar");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens below the button with the title and the five rows, focusing the active size", async () => {
    renderApp("es");
    await openPanel();
    const dialog = screen.getByRole("dialog", { name: "Accesibilidad" });
    expect(dialog).toBe(panel());
    expect(panelButton()).toHaveAttribute("aria-expanded", "true");
    expect(within(dialog).getByRole("heading", { level: 2, name: "Accesibilidad" })).toBeVisible();
    expect(dialog.querySelectorAll(".row")).toHaveLength(5);
    const sizes = within(dialog).getByRole("group", { name: "Tamaño de letra" });
    expect(
      within(sizes)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["A", "A", "A"]);
    expect(within(dialog).getByRole("switch", { name: "Alto contraste" })).toBeVisible();
    expect(within(dialog).getByRole("switch", { name: "Modo oscuro" })).toBeVisible();
    expect(within(dialog).getByRole("switch", { name: "Letra más fácil de leer" })).toBeVisible();
    expect(within(dialog).getByRole("slider", { name: "Velocidad de la voz" })).toHaveValue("0.9");
    expect(within(dialog).getByRole("button", { name: "Tamaño normal" })).toHaveFocus();
  });

  it("focuses the size that is active when it opens", async () => {
    renderApp("es", { ...DEFAULT_PREFS, fs: 2 });
    await openPanel();
    expect(screen.getByRole("button", { name: "Tamaño muy grande" })).toHaveFocus();
  });

  it.each([
    ["en", "Accessibility", ["Normal size", "Large size", "Extra large size"]],
    ["pt", "Acessibilidade", ["Tamanho normal", "Tamanho grande", "Tamanho muito grande"]],
  ] as const)("names the size buttons in %s", async (lang, title, names) => {
    const { i18n } = renderApp(lang);
    expect(i18n.t("a11y")).toBe(title);
    await userEvent.click(panelButton(title));
    for (const name of names) expect(screen.getByRole("button", { name })).toBeVisible();
  });
});

describe("A11yPanel closing", () => {
  it("closes with Escape and returns focus to the button when focus was inside", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.keyboard("{Escape}");
    expect(panel()).not.toBeVisible();
    expect(panelButton()).toHaveAttribute("aria-expanded", "false");
    expect(panelButton()).toHaveFocus();
  });

  it("closes with Escape without moving focus when focus was outside", async () => {
    renderApp("es");
    const user = await openPanel();
    screen.getByRole("textbox").focus();
    await user.keyboard("{Escape}");
    expect(panel()).not.toBeVisible();
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("closes with a click outside, but not with a click inside", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.click(screen.getByRole("heading", { level: 2, name: "Accesibilidad" }));
    expect(panel()).toBeVisible();
    await user.click(screen.getByRole("heading", { level: 1 }));
    expect(panel()).not.toBeVisible();
  });

  it("closes when the button is pressed again", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.click(panelButton());
    expect(panel()).not.toBeVisible();
    expect(panelButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when Tab leaves the panel, and stays open when Shift+Tab goes back to the button", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.tab({ shift: true });
    expect(panelButton()).toHaveFocus();
    expect(panel()).toBeVisible();
    screen.getByRole("slider").focus();
    await user.tab();
    expect(panel()).not.toBeVisible();
    expect(document.activeElement).not.toBe(panelButton());
  });

  it("closes when the How it works window opens", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.click(screen.getByRole("button", { name: "¿Cómo funciona?" }));
    expect(panel()).not.toBeVisible();
    expect(screen.getByRole("dialog", { name: "¿Cómo funciona?" })).toBeInTheDocument();
  });
});

describe("A11yPanel preferences", () => {
  it("changes the text size on html and marks only the chosen A", async () => {
    renderApp("es");
    const user = await openPanel();
    const normal = screen.getByRole("button", { name: "Tamaño normal" });
    const large = screen.getByRole("button", { name: "Tamaño grande" });
    const extraLarge = screen.getByRole("button", { name: "Tamaño muy grande" });
    const sizes = [normal, large, extraLarge];
    await user.click(large);
    expect(document.documentElement).toHaveClass("fs-1");
    expect(document.documentElement).not.toHaveClass("fs-2");
    expect(sizes.map((button) => button.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    await user.click(extraLarge);
    expect(document.documentElement).toHaveClass("fs-2");
    expect(document.documentElement).not.toHaveClass("fs-1");
    await user.click(normal);
    expect(document.documentElement).not.toHaveClass("fs-1", "fs-2");
    expect(normal).toHaveAttribute("aria-pressed", "true");
    expect(large).toHaveClass("fs-a1");
    expect(extraLarge).toHaveClass("fs-a2");
  });

  it.each([
    ["Alto contraste", "hc"],
    ["Modo oscuro", "dark"],
    ["Letra más fácil de leer", "dys"],
  ] as const)("toggles %s on body and back", async (name, className) => {
    renderApp("es");
    const user = await openPanel();
    const toggle = screen.getByRole("switch", { name });
    await user.click(toggle);
    expect(document.body).toHaveClass(className);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(stored()).toMatchObject({ [className]: true, lang: "es" });
    await user.click(toggle);
    expect(document.body).not.toHaveClass(className);
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("toggles a switch from its text label too", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.click(screen.getByText("Modo oscuro"));
    expect(screen.getByRole("switch", { name: "Modo oscuro" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("uses a dark color scheme on html for dark mode and high contrast", async () => {
    renderApp("es");
    const user = await openPanel();
    await user.click(screen.getByRole("switch", { name: "Modo oscuro" }));
    expect(document.documentElement).toHaveClass(DARK_SCHEME_CLASS);
    await user.click(screen.getByRole("switch", { name: "Alto contraste" }));
    await user.click(screen.getByRole("switch", { name: "Modo oscuro" }));
    expect(document.documentElement).toHaveClass(DARK_SCHEME_CLASS);
    await user.click(screen.getByRole("switch", { name: "Alto contraste" }));
    expect(document.documentElement).not.toHaveClass(DARK_SCHEME_CLASS);
  });

  it("saves the voice speed, announces it in the interface language and uses it for the next reading", async () => {
    const speech = installSpeechSynthesis();
    renderApp("es", DEFAULT_PREFS, { simplifier: createSimplifier("") });
    await openPanel();
    const slider = screen.getByRole("slider", { name: "Velocidad de la voz" });
    expect(slider).toHaveAttribute("aria-valuetext", "0,9");
    fireEvent.change(slider, { target: { value: "1.2" } });
    expect(slider).toHaveValue("1.2");
    expect(slider).toHaveAttribute("aria-valuetext", "1,2");
    expect(stored()).toEqual({ ...DEFAULT_PREFS, rate: 1.2, lang: "es" });

    const user = userEvent.setup();
    await user.click(screen.getByRole("heading", { level: 1 }));
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await user.click(await screen.findByRole("button", { name: "Escuchar" }));
    await waitFor(() => {
      expect(speech.said().length).toBeGreaterThan(0);
    });
    expect(speech.said().every((utterance) => utterance.rate === 1.2)).toBe(true);
  });

  it("shows the corrected values when the stored prefs are invalid", async () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ fs: 7, rate: 5, dark: true }));
    renderApp("es", readStoredPrefs().prefs);
    await openPanel();
    expect(screen.getByRole("button", { name: "Tamaño normal" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("slider")).toHaveValue("0.9");
    expect(screen.getByRole("switch", { name: "Modo oscuro" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
