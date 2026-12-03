import { useCallback, useMemo } from "react";
import { PrefsSchema, type Prefs } from "../lib/prefs";
import { useAppDispatch, useAppState } from "../state/appContext";

export type FontSize = Prefs["fs"];
export type TogglePref = "hc" | "dark" | "dys";

export interface PrefsControl {
  readonly prefs: Prefs;
  readonly setFontSize: (fs: FontSize) => void;
  readonly toggle: (key: TogglePref) => void;
  readonly setRate: (rate: number) => void;
}

export function usePrefs(): PrefsControl {
  const { prefs } = useAppState();
  const dispatch = useAppDispatch();

  const update = useCallback(
    (changes: Partial<Prefs>) => {
      dispatch({ type: "setPrefs", prefs: PrefsSchema.parse({ ...prefs, ...changes }) });
    },
    [dispatch, prefs],
  );

  const setFontSize = useCallback(
    (fs: FontSize) => {
      update({ fs });
    },
    [update],
  );

  const toggle = useCallback(
    (key: TogglePref) => {
      update({ [key]: !prefs[key] });
    },
    [prefs, update],
  );

  const setRate = useCallback(
    (rate: number) => {
      update({ rate });
    },
    [update],
  );

  return useMemo(
    () => ({ prefs, setFontSize, toggle, setRate }),
    [prefs, setFontSize, toggle, setRate],
  );
}
