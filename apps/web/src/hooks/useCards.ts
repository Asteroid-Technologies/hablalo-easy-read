import { useCallback } from "react";
import { useAppDispatch, useAppState } from "../state/appContext";
import { clampCardIndex } from "../state/appState";
import { useSpeech } from "../state/speechContext";

export interface CardsControl {
  readonly open: () => void;
  readonly show: (index: number) => void;
  readonly close: () => void;
}

export function useCards(): CardsControl {
  const { result } = useAppState();
  const dispatch = useAppDispatch();
  const { speakOne, stop } = useSpeech();

  const speakCard = useCallback(
    (index: number) => {
      const line = result?.lines[index];
      if (result && line) speakOne(line.text, result.lang);
    },
    [result, speakOne],
  );

  const open = useCallback(() => {
    if (!result || result.lines.length === 0) return;
    stop();
    dispatch({ type: "openCards" });
    speakCard(0);
  }, [dispatch, result, speakCard, stop]);

  const show = useCallback(
    (index: number) => {
      const next = clampCardIndex(index, result?.lines.length ?? 0);
      dispatch({ type: "showCard", index: next });
      speakCard(next);
    },
    [dispatch, result, speakCard],
  );

  const close = useCallback(() => {
    stop();
    dispatch({ type: "closeCards" });
  }, [dispatch, stop]);

  return { open, show, close };
}
