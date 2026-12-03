import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { focusResultsStatus } from "../lib/focus";
import { readFile } from "../lib/readFile";
import { useAppDispatch } from "../state/appContext";
import { useRun } from "../state/runContext";
import { TOAST_MAX_DURATION_MS, useToast } from "../state/toastContext";

export function useFileImport(onError: () => void): (file: File) => Promise<void> {
  const { i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const { run, claimRunSignal } = useRun();
  const { show, dismiss } = useToast();

  return useCallback(
    async (file: File) => {
      const readingToast = show(i18n.t("reading"), { durationMs: TOAST_MAX_DURATION_MS });
      const signal = claimRunSignal();
      const dismissReading = () => {
        dismiss(readingToast);
      };
      signal.addEventListener("abort", dismissReading, { once: true });
      let text: string;
      try {
        text = await readFile(file);
      } catch {
        signal.removeEventListener("abort", dismissReading);
        if (signal.aborted) return;
        show(i18n.t("fileErr"));
        onError();
        return;
      }
      signal.removeEventListener("abort", dismissReading);
      if (signal.aborted) return;
      dismissReading();
      dispatch({ type: "setQuery", query: text });
      run({ text });
      focusResultsStatus();
    },
    [dismiss, dispatch, i18n, onError, run, claimRunSignal, show],
  );
}
