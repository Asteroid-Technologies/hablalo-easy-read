import { useCallback, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { useRelocalizeResult } from "../hooks/useRelocalizeResult";
import { focusQueryBox } from "../lib/focus";
import { basicOutcome, type Simplifier } from "../lib/simplify";
import { useAppDispatch, useAppState } from "./appContext";
import { RunContext, type RunControl, type RunRequest } from "./runContext";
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
  const latestRunId = useRef(0);

  const run = useCallback(
    ({ text: rawText, level = currentLevel, lang = currentLang }: RunRequest) => {
      const text = rawText.trim();
      if (text === "") {
        show(i18n.t("empty"));
        focusQueryBox();
        return;
      }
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
        });
    },
    [currentLang, currentLevel, dispatch, i18n, show, simplifier],
  );

  useRelocalizeResult(run);

  const control = useMemo<RunControl>(() => ({ run }), [run]);

  return <RunContext value={control}>{children}</RunContext>;
}
