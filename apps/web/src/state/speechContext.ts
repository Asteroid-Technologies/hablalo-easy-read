import type { Lang, Line } from "@hablalo/easy-read";
import { createContext, use } from "react";

export interface SpeechControl {
  readonly speakLines: (lines: readonly Line[], lang: Lang) => void;
  readonly speakOne: (text: string, lang: Lang) => boolean;
  readonly unlock: () => void;
  readonly stop: () => void;
}

export interface SpeechStatus {
  readonly speaking: boolean;
  readonly activeIndex: number | null;
  readonly voicesReady: boolean;
}

export const SpeechContext = createContext<SpeechControl | null>(null);
export const SpeechStatusContext = createContext<SpeechStatus | null>(null);

export function useSpeech(): SpeechControl {
  const control = use(SpeechContext);
  if (control === null) throw new Error("useSpeech must be used inside SpeechProvider.");
  return control;
}

export function useSpeechStatus(): SpeechStatus {
  const status = use(SpeechStatusContext);
  if (status === null) throw new Error("useSpeechStatus must be used inside SpeechProvider.");
  return status;
}
