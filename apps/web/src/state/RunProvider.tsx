import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { useRelocalizeResult } from "../hooks/useRelocalizeResult";
import { focusQueryBox } from "../lib/focus";
import { basicOutcome, type Simplifier } from "../lib/simplify";
import { useAppDispatch, useAppState } from "./appContext";
import { RunContext, type RunControl, type RunRequest } from "./runContext";
import { useSpeech } from "./speechContext";
import { useToast } from "./toastContext";

interface RunProviderProps {
  readonly simplifier: Simplifier;
  readonly children: ReactNode;
}

export function RunProvider({ simplifier, children }: RunProviderProps) {
  const { i18n } = useTranslation();
  const { lang: currentLang } = useLanguage();
  const { level: currentLevel } = useAppState();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const { speakLines, stop, unlock } = useSpeech();
  const latestRunId = useRef(0);

  const execute = useCallback(
    ({ text: rawText, level = currentLevel, lang = currentLang, speak = false }: RunRequest) => {
      const text = rawText.trim();
      if (text === "") {
        show(i18n.t("empty"));
        focusQueryBox();
        return;
      }
      stop();
      if (speak) unlock();
      latestRunId.current += 1;
      const runId = latestRunId.current;
      dispatch({ type: "runStarted", runId, original: text, lang });
      void simplifier(text, lang, level)
        .catch(() => basicOutcome(text, lang, level, true))
        .then((outcome) => {
          if (runId !== latestRunId.current) return;
          if (outcome.aiDown) show(i18n.t("aiDown"));
          dispatch({ type: "runFinished", runId, lines: outcome.lines, lang: outcome.lang });
          window.scrollTo({ top: 0 });
          if (speak) speakLines(outcome.lines, outcome.lang);
        });
    },
    [currentLang, currentLevel, dispatch, i18n, show, simplifier, speakLines, stop, unlock],
  );

  const latestExecute = useRef(execute);
  useEffect(() => {
    latestExecute.current = execute;
  }, [execute]);

  const run = useCallback((request: RunRequest) => {
    latestExecute.current(request);
  }, []);

  const cancel = useCallback(() => {
    latestRunId.current += 1;
    stop();
  }, [stop]);

  const runCount = useCallback(() => latestRunId.current, []);

  useRelocalizeResult(run);

  const control = useMemo<RunControl>(() => ({ run, cancel, runCount }), [run, cancel, runCount]);

  return <RunContext value={control}>{children}</RunContext>;
}
