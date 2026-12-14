import type { Lang, Line } from "@hablalo/easy-read";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  findSpeechEngine,
  isCancelSpeechError,
  pickVoice,
  VOICE_LANG,
  type SpeechEngine,
  type UtteranceLike,
} from "../lib/voice";
import { useAppState } from "./appContext";
import {
  SpeechContext,
  SpeechStatusContext,
  type SpeechControl,
  type SpeechStatus,
} from "./speechContext";
import { useToast } from "./toastContext";

interface SpeechProviderProps {
  readonly engine?: SpeechEngine | null;
  readonly children: ReactNode;
}

type ReadingStatus = Omit<SpeechStatus, "voicesReady">;

type PendingSpeech =
  | { readonly kind: "lines"; readonly lines: readonly Line[]; readonly lang: Lang }
  | { readonly kind: "one"; readonly text: string; readonly lang: Lang };

const IDLE: ReadingStatus = { speaking: false, activeIndex: null };

export const VOICES_WAIT_MS = 2000;

function voicesLoaded(engine: SpeechEngine | null): boolean {
  if (engine?.synth.addEventListener === undefined) return true;
  return engine.synth.getVoices().length > 0;
}

function useVoicesReady(engine: SpeechEngine | null): boolean {
  const [ready, setReady] = useState(() => voicesLoaded(engine));
  useEffect(() => {
    if (ready || engine === null) return;
    const { synth } = engine;
    const onVoices = () => {
      if (synth.getVoices().length > 0) setReady(true);
    };
    const timer = setTimeout(() => {
      setReady(true);
    }, VOICES_WAIT_MS);
    synth.addEventListener?.("voiceschanged", onVoices);
    return () => {
      clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", onVoices);
    };
  }, [engine, ready]);
  return ready;
}

function hasVoiceFor(engine: SpeechEngine, lang: Lang): boolean {
  const voices = engine.synth.getVoices();
  return voices.length === 0 || pickVoice(voices, lang) !== undefined;
}

function buildUtterance(
  engine: SpeechEngine,
  text: string,
  lang: Lang,
  rate: number,
): UtteranceLike {
  const utterance = engine.createUtterance(text);
  utterance.lang = VOICE_LANG[lang];
  utterance.rate = rate;
  const voice = pickVoice(engine.synth.getVoices(), lang);
  if (voice) utterance.voice = voice;
  return utterance;
}

export function SpeechProvider({ engine: injectedEngine, children }: SpeechProviderProps) {
  const [engine] = useState(() =>
    injectedEngine === undefined ? findSpeechEngine() : injectedEngine,
  );
  const { i18n } = useTranslation();
  const { show } = useToast();
  const { rate } = useAppState().prefs;
  const [status, setStatus] = useState<ReadingStatus>(IDLE);
  const voicesReady = useVoicesReady(engine);
  const ready = useRef(voicesReady);
  const pending = useRef<PendingSpeech | null>(null);
  const session = useRef(0);
  const queue = useRef<readonly UtteranceLike[]>([]);

  const stop = useCallback(() => {
    session.current += 1;
    pending.current = null;
    queue.current = [];
    engine?.synth.cancel();
    setStatus(IDLE);
  }, [engine]);

  const speakLines = useCallback(
    (lines: readonly Line[], lang: Lang) => {
      if (engine === null) {
        show(i18n.t("noVoice"));
        return;
      }
      if (lines.length === 0) return;
      if (!ready.current) {
        stop();
        engine.synth.speak(engine.createUtterance(""));
        pending.current = { kind: "lines", lines, lang };
        setStatus({ speaking: true, activeIndex: null });
        return;
      }
      if (!hasVoiceFor(engine, lang)) {
        show(i18n.t("noLangVoice"));
        return;
      }
      stop();
      const current = session.current;
      const isCurrent = () => session.current === current;
      const lastIndex = lines.length - 1;
      queue.current = lines.map((line, index) => {
        const utterance = buildUtterance(engine, line.text, lang, rate);
        utterance.onstart = () => {
          if (isCurrent()) setStatus({ speaking: true, activeIndex: index });
        };
        utterance.onerror = ({ error }) => {
          if (isCurrent() && !isCancelSpeechError(error)) stop();
        };
        if (index === lastIndex) {
          utterance.onend = () => {
            if (isCurrent()) stop();
          };
        }
        return utterance;
      });
      setStatus({ speaking: true, activeIndex: null });
      for (const utterance of queue.current) engine.synth.speak(utterance);
    },
    [engine, i18n, rate, show, stop],
  );

  const speakOne = useCallback(
    (text: string, lang: Lang) => {
      if (engine === null) return false;
      if (!ready.current) {
        stop();
        engine.synth.speak(engine.createUtterance(""));
        pending.current = { kind: "one", text, lang };
        return true;
      }
      if (!hasVoiceFor(engine, lang)) {
        show(i18n.t("noLangVoice"));
        return false;
      }
      stop();
      const utterance = buildUtterance(engine, text, lang, rate);
      queue.current = [utterance];
      engine.synth.speak(utterance);
      return true;
    },
    [engine, i18n, rate, show, stop],
  );

  const unlock = useCallback(() => {
    engine?.synth.speak(engine.createUtterance(""));
  }, [engine]);

  useEffect(() => {
    engine?.synth.getVoices();
  }, [engine]);

  useEffect(() => {
    ready.current = voicesReady;
    const waiting = pending.current;
    if (!voicesReady || waiting === null) return;
    pending.current = null;
    if (waiting.kind === "lines") speakLines(waiting.lines, waiting.lang);
    else speakOne(waiting.text, waiting.lang);
  }, [speakLines, speakOne, voicesReady]);

  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      engine?.synth.cancel();
    };
  }, [engine, stop]);

  const control = useMemo<SpeechControl>(
    () => ({ speakLines, speakOne, unlock, stop }),
    [speakLines, speakOne, unlock, stop],
  );

  const fullStatus = useMemo<SpeechStatus>(
    () => ({ ...status, voicesReady }),
    [status, voicesReady],
  );

  return (
    <SpeechContext value={control}>
      <SpeechStatusContext value={fullStatus}>{children}</SpeechStatusContext>
    </SpeechContext>
  );
}
