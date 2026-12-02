import type { Level } from "@hablalo/easy-read";
import type { Prefs } from "../lib/prefs";

export type View = "home" | "results";

export interface AppState {
  readonly view: View;
  readonly level: Level;
  readonly prefs: Prefs;
  readonly panelOpen: boolean;
}

export type AppAction =
  | { readonly type: "setView"; readonly view: View }
  | { readonly type: "setLevel"; readonly level: Level }
  | { readonly type: "setPrefs"; readonly prefs: Prefs }
  | { readonly type: "togglePanel" }
  | { readonly type: "closePanel" };

export function createInitialState(prefs: Prefs): AppState {
  return { view: "home", level: "easy", prefs, panelOpen: false };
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
  }
}

export function applyView(view: View, doc: Document = document): void {
  doc.body.classList.toggle("has-results", view === "results");
}
