import { useEffect, useReducer, type ReactNode } from "react";
import { useLanguage } from "../hooks/useLanguage";
import { applyPrefs, savePrefs, type Prefs } from "../lib/prefs";
import type { Simplifier } from "../lib/simplify";
import { appSimplifier } from "../lib/simplifyService";
import { AppDispatchContext, AppStateContext } from "./appContext";
import { appReducer, applyView, createInitialState } from "./appState";
import { RunProvider } from "./RunProvider";
import { SpeechProvider } from "./SpeechProvider";
import { ToastProvider } from "./ToastProvider";

interface AppStateProviderProps {
  readonly initialPrefs: Prefs;
  readonly simplifier?: Simplifier;
  readonly children: ReactNode;
}

export function AppStateProvider({
  initialPrefs,
  simplifier = appSimplifier,
  children,
}: AppStateProviderProps) {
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
      <AppDispatchContext value={dispatch}>
        <ToastProvider>
          <SpeechProvider>
            <RunProvider simplifier={simplifier}>{children}</RunProvider>
          </SpeechProvider>
        </ToastProvider>
      </AppDispatchContext>
    </AppStateContext>
  );
}
