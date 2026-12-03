import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  findRecognizer,
  isSilentRecognitionError,
  VOICE_LANG,
  type Recognizer,
} from "../lib/voice";
import { useAppDispatch } from "../state/appContext";
import { useToast } from "../state/toastContext";
import { useLanguage } from "./useLanguage";

export interface DictationControl {
  readonly listening: boolean;
  readonly toggle: () => void;
}

export function useDictation(): DictationControl {
  const { i18n } = useTranslation();
  const { lang } = useLanguage();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const [listening, setListening] = useState(false);
  const active = useRef<Recognizer | null>(null);

  const finish = useCallback((recognizer: Recognizer) => {
    if (active.current !== recognizer) return;
    active.current = null;
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Recognition = findRecognizer();
    if (Recognition === null) {
      show(i18n.t("noMic"));
      return;
    }
    const recognizer = new Recognition();
    recognizer.lang = VOICE_LANG[lang];
    recognizer.interimResults = false;
    recognizer.continuous = false;
    recognizer.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript.trim() ?? "";
      if (transcript !== "") dispatch({ type: "appendQuery", text: transcript });
    };
    recognizer.onerror = ({ error }) => {
      if (active.current !== recognizer) return;
      if (!isSilentRecognitionError(error)) show(i18n.t("noMic"));
      finish(recognizer);
    };
    recognizer.onend = () => {
      finish(recognizer);
    };
    active.current = recognizer;
    try {
      show(i18n.t("listening"));
      recognizer.start();
      setListening(true);
    } catch {
      finish(recognizer);
      show(i18n.t("noMic"));
    }
  }, [dispatch, finish, i18n, lang, show]);

  const toggle = useCallback(() => {
    const recognizer = active.current;
    if (recognizer === null) {
      start();
      return;
    }
    recognizer.stop();
    finish(recognizer);
  }, [finish, start]);

  useEffect(
    () => () => {
      const recognizer = active.current;
      active.current = null;
      recognizer?.abort();
    },
    [],
  );

  return { listening, toggle };
}
