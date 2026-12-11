import { useCallback } from "react";
import { useAppDispatch, useAppState } from "../state/appContext";
import { clampCardIndex } from "../state/appState";
import { useSpeech } from "../state/speechContext";

export interface CardsControl {
  readonly show: (index: number) => void;
}

export function useCards(): CardsControl {
  const { result } = useAppState();
  const dispatch = useAppDispatch();
  const { speakOne } = useSpeech();

  const show = useCallback(
    (index: number) => {
      const next = clampCardIndex(index, result?.lines.length ?? 0);
      dispatch({ type: "showCard", index: next });
      const line = result?.lines[next];
      if (result && line) speakOne(line.text, result.lang);
    },
    [dispatch, result, speakOne],
  );

  return { show };
}
