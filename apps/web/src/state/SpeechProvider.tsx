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

const IDLE: SpeechStatus = { speaking: false, activeIndex: null };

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
  const [status, setStatus] = useState<SpeechStatus>(IDLE);
  const session = useRef(0);
  const queue = useRef<readonly UtteranceLike[]>([]);

  const stop = useCallback(() => {
    session.current += 1;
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
      stop();
      const utterance = buildUtterance(engine, text, lang, rate);
      queue.current = [utterance];
      engine.synth.speak(utterance);
      return true;
    },
    [engine, rate, stop],
  );

  const unlock = useCallback(() => {
    engine?.synth.speak(engine.createUtterance(""));
  }, [engine]);

  useEffect(() => {
    engine?.synth.getVoices();
  }, [engine]);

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

  return (
    <SpeechContext value={control}>
      <SpeechStatusContext value={status}>{children}</SpeechStatusContext>
    </SpeechContext>
  );
}
