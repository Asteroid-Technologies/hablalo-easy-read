import type { Lang, Level, Line } from "@hablalo/easy-read";
import type { Prefs } from "../lib/prefs";

export type View = "home" | "results";
export type RunStatus = "idle" | "loading" | "done";

export interface RunResult {
  readonly lines: readonly Line[];
  readonly original: string;
  readonly lang: Lang;
}

export interface AppState {
  readonly view: View;
  readonly level: Level;
  readonly prefs: Prefs;
  readonly panelOpen: boolean;
  readonly query: string;
  readonly result: RunResult | null;
  readonly status: RunStatus;
  readonly runId: number;
}

export type AppAction =
  | { readonly type: "setView"; readonly view: View }
  | { readonly type: "setLevel"; readonly level: Level }
  | { readonly type: "setPrefs"; readonly prefs: Prefs }
  | { readonly type: "togglePanel" }
  | { readonly type: "closePanel" }
  | { readonly type: "setQuery"; readonly query: string }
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
    };

export function createInitialState(prefs: Prefs): AppState {
  return {
    view: "home",
    level: "easy",
    prefs,
    panelOpen: false,
    query: "",
    result: null,
    status: "idle",
    runId: 0,
  };
}

function finishRun(state: AppState, lines: readonly Line[], lang: Lang): AppState {
  if (state.result === null) return state;
  return { ...state, status: "done", result: { ...state.result, lines, lang } };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "setView":
      return { ...state, view: action.view };
    case "setLevel":
      return { ...state, level: action.level };
    case "setPrefs":
      return { ...state, prefs: action.prefs };
    case "togglePanel":
      return { ...state, panelOpen: !state.panelOpen };
    case "closePanel":
      return { ...state, panelOpen: false };
    case "setQuery":
      return { ...state, query: action.query };
    case "runStarted":
      return {
        ...state,
        view: "results",
        status: "loading",
        runId: action.runId,
        result: { lines: [], original: action.original, lang: action.lang },
      };
    case "runFinished":
      return action.runId === state.runId ? finishRun(state, action.lines, action.lang) : state;
  }
}

export function applyView(view: View, doc: Document = document): void {
  doc.body.classList.toggle("has-results", view === "results");
}
