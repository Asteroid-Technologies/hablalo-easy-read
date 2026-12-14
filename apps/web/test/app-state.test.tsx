import { act, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it } from "vitest";
import { createI18n } from "../src/i18n";
import { DEFAULT_PREFS, PREFS_STORAGE_KEY } from "../src/lib/prefs";
import { useAppDispatch, useAppState } from "../src/state/appContext";
import { appReducer, clampCardIndex, createInitialState } from "../src/state/appState";
import { AppStateProvider } from "../src/state/AppStateProvider";
import { renderApp } from "./renderApp";

describe("appReducer", () => {
  const initial = createInitialState(DEFAULT_PREFS);

  it("starts on the home view with the easy level, the panel closed and no result", () => {
    expect(initial).toEqual({
      view: "home",
      level: "easy",
      prefs: DEFAULT_PREFS,
      panelOpen: false,
      howOpen: false,
      query: "",
      result: null,
      status: "idle",
      runId: 0,
      cards: { view: "cards", index: 0 },
    });
  });

  it("keeps the query text", () => {
    expect(appReducer(initial, { type: "setQuery", query: "Hola" }).query).toBe("Hola");
  });

  it("appends dictated text to the current query with one space", () => {
    expect(appReducer(initial, { type: "appendQuery", text: "hola" }).query).toBe("hola");
    const typed = { ...initial, query: "Buen día " };
    expect(appReducer(typed, { type: "appendQuery", text: "a todos" }).query).toBe(
      "Buen día  a todos",
    );
    expect(
      appReducer({ ...initial, query: "Hola" }, { type: "appendQuery", text: "mundo" }).query,
    ).toBe("Hola mundo");
  });

  it("starts a run on the results view with an empty list and the original text", () => {
    const started = appReducer(
      { ...initial, level: "very" },
      { type: "runStarted", runId: 3, original: "Texto", lang: "pt" },
    );
    expect(started).toMatchObject({
      view: "results",
      status: "loading",
      runId: 3,
      level: "very",
      result: { lines: [], original: "Texto", lang: "pt", aiDown: false },
    });
  });

  it("finishes only the latest run and keeps the language of the lines", () => {
    const lines = [{ text: "Hola.", keywords: ["hola"] }];
    const started = appReducer(initial, {
      type: "runStarted",
      runId: 2,
      original: "x",
      lang: "en",
    });
    const stale = appReducer(started, {
      type: "runFinished",
      runId: 1,
      lines,
      lang: "en",
      aiDown: false,
    });
    expect(stale).toBe(started);
    const done = appReducer(started, {
      type: "runFinished",
      runId: 2,
      lines,
      lang: "es",
      aiDown: false,
    });
    expect(done.status).toBe("done");
    expect(done.result).toEqual({ lines, original: "x", lang: "es", aiDown: false });
  });

  it("ignores a finished run when nothing was started", () => {
    const lines = [{ text: "Hola.", keywords: [] }];
    expect(
      appReducer(initial, { type: "runFinished", runId: 0, lines, lang: "es", aiDown: false }),
    ).toBe(initial);
  });

  it("goes back home with an empty query, keeping the result and the level", () => {
    const started = appReducer(
      { ...initial, query: "Texto", level: "very" },
      { type: "runStarted", runId: 1, original: "Texto", lang: "es" },
    );
    const home = appReducer(started, { type: "setView", view: "home" });
    expect(home).toMatchObject({ view: "home", query: "", level: "very" });
    expect(home.result).toBe(started.result);
  });

  it("keeps the query when the view changes to results", () => {
    const typed = { ...initial, query: "Texto" };
    expect(appReducer(typed, { type: "setView", view: "results" }).query).toBe("Texto");
  });

  it("handles every action without mutating the previous state", () => {
    const prefs = { ...DEFAULT_PREFS, dark: true };
    expect(appReducer(initial, { type: "setView", view: "results" }).view).toBe("results");
    expect(appReducer(initial, { type: "setLevel", level: "very" }).level).toBe("very");
    expect(appReducer(initial, { type: "setPrefs", prefs }).prefs).toBe(prefs);
    const opened = appReducer(initial, { type: "togglePanel" });
    expect(opened.panelOpen).toBe(true);
    expect(appReducer(opened, { type: "togglePanel" }).panelOpen).toBe(false);
    expect(appReducer(opened, { type: "closePanel" }).panelOpen).toBe(false);
    expect(initial.panelOpen).toBe(false);
    expect(initial.view).toBe("home");
  });
});

