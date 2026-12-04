import type { Lang } from "@hablalo/easy-read";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FakeRecognizer, installRecognition } from "./speechFakes";
import { renderApp } from "./renderApp";

const MIC_NAMES: Record<Lang, string> = { es: "Dictar", pt: "Ditar", en: "Dictate" };

function mic(lang: Lang = "es"): HTMLElement {
  return screen.getByRole("button", { name: MIC_NAMES[lang] });
}

function toast(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".toast");
  if (!element) throw new Error("Missing toast.");
  return element;
}

function queryBox(): HTMLTextAreaElement {
  return screen.getByRole("textbox");
}

describe("Dictation without SpeechRecognition", () => {
  it("shows noMic and changes nothing else", async () => {
    const user = userEvent.setup();
    renderApp("es");
    await user.click(mic());
    expect(toast()).toHaveTextContent("Tu navegador no permite dictar.");
    expect(mic()).toHaveAttribute("aria-pressed", "false");
    expect(queryBox()).toHaveValue("");
  });
});

describe("Dictation with SpeechRecognition", () => {
  it.each([
    ["es", "es-AR"],
    ["pt", "pt-BR"],
    ["en", "en-US"],
  ] as const)("uses the voice language of the %s interface", async (lang, voiceLang) => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp(lang);
    await user.click(mic(lang));
    const recognizer = recognition.last();
    expect(recognizer?.lang).toBe(voiceLang);
    expect(recognizer?.interimResults).toBe(false);
    expect(recognizer?.continuous).toBe(false);
    expect(recognizer?.start).toHaveBeenCalledTimes(1);
  });

  it("prefers the unprefixed SpeechRecognition", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition("SpeechRecognition");
    renderApp("es");
    await user.click(mic());
    expect(recognition.all()).toHaveLength(1);
  });

  it("shows the listening toast, appends the phrase with a space and does not run", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.type(queryBox(), "Hola");
    await user.click(mic());
    expect(toast()).toHaveTextContent("Te escucho…");
    expect(mic()).toHaveAttribute("aria-pressed", "true");

    recognition.last()?.say("buenos días");
    expect(queryBox()).toHaveValue("Hola buenos días");
    expect(mic()).toHaveAttribute("aria-pressed", "false");
    expect(document.body).not.toHaveClass("has-results");
  });

  it("appends to the latest text typed while listening", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.click(mic());
    fireEvent.change(queryBox(), { target: { value: "Escrito mientras" } });
    recognition.last()?.say("dicto");
    expect(queryBox()).toHaveValue("Escrito mientras dicto");
  });

  it("stops listening on the second click", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.click(mic());
    await user.click(mic());
    expect(recognition.last()?.stop).toHaveBeenCalledTimes(1);
    expect(recognition.all()).toHaveLength(1);
    expect(mic()).toHaveAttribute("aria-pressed", "false");
  });

  it.each([
    "not-allowed",
    "service-not-allowed",
    "audio-capture",
    "network",
    "language-not-supported",
  ])("shows noMic for the %s error", async (error) => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.click(mic());
    recognition.last()?.fail(error);
    expect(toast()).toHaveTextContent("Tu navegador no permite dictar.");
    expect(mic()).toHaveAttribute("aria-pressed", "false");
  });

  it.each(["no-speech", "aborted"])("stays silent for the %s error", async (error) => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.click(mic());
    recognition.last()?.fail(error);
    expect(toast()).toHaveTextContent("Te escucho…");
    expect(mic()).toHaveAttribute("aria-pressed", "false");
  });

  it("shows noMic when start throws", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    FakeRecognizer.failOnStart = true;
    renderApp("es");
    await user.click(mic());
    expect(recognition.all()).toHaveLength(1);
    expect(toast()).toHaveTextContent("Tu navegador no permite dictar.");
    expect(mic()).toHaveAttribute("aria-pressed", "false");
  });

  it("works in the results box and aborts when the view changes", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    renderApp("es");
    await user.click(mic());
    const homeRecognizer = recognition.last();
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    expect(homeRecognizer?.abort).toHaveBeenCalledTimes(1);

    await user.click(mic());
    expect(recognition.all()).toHaveLength(2);
    expect(mic()).toHaveAttribute("aria-pressed", "true");
  });

  it("aborts on unmount", async () => {
    const user = userEvent.setup();
    const recognition = installRecognition();
    const { unmount } = renderApp("es");
    await user.click(mic());
    unmount();
    expect(recognition.last()?.abort).toHaveBeenCalledTimes(1);
  });
});
