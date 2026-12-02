import { useEffect, useReducer, type ReactNode } from "react";
import { useLanguage } from "../hooks/useLanguage";
import { applyPrefs, savePrefs, type Prefs } from "../lib/prefs";
import { AppDispatchContext, AppStateContext } from "./appContext";
import { appReducer, applyView, createInitialState } from "./appState";

interface AppStateProviderProps {
  readonly initialPrefs: Prefs;
  readonly children: ReactNode;
}

export function AppStateProvider({ initialPrefs, children }: AppStateProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialPrefs, createInitialState);
  const { lang } = useLanguage();

  useEffect(() => {
    applyPrefs(state.prefs);
  }, [state.prefs]);

  useEffect(() => {
    applyView(state.view);
  }, [state.view]);

  useEffect(() => {
    savePrefs(state.prefs, lang);
  }, [state.prefs, lang]);

  return (
    <AppStateContext value={state}>
      <AppDispatchContext value={dispatch}>{children}</AppDispatchContext>
    </AppStateContext>
  );
}
