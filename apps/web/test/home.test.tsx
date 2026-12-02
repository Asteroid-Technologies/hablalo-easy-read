import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PREFS_STORAGE_KEY } from "../src/lib/prefs";
import { renderApp } from "./renderApp";

function storedLang(): unknown {
  const raw = localStorage.getItem(PREFS_STORAGE_KEY);
  return raw === null ? undefined : (JSON.parse(raw) as { lang?: unknown }).lang;
}

describe("Home", () => {
  it("shows the brand heading, tagline and footer in Spanish", () => {
    renderApp("es");
    expect(
      screen.getByRole("heading", { level: 1, name: "Háblalo Easy Read" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cualquier texto, en lectura fácil con pictogramas"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Pictogramas: Sergio Palao para ARASAAC (Gobierno de Aragón), licencia CC BY-NC-SA.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Código abierto · Apache 2.0")).toBeInTheDocument();
  });

  it("names the accessibility button and toggles aria-expanded without aria-controls", async () => {
    renderApp("es");
    const button = screen.getByRole("button", { name: "Accesibilidad" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});

describe("LanguageSwitcher", () => {
  it("offers only the other two languages, labelled in their own language", () => {
    renderApp("es");
    const group = screen.getByRole("group", { name: "Disponible en:" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Português", "English"]);
    expect(buttons.map((button) => button.getAttribute("lang"))).toEqual(["pt", "en"]);
    expect(group).toHaveTextContent("Disponible en: Português · English");
  });

  it("switches language, updates texts, html[lang] and persists it", async () => {
    renderApp("es");
    await userEvent.click(screen.getByRole("button", { name: "English" }));

    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByText("Any text, turned into easy read with pictograms")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accessibility" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Available in:" })).toBeInTheDocument();
    expect(screen.getByText("Open source · Apache 2.0")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Pictograms: Sergio Palao for ARASAAC (Government of Aragón), CC BY-NC-SA licence.",
      ),
    ).toBeInTheDocument();
    expect(storedLang()).toBe("en");
  });

  it("moves focus to the previous language after a change", async () => {
    renderApp("es");
    await userEvent.click(screen.getByRole("button", { name: "Português" }));
    expect(screen.getByRole("button", { name: "Español" })).toHaveFocus();
    expect(storedLang()).toBe("pt");
  });
});
