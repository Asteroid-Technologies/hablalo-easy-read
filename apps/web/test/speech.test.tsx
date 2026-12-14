import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { REDUCED_MOTION_QUERY } from "../src/hooks/useScrollIntoView";
import { EXAMPLES } from "../src/lib/examples";
import { DEFAULT_PREFS } from "../src/lib/prefs";
import { pickVoice } from "../src/lib/voice";
import { VOICES_WAIT_MS } from "../src/state/SpeechProvider";
import { setMediaMatches } from "./matchMedia";
import { renderApp } from "./renderApp";
import { installLateVoices, installSpeechSynthesis } from "./speechFakes";

const SCHOOL = "Aviso de la escuela";
const VACCINES = "Aviso de vacunas";

function items(): HTMLLIElement[] {
  return [...document.querySelectorAll<HTMLLIElement>("ol.easy li")];
}

function speakingItems(): HTMLLIElement[] {
  return items().filter((item) => item.classList.contains("speaking"));
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

async function showExample(user: ReturnType<typeof userEvent.setup>, name = SCHOOL) {
  await user.click(screen.getByRole("button", { name }));
  await waitFor(() => {
    expect(items().length).toBeGreaterThan(0);
  });
}

describe("pickVoice", () => {
  const voices = [
    { name: "Remote AR", lang: "es-AR", localService: false },
    { name: "Local ES", lang: "es_ES", localService: true },
    { name: "Local AR", lang: "es-AR", localService: true },
    { name: "Local US", lang: "en-US", localService: true },
    { name: "Estonian", lang: "et-EE", localService: true },
  ];

  it("prefers a local voice of the exact region, then any local voice of the language", () => {
    expect(pickVoice(voices, "es")?.name).toBe("Local AR");
    expect(pickVoice(voices.slice(0, 2), "es")?.name).toBe("Local ES");
    expect(pickVoice(voices, "en")?.name).toBe("Local US");
  });

  it("falls back to an online voice of the language, never another language", () => {
    expect(pickVoice(voices.slice(0, 1), "es")?.name).toBe("Remote AR");
    expect(
      pickVoice(
        [
          { name: "Remote PT", lang: "pt-PT", localService: false },
          { name: "Remote BR", lang: "pt-BR", localService: false },
          ...voices,
        ],
        "pt",
      )?.name,
    ).toBe("Remote BR");
    expect(pickVoice(voices, "pt")).toBeUndefined();
  });
});

describe("Listen", () => {
  it("reads every line in order with the lines language and the saved rate", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("en", { ...DEFAULT_PREFS, rate: 1.2 });
    await user.click(screen.getByRole("button", { name: "School notice" }));
    await waitFor(() => {
      expect(items()).toHaveLength(EXAMPLES.en[0]?.easy.length ?? 0);
    });
    await user.click(screen.getByRole("button", { name: "Listen" }));

    const expected = (EXAMPLES.en[0]?.easy ?? []).map((line) => line.text);
    expect(speech.said().map((utterance) => utterance.text)).toEqual(expected);
    expect(speech.said().every((utterance) => utterance.lang === "en-US")).toBe(true);
    expect(speech.said().every((utterance) => utterance.rate === 1.2)).toBe(true);
    expect(screen.getByRole("button", { name: "Stop" })).toHaveClass("tool");
  });

  it("uses the language of the lines, not the interface", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("pt");
    await user.click(screen.getByRole("textbox"));
    await user.paste(EXAMPLES.es[0]?.text ?? "");
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(items().length).toBeGreaterThan(0);
    });
    await user.click(screen.getByRole("button", { name: "Ouvir" }));
    expect(speech.said()[0]?.lang).toBe("es-AR");
  });

  it("highlights the line being read and scrolls it into view smoothly", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speakingItems()).toHaveLength(0);

    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    speech.start(speech.said()[0]);
    expect(speakingItems()).toEqual([items()[0]]);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(items()[0]);
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest", behavior: "smooth" });

    speech.start(speech.said()[1]);
    expect(speakingItems()).toEqual([items()[1]]);
  });

  it("scrolls without animation with prefers-reduced-motion", async () => {
    setMediaMatches(REDUCED_MOTION_QUERY, true);
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    speech.start(speech.said()[0]);
    expect(scroll.mock.contexts[0]).toBe(items()[0]);
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest", behavior: "auto" });
  });

  it("stops with Parar and clears the highlight", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    speech.start(speech.said()[0]);
    const cancels = speech.synth.cancel.mock.calls.length;

    await user.click(screen.getByRole("button", { name: "Parar" }));
    expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(cancels);
    expect(speakingItems()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toHaveFocus();

    speech.start(speech.said()[1]);
    expect(speakingItems()).toHaveLength(0);
  });

  it("stops by itself after the last line", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    const said = speech.said();
    speech.start(said.at(-1));
    speech.end(said.at(-1));
    expect(speakingItems()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
  });

  it("stops on a real error but not on the interruption caused by cancel", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    speech.start(speech.said()[0]);
    speech.fail(speech.said()[0], "interrupted");
    expect(screen.getByRole("button", { name: "Parar" })).toBeInTheDocument();
    speech.fail(speech.said()[0], "synthesis-failed");
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
    expect(speakingItems()).toHaveLength(0);
  });

  it("keeps the hidden label out of the accessible name", async () => {
    const user = userEvent.setup();
    installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    const listen = screen.getByRole("button", { name: "Escuchar" });
    expect(listen.querySelector('.tool-label [aria-hidden="true"]')).toHaveTextContent("Parar");
    await user.click(listen);
    expect(listen).toHaveAccessibleName("Parar");
    expect(listen.querySelector('.tool-label [aria-hidden="true"]')).toHaveTextContent("Escuchar");
    expect(listen).not.toHaveAttribute("aria-pressed");
  });

  it("uses a local voice for the lines language", async () => {
    const user = userEvent.setup();
    const local = { name: "Local", lang: "es-AR", localService: true };
    const speech = installSpeechSynthesis([
      { name: "Remote", lang: "es-AR", localService: false },
      local,
    ]);
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said()[0]?.voice).toBe(local);
  });

  it("uses an online voice of the language for every line when there is no local voice", async () => {
    const user = userEvent.setup();
    const remote = { name: "Remote", lang: "es-AR", localService: false };
    const speech = installSpeechSynthesis([
      { name: "Local US", lang: "en-US", localService: true },
      remote,
    ]);
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said().length).toBeGreaterThan(1);
    expect(speech.said().every((utterance) => utterance.voice === remote)).toBe(true);
  });

  it("warns and stays silent when there is no voice in the language", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis([
      { name: "Local US", lang: "en-US", localService: true },
    ]);
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said()).toHaveLength(0);
    expect(document.querySelector(".toast")).toHaveTextContent(
      "No hay una voz en este idioma en este dispositivo.",
    );
  });

  it("leaves the voice to the browser when it lists no voices", async () => {
    const user = userEvent.setup();
    const speech = installSpeechSynthesis();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said()[0]?.voice).toBeNull();
  });
});