describe("cards state", () => {
  const lines = [
    { text: "Uno.", keywords: [] },
    { text: "Dos.", keywords: [] },
    { text: "Tres.", keywords: [] },
  ];
  const started = appReducer(createInitialState(DEFAULT_PREFS), {
    type: "runStarted",
    runId: 1,
    original: "x",
    lang: "es",
  });
  const done = appReducer(started, {
    type: "runFinished",
    runId: 1,
    lines,
    lang: "es",
    aiDown: false,
  });

  it("clamps a card index between the first and the last card", () => {
    expect(clampCardIndex(-1, 3)).toBe(0);
    expect(clampCardIndex(1, 3)).toBe(1);
    expect(clampCardIndex(3, 3)).toBe(2);
    expect(clampCardIndex(5, 1)).toBe(0);
  });

  it("shows the cards first and moves with clamp", () => {
    expect(done.cards).toEqual({ view: "cards", index: 0 });
    expect(appReducer(done, { type: "showCard", index: 2 }).cards).toEqual({
      view: "cards",
      index: 2,
    });
    expect(appReducer(done, { type: "showCard", index: 9 }).cards.index).toBe(2);
    expect(appReducer(done, { type: "showCard", index: -4 }).cards.index).toBe(0);
    expect(appReducer(started, { type: "showCard", index: 1 }).cards.index).toBe(0);
  });

  it("switches between cards and list keeping the card", () => {
    const third = appReducer(done, { type: "showCard", index: 2 });
    const list = appReducer(third, { type: "setResultView", view: "list" });
    expect(list.cards).toEqual({ view: "list", index: 2 });
    expect(appReducer(list, { type: "setResultView", view: "cards" }).cards).toEqual({
      view: "cards",
      index: 2,
    });
  });

  it("keeps the chosen view and goes back to the first card on a new run or view change", () => {
    const list = appReducer(appReducer(done, { type: "showCard", index: 2 }), {
      type: "setResultView",
      view: "list",
    });
    expect(
      appReducer(list, { type: "runStarted", runId: 2, original: "y", lang: "es" }).cards,
    ).toEqual({ view: "list", index: 0 });
    expect(appReducer(list, { type: "setView", view: "home" }).cards).toEqual({
      view: "list",
      index: 0,
    });
    expect(appReducer(list, { type: "setLevel", level: "very" }).cards.view).toBe("list");
  });
});

describe("how it works state", () => {
  const initial = createInitialState(DEFAULT_PREFS);

  it("opens closing the accessibility panel, and closes", () => {
    const withPanel = appReducer(initial, { type: "togglePanel" });
    const opened = appReducer(withPanel, { type: "openHow" });
    expect(opened).toMatchObject({ howOpen: true, panelOpen: false });
    expect(appReducer(opened, { type: "closeHow" }).howOpen).toBe(false);
    expect(initial.howOpen).toBe(false);
  });

  it("closes when a run starts or the view changes", () => {
    const opened = appReducer(initial, { type: "openHow" });
    expect(
      appReducer(opened, { type: "runStarted", runId: 1, original: "x", lang: "es" }).howOpen,
    ).toBe(false);
    expect(appReducer(opened, { type: "setView", view: "results" }).howOpen).toBe(false);
  });
});

describe("app hooks", () => {
  it("fail clearly outside the provider", () => {
    function Orphan() {
      useAppState();
      return null;
    }
    function OrphanDispatch() {
      useAppDispatch();
      return null;
    }
    expect(() => render(<Orphan />)).toThrow(/AppStateProvider/);
    expect(() => render(<OrphanDispatch />)).toThrow(/AppStateProvider/);
  });
});

describe("AppStateProvider", () => {
  it("applies the initial prefs to html and body and saves them with the language", () => {
    renderApp("pt", { fs: 1, hc: true, dark: false, dys: true, rate: 1.2 });
    expect(document.documentElement).toHaveClass("fs-1");
    expect(document.body).toHaveClass("hc", "dys");
    expect(document.body).not.toHaveClass("dark");
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) ?? "null")).toEqual({
      fs: 1,
      hc: true,
      dark: false,
      dys: true,
      rate: 1.2,
      lang: "pt",
    });
  });

  it("syncs body.has-results and new prefs from dispatched actions", () => {
    let dispatch: ReturnType<typeof useAppDispatch> | undefined;
    function Probe() {
      dispatch = useAppDispatch();
      return <span>{useAppState().view}</span>;
    }
    render(
      <I18nextProvider i18n={createI18n("es")}>
        <AppStateProvider initialPrefs={DEFAULT_PREFS}>
          <Probe />
        </AppStateProvider>
      </I18nextProvider>,
    );
    expect(document.body).not.toHaveClass("has-results");

    act(() => {
      dispatch?.({ type: "setView", view: "results" });
      dispatch?.({ type: "setPrefs", prefs: { ...DEFAULT_PREFS, dark: true, fs: 2 } });
    });
    expect(screen.getByText("results")).toBeInTheDocument();
    expect(document.body).toHaveClass("has-results", "dark");
    expect(document.documentElement).toHaveClass("fs-2");

    act(() => {
      dispatch?.({ type: "setView", view: "home" });
    });
    expect(document.body).not.toHaveClass("has-results");
  });
});

describe("App landmarks", () => {
  it("has a banner, a main region, a content info and a single h1", () => {
    renderApp("en");
    expect(screen.getByRole("banner")).toHaveClass("topbar");
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows the Portuguese attribution from the core toolkit", () => {
    renderApp("pt");
    expect(
      screen.getByText(
        "Pictogramas: Sergio Palao para ARASAAC (Governo de Aragão), licença CC BY-NC-SA.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Código aberto · Apache 2.0")).toBeInTheDocument();
  });
});
