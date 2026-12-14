import type { Lang, Level, Line } from "@hablalo/easy-read";
import type { Prefs } from "../lib/prefs";

export type View = "home" | "results";
export type RunStatus = "idle" | "loading" | "done";

export interface RunResult {
  readonly lines: readonly Line[];
  readonly original: string;
  readonly lang: Lang;
  readonly aiDown: boolean;
}

export type ResultView = "cards" | "list";

export interface CardsState {
  readonly view: ResultView;
  readonly index: number;
}

export interface AppState {
  readonly view: View;
  readonly level: Level;
  readonly prefs: Prefs;
  readonly panelOpen: boolean;
  readonly howOpen: boolean;
  readonly query: string;
  readonly result: RunResult | null;
  readonly status: RunStatus;
  readonly runId: number;
  readonly cards: CardsState;
}

export type AppAction =
  | { readonly type: "setView"; readonly view: View }
  | { readonly type: "setLevel"; readonly level: Level }
  | { readonly type: "setPrefs"; readonly prefs: Prefs }
  | { readonly type: "togglePanel" }
  | { readonly type: "closePanel" }
  | { readonly type: "openHow" }
  | { readonly type: "closeHow" }
  | { readonly type: "setQuery"; readonly query: string }
  | { readonly type: "appendQuery"; readonly text: string }
  | { readonly type: "setResultView"; readonly view: ResultView }
  | { readonly type: "showCard"; readonly index: number }
  | {
      readonly type: "runStarted";
      readonly runId: number;
      readonly original: string;
      readonly lang: Lang;
    }
  | {
      readonly type: "runFinished";
      readonly runId: number;
      readonly lines: readonly Line[];
      readonly lang: Lang;
      readonly aiDown: boolean;
    };

const INITIAL_CARDS: CardsState = { view: "cards", index: 0 };

export function createInitialState(prefs: Prefs): AppState {
  return {
    view: "home",
    level: "easy",
    prefs,
    panelOpen: false,
    howOpen: false,
    query: "",
    result: null,
    status: "idle",
    runId: 0,
    cards: INITIAL_CARDS,
  };
}

export function clampCardIndex(index: number, count: number): number {
  return Math.max(0, Math.min(index, count - 1));
}

function lineCount(state: AppState): number {
  return state.result?.lines.length ?? 0;
}

function showCard(state: AppState, index: number): AppState {
  return { ...state, cards: { ...state.cards, index: clampCardIndex(index, lineCount(state)) } };
}

function changeView(state: AppState, view: View): AppState {
  const query = view === "home" ? "" : state.query;
  return { ...state, view, query, howOpen: false, cards: { ...state.cards, index: 0 } };
}

function finishRun(
  state: AppState,
  { lines, lang, aiDown }: Extract<AppAction, { type: "runFinished" }>,
): AppState {
  if (state.result === null) return state;
  return { ...state, status: "done", result: { ...state.result, lines, lang, aiDown } };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "setView":
      return changeView(state, action.view);
    case "setLevel":
      return { ...state, level: action.level };
    case "setPrefs":
      return { ...state, prefs: action.prefs };
    case "togglePanel":
      return { ...state, panelOpen: !state.panelOpen };
    case "closePanel":
      return { ...state, panelOpen: false };
    case "openHow":
      return { ...state, panelOpen: false, howOpen: true };
    case "closeHow":
      return { ...state, howOpen: false };
    case "setQuery":
      return { ...state, query: action.query };
    case "appendQuery":
      return { ...state, query: `${state.query} ${action.text}`.trim() };
    case "setResultView":
      return { ...state, cards: { ...state.cards, view: action.view } };
    case "showCard":
      return showCard(state, action.index);
    case "runStarted":
      return {
        ...state,
        view: "results",
        status: "loading",
        runId: action.runId,
        howOpen: false,
        cards: { ...state.cards, index: 0 },
        result: { lines: [], original: action.original, lang: action.lang, aiDown: false },
      };
    case "runFinished":
      return action.runId === state.runId ? finishRun(state, action) : state;
  }
}

export function applyView(view: View, doc: Document = document): void {
  doc.body.classList.toggle("has-results", view === "results");
}
