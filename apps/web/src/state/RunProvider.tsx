import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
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
  const runAbort = useRef(new AbortController());

  const claimRunSignal = useCallback(() => {
    runAbort.current.abort();
    runAbort.current = new AbortController();
    return runAbort.current.signal;
  }, []);

  const nextRun = useCallback(() => {
    latestRunId.current += 1;
    claimRunSignal();
    return latestRunId.current;
  }, [claimRunSignal]);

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
      const runId = nextRun();
      dispatch({ type: "runStarted", runId, original: text, lang });
      void simplifier(text, lang, level)
        .catch(() => basicOutcome(text, lang, level, true))
        .then((outcome) => {
          if (runId !== latestRunId.current) return;
          if (outcome.aiDown) show(i18n.t("aiDown"));
          dispatch({
            type: "runFinished",
            runId,
            lines: outcome.lines,
            lang: outcome.lang,
            aiDown: outcome.aiDown,
          });
          window.scrollTo({ top: 0 });
          if (speak) speakLines(outcome.lines, outcome.lang);
        });
    },
    [
      currentLang,
      currentLevel,
      dispatch,
      i18n,
      nextRun,
      show,
      simplifier,
      speakLines,
      stop,
      unlock,
    ],
  );

  const latestExecute = useRef(execute);
  useLayoutEffect(() => {
    latestExecute.current = execute;
  }, [execute]);

  const run = useCallback((request: RunRequest) => {
    latestExecute.current(request);
  }, []);

  const cancel = useCallback(() => {
    nextRun();
    stop();
  }, [nextRun, stop]);

  useRelocalizeResult(run);

  const control = useMemo<RunControl>(
    () => ({ run, cancel, claimRunSignal }),
    [run, cancel, claimRunSignal],
  );

  return <RunContext value={control}>{children}</RunContext>;
}