describe("Voices that load late", () => {
  it("waits for the voices and then reads with the voice of the language", async () => {
    const user = userEvent.setup();
    const speech = installLateVoices();
    renderApp("es");
    await showExample(user);
    await waitFor(() => {
      expect(document.querySelector('.erl li[aria-current="step"]')).toHaveTextContent(
        "Preparamos la voz.",
      );
    });
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said()).toHaveLength(0);
    expect(speech.spoken).toHaveLength(1);

    const remote = { name: "Remote AR", lang: "es-AR", localService: false };
    speech.load([{ name: "Local US", lang: "en-US", localService: true }, remote]);
    await waitFor(() => {
      expect(speech.said().length).toBeGreaterThan(1);
    });
    expect(speech.said().every((utterance) => utterance.voice === remote)).toBe(true);
    expect(document.querySelector(".erl")).toBeNull();
  });

  it("reads after the wait even when no voice arrives", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    const speech = installLateVoices();
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(speech.said()).toHaveLength(0);
    act(() => {
      vi.advanceTimersByTime(VOICES_WAIT_MS);
    });
    await waitFor(() => {
      expect(speech.said().length).toBeGreaterThan(0);
    });
    expect(speech.said()[0]?.voice).toBeNull();
    vi.useRealTimers();
  });
});

describe("Reading stops", () => {
  async function startReading(user: ReturnType<typeof userEvent.setup>) {
    const speech = installSpeechSynthesis();
    const view = renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    speech.start(speech.said()[0]);
    expect(speakingItems()).toHaveLength(1);
    return { speech, ...view };
  }

  it("when the level changes", async () => {
    const user = userEvent.setup();
    const { speech } = await startReading(user);
    const cancels = speech.synth.cancel.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Muy simple" }));
    expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(cancels);
    expect(speakingItems()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
  });

  it("when another text runs", async () => {
    const user = userEvent.setup();
    await startReading(user);
    screen.getByRole("textbox").focus();
    await user.keyboard("{Enter}");
    expect(speakingItems()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
  });

  it("when going home with the logo", async () => {
    const user = userEvent.setup();
    const { speech } = await startReading(user);
    const cancels = speech.synth.cancel.mock.calls.length;
    await user.click(screen.getByRole("link", { name: "Háblalo Easy Read · Inicio" }));
    expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(cancels);
    await user.click(screen.getByRole("button", { name: VACCINES }));
    await waitFor(() => {
      expect(items().length).toBeGreaterThan(0);
    });
    expect(speakingItems()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
  });

  it("when another card is shown, reading only that card", async () => {
    const user = userEvent.setup();
    const { speech } = await startReading(user);
    const said = speech.said().length;
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(speakingItems()).toHaveLength(0);
    expect(
      speech
        .said()
        .slice(said)
        .map((utterance) => utterance.text),
    ).toEqual([EXAMPLES.es[0]?.easy[1]?.text]);
  });

  it("on pagehide", async () => {
    const user = userEvent.setup();
    const { speech } = await startReading(user);
    const cancels = speech.synth.cancel.mock.calls.length;
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(speech.synth.cancel.mock.calls.length).toBeGreaterThan(cancels);
    expect(speakingItems()).toHaveLength(0);
  });
});

describe("Listen without speechSynthesis", () => {
  it("keeps the result, warns with noVoice and logs nothing", async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, "error");
    renderApp("es");
    await showExample(user);
    await user.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(toast()).toHaveTextContent("Tu navegador no puede leer en voz alta.");
    expect(screen.getByRole("button", { name: "Escuchar" })).toBeInTheDocument();
    expect(items().length).toBeGreaterThan(0);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
