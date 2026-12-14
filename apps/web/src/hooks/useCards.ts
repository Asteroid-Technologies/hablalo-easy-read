import { useCallback, useEffect, useRef } from "react";
import { useAppDispatch, useAppState } from "../state/appContext";
import { clampCardIndex, type RunResult } from "../state/appState";
import { useSpeech } from "../state/speechContext";

export interface CardsControl {
  readonly show: (index: number) => void;
}

interface HeardCard {
  readonly result: RunResult;
  readonly index: number;
}

export function useCards(current: number, speaking: boolean): CardsControl {
  const { result } = useAppState();
  const dispatch = useAppDispatch();
  const { speakOne } = useSpeech();
  const heard = useRef<HeardCard | null>(null);

  useEffect(() => {
    if (speaking && result) heard.current = { result, index: current };
  }, [current, result, speaking]);

  const show = useCallback(
    (index: number) => {
      if (!result) return;
      const speak = (at: number): boolean => {
        const line = result.lines[at];
        if (!line || !speakOne(line.text, result.lang)) return false;
        heard.current = { result, index: at };
        return true;
      };
      const currentHeard = heard.current?.result === result && heard.current.index === current;
      if (index > current && !currentHeard && speak(current)) return;
      const next = clampCardIndex(index, result.lines.length);
      dispatch({ type: "showCard", index: next });
      speak(next);
    },
    [current, dispatch, result, speakOne],
  );

  return { show };
}
