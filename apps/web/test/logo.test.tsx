import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Logo } from "../src/components/Logo";
import { createI18n } from "../src/i18n";

function renderSmallLogo(lang: "es" | "pt" | "en" = "es") {
  const onHome = vi.fn();
  render(
    <I18nextProvider i18n={createI18n(lang)}>
      <Logo size="small" onHome={onHome} />
    </I18nextProvider>,
  );
  return { onHome, link: screen.getByRole("link") };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("Logo large", () => {
  it("is a level 1 heading named after the brand with decorative art hidden", () => {
    render(
      <I18nextProvider i18n={createI18n("en")}>
        <Logo size="large" />
      </I18nextProvider>,
    );
    const heading = screen.getByRole("heading", { level: 1, name: "Háblalo Easy Read" });
    expect(heading).toHaveClass("logo");
    expect(heading.querySelector(".wordmark")).toHaveAttribute("aria-hidden", "true");
    expect(heading.querySelector(".er")).toHaveAttribute("aria-hidden", "true");
    expect(heading.querySelector(".er")).toHaveTextContent("Easy Read");
  });
});

describe("Logo small", () => {
  it.each([
    ["es", "Háblalo Easy Read · Inicio"],
    ["pt", "Háblalo Easy Read · Início"],
    ["en", "Háblalo Easy Read · Home"],
  ] as const)("is a real link with a translated name in %s", (lang, name) => {
    const { link } = renderSmallLogo(lang);
    expect(link).toHaveAccessibleName(name);
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("logo", "logo-small");
  });

  it("goes home on a plain click and on Enter", async () => {
    const user = userEvent.setup();
    const { onHome, link } = renderSmallLogo();
    await user.click(link);
    expect(onHome).toHaveBeenCalledTimes(1);
    link.focus();
    await user.keyboard("{Enter}");
    expect(onHome).toHaveBeenCalledTimes(2);
  });

  it("lets the browser handle modified clicks such as opening a new tab", () => {
    const { onHome, link } = renderSmallLogo();
    const notPrevented = fireEvent.click(link, { ctrlKey: true });
    expect(notPrevented).toBe(true);
    expect(onHome).not.toHaveBeenCalled();
  });

  it("prevents the navigation on a plain click", () => {
    const { onHome, link } = renderSmallLogo();
    const notPrevented = fireEvent.click(link, { button: 0 });
    expect(notPrevented).toBe(false);
    expect(onHome).toHaveBeenCalledTimes(1);
  });
});
