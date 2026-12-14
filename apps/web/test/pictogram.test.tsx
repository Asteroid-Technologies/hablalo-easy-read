import type { Lang, PictogramFinder } from "@hablalo/easy-read";
import { render, screen, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { Pictogram } from "../src/components/Pictogram";
import { PictogramLine } from "../src/components/PictogramLine";
import { createI18n } from "../src/i18n";
import {
  createPictogramSource,
  pictogramQueries,
  type PictogramSource,
} from "../src/lib/pictograms";

const IMAGE_URL = "https://static.arasaac.org/pictograms/2398/2398_300.png";

function fakeSource(url: string | null, preload = vi.fn(() => Promise.resolve())) {
  const find = vi.fn<PictogramFinder["find"]>(() => Promise.resolve(url));
  return { source: createPictogramSource({ finder: { find }, preload }), find, preload };
}

function renderPicto(keyword: string, lang: Lang, source: PictogramSource, lineText = "Hola.") {
  return render(
    <I18nextProvider i18n={createI18n("es")}>
      <Pictogram keyword={keyword} lineText={lineText} lang={lang} source={source} />
    </I18nextProvider>,
  );
}

describe("Pictogram local icons", () => {
  it.each([
    ["es", "LUN"],
    ["pt", "SEG"],
    ["en", "MON"],
  ] as const)("draws the calendar with the %s day from the result language", (lang, day) => {
    const { source, find } = fakeSource(null);
    const { container } = renderPicto("svg:calendar", lang, source);
    const svg = container.querySelector(".picto svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg?.querySelector("text")).toHaveTextContent(day);
    expect(find).not.toHaveBeenCalled();
  });

  it("draws the crossed school and the wrench without asking ARASAAC", () => {
    const { source, find } = fakeSource(IMAGE_URL);
    const school = renderPicto("svg:noschool", "es", source);
    expect(school.container.querySelector('.picto svg path[stroke="#E5483D"]')).not.toBeNull();
    school.unmount();
    const wrench = renderPicto("svg:wrench", "es", source);
    expect(wrench.container.querySelector(".picto svg g")).toHaveAttribute(
      "transform",
      "translate(24 0) scale(-1 1)",
    );
    expect(find).not.toHaveBeenCalled();
  });

  it("shows the initial of the line for an unknown local icon", () => {
    const { source } = fakeSource(IMAGE_URL);
    const { container } = renderPicto("svg:desconocido", "es", source, "estamos cerrados.");
    expect(container.querySelector(".picto")).toHaveTextContent("E");
    expect(container.querySelector(".picto svg")).toBeNull();
  });
});

describe("Pictogram from ARASAAC", () => {
  it("shows the initial first and the image only after it loads", async () => {
    let finishLoading: () => void = () => undefined;
    const preload = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishLoading = resolve;
        }),
    );
    const { source, find } = fakeSource(IMAGE_URL, preload);
    const { container } = renderPicto("vacuna", "es", source);

    expect(container.querySelector(".picto")).toHaveTextContent("V");
    await waitFor(() => {
      expect(preload).toHaveBeenCalledWith(IMAGE_URL);
    });
    expect(screen.queryByRole("img")).toBeNull();

    finishLoading();
    const image = await screen.findByRole("img", { name: "vacuna" });
    expect(image).toHaveAttribute("src", IMAGE_URL);
    expect(container.querySelector(".picto")).not.toHaveTextContent("V");
    expect(find).toHaveBeenCalledWith("vacuna", "es");
  });

  it("keeps the initial when ARASAAC finds nothing", async () => {
    const { source, find, preload } = fakeSource(null);
    const { container } = renderPicto("zzz", "pt", source);
    await waitFor(() => {
      expect(find).toHaveBeenCalledWith("zzz", "pt");
    });
    expect(find).toHaveBeenCalledTimes(1);
    expect(preload).not.toHaveBeenCalled();
    expect(container.querySelector(".picto")).toHaveTextContent("Z");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("keeps the initial when the image fails or the URL is not https", async () => {
    const failing = fakeSource(
      IMAGE_URL,
      vi.fn(() => Promise.reject(new Error("load failed"))),
    );
    const first = renderPicto("casa", "es", failing.source);
    await waitFor(() => {
      expect(failing.preload).toHaveBeenCalled();
    });
    expect(first.container.querySelector(".picto")).toHaveTextContent("C");
    first.unmount();

    const unsafe = fakeSource("http://static.arasaac.org/pictograms/1/1_300.png");
    const second = renderPicto("perro", "es", unsafe.source);
    await waitFor(() => {
      expect(unsafe.find).toHaveBeenCalled();
    });
    expect(unsafe.preload).not.toHaveBeenCalled();
    expect(second.container.querySelector(".picto")).toHaveTextContent("P");
  });

  it("uses the first character of the line when there is no keyword", () => {
    const { source, find } = fakeSource(IMAGE_URL);
    const { container } = renderPicto("", "es", source, "¿Vienes mañana?");
    expect(container.querySelector(".picto")).toHaveTextContent("¿");
    expect(find).not.toHaveBeenCalled();
  });
});

describe("PictogramLine", () => {
  function renderLine(keywords: string[]) {
    return render(
      <I18nextProvider i18n={createI18n("es")}>
        <ol>
          <PictogramLine line={{ text: "trae tu libreta.", keywords }} lang="es" />
        </ol>
      </I18nextProvider>,
    );
  }

  it("hides the pictograms from assistive technology and keeps the text", () => {
    const { container } = renderLine(["svg:calendar", "svg:noschool"]);
    const pictos = container.querySelector(".pictos");
    expect(pictos).toHaveAttribute("aria-hidden", "true");
    expect(pictos?.querySelectorAll(".picto")).toHaveLength(2);
    expect(container.querySelector("li > span")).toHaveTextContent("trae tu libreta.");
  });

  it("draws a single initial for a line without keywords", () => {
    const { container } = renderLine([]);
    const pictos = container.querySelectorAll(".picto");
    expect(pictos).toHaveLength(1);
    expect(pictos[0]).toHaveTextContent("T");
  });
});

describe("Pictogram fallback to other words of the sentence", () => {
  it("tries the next word of the sentence when the keyword has no pictogram", async () => {
    const find = vi.fn<PictogramFinder["find"]>((word) =>
      Promise.resolve(word === "manhã" ? IMAGE_URL : null),
    );
    const source = createPictogramSource({ finder: { find }, preload: () => Promise.resolve() });
    await expect(source.findImage("reógio", "pt", ["manhã", "aula"])).resolves.toBe(IMAGE_URL);
    expect(find.mock.calls).toEqual([
      ["reógio", "pt"],
      ["manhã", "pt"],
    ]);
  });

  it("does not search the alternatives when the keyword is found", async () => {
    const { source, find } = fakeSource(IMAGE_URL);
    await expect(source.findImage("aula", "pt", ["manhã"])).resolves.toBe(IMAGE_URL);
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("gives up after the alternatives", async () => {
    const { source, find } = fakeSource(null);
    await expect(source.findImage("zzz", "es", ["uno", "dos"])).resolves.toBeNull();
    expect(find).toHaveBeenCalledTimes(3);
  });

  it("offers up to 2 words of the sentence that are not already keywords, in a different order per keyword", () => {
    const line = {
      text: "A aula da manhã começa às 7h45 no prédio.",
      keywords: ["aula", "reógio"],
    };
    expect(pictogramQueries(line, "pt")).toEqual([
      { keyword: "aula", alternatives: ["começa", "prédio"] },
      { keyword: "reógio", alternatives: ["prédio", "começa"] },
    ]);
  });

  it("tries the AI backups before the words of the sentence", () => {
    const line = {
      text: "Tu opinión es importante para todos.",
      keywords: ["opinión", "persona"],
      backups: ["hablar", "pensar", "opinión"],
    };
    expect(pictogramQueries(line, "es")).toEqual([
      { keyword: "opinión", alternatives: ["hablar", "pensar", "importante"] },
      { keyword: "persona", alternatives: ["pensar", "hablar", "importante"] },
    ]);
  });

  it("shows the pictogram of another word of the line instead of the initial", async () => {
    const find = vi.fn<PictogramFinder["find"]>((word) =>
      Promise.resolve(word === "museo" ? IMAGE_URL : null),
    );
    const source = createPictogramSource({ finder: { find }, preload: () => Promise.resolve() });
    render(
      <I18nextProvider i18n={createI18n("es")}>
        <Pictogram
          keyword="opinión"
          lineText="Das tu opinión en el museo."
          lang="es"
          alternatives={["museo"]}
          source={source}
        />
      </I18nextProvider>,
    );
    expect(await screen.findByRole("img")).toHaveAttribute("src", IMAGE_URL);
  });
});
