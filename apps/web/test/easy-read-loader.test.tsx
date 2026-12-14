import type { Lang } from "@hablalo/easy-read";
import { act, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EasyReadLoader,
  LOADER_PICTOS,
  SLOW_HINT_MS,
  type LoaderStep,
} from "../src/components/EasyReadLoader";
import { createI18n } from "../src/i18n";

interface LoaderProps {
  readonly step: LoaderStep;
  readonly aiDown?: boolean;
  readonly found?: number;
  readonly total?: number;
  readonly voicesReady?: boolean;
}

function renderLoader(
  { step, aiDown = false, found = 0, total = 0, voicesReady = false }: LoaderProps,
  lang: Lang = "es",
) {
  const i18n = createI18n(lang);
  return render(
    <I18nextProvider i18n={i18n}>
      <EasyReadLoader
        step={step}
        aiDown={aiDown}
        found={found}
        total={total}
        voicesReady={voicesReady}
      />
    </I18nextProvider>,
  );
}

function stepStates(): (string | null)[] {
  return [...document.querySelectorAll(".erl li")].map((item) => item.getAttribute("data-state"));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("EasyReadLoader", () => {
  it("marks the steps before the current one as done and announces the current one", () => {
    renderLoader({ step: "simplify" });
    expect(screen.getByRole("region", { name: "Estamos preparando tu texto" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(stepStates()).toEqual(["done", "active", "pending", "pending"]);
    expect(document.querySelector('li[aria-current="step"]')).toHaveTextContent(
      "Hacemos el texto más simple.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Hacemos el texto más simple.");
  });

  it("shows the ARASAAC pictograms as decoration and the attribution", () => {
    renderLoader({ step: "simplify" });
    const sources = [...document.querySelectorAll<HTMLImageElement>(".erl li img")].map((image) =>
      image.getAttribute("src"),
    );
    expect(sources).toEqual(
      [LOADER_PICTOS.read, LOADER_PICTOS.simplify, LOADER_PICTOS.pictos, LOADER_PICTOS.voices].map(
        (id) => `https://static.arasaac.org/pictograms/${String(id)}/${String(id)}_300.png`,
      ),
    );
    for (const image of document.querySelectorAll(".erl img")) {
      expect(image).toHaveAttribute("alt", "");
    }
    expect(document.querySelector(".erl .credit")).toHaveTextContent("ARASAAC");
  });

  it("counts the pictograms and fills the bar", () => {
    renderLoader({ step: "pictos", found: 3, total: 8 }, "pt");
    expect(stepStates()).toEqual(["done", "done", "active", "pending"]);
    expect(screen.getByText("Encontramos 3 de 8 pictogramas.")).toBeInTheDocument();
    const bar = document.querySelector(".erl .bar");
    expect(bar).not.toHaveAttribute("data-indeterminate");
    expect(bar?.querySelector("span")).toHaveStyle({ width: "37.5%" });
  });

  it("shows the voice step as done once the voices are loaded", () => {
    renderLoader({ step: "simplify", voicesReady: true });
    expect(stepStates()).toEqual(["done", "active", "pending", "done"]);
  });

  it("waits for the voices after the pictograms", () => {
    renderLoader({ step: "voices", found: 8, total: 8 });
    expect(stepStates()).toEqual(["done", "done", "done", "active"]);
    expect(screen.getByRole("status")).toHaveTextContent("Preparamos la voz.");
    expect(document.querySelector(".erl .bar")).toHaveAttribute("data-indeterminate");
  });

  it("keeps the bar indeterminate while it simplifies", () => {
    renderLoader({ step: "simplify" });
    expect(document.querySelector(".erl .bar")).toHaveAttribute("data-indeterminate");
    expect(screen.queryByText(/Encontramos/)).toBeNull();
  });

  it("asks to wait only after a while in the simplify step", () => {
    vi.useFakeTimers();
    renderLoader({ step: "simplify" });
    act(() => {
      vi.advanceTimersByTime(SLOW_HINT_MS - 1);
    });
    expect(screen.queryByText("Esto puede tardar un poco. Esperá, por favor.")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText("Esto puede tardar un poco. Esperá, por favor.")).toBeInTheDocument();
  });

  it("explains the version without AI", () => {
    renderLoader({ step: "pictos", aiDown: true, total: 2 }, "en");
    expect(screen.getByText("Artificial intelligence is not available.")).toBeInTheDocument();
    expect(
      screen.getByText("We make the text simpler, without artificial intelligence."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
