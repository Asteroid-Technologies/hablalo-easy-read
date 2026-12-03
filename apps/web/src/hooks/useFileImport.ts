import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { focusResultsStatus } from "../lib/focus";
import { readFile } from "../lib/readFile";
import { useAppDispatch } from "../state/appContext";
import { useRun } from "../state/runContext";
import { useToast } from "../state/toastContext";

export function useFileImport(onError: () => void): (file: File) => Promise<void> {
  const { i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const { run, runCount } = useRun();
  const { show } = useToast();

  return useCallback(
    async (file: File) => {
      show(i18n.t("reading"));
      const startedAt = runCount();
      const isStale = () => runCount() !== startedAt;
      let text: string;
      try {
        text = await readFile(file);
      } catch {
        if (isStale()) return;
        show(i18n.t("fileErr"));
        onError();
        return;
      }
      if (isStale()) return;
      dispatch({ type: "setQuery", query: text });
      run({ text });
      focusResultsStatus();
    },
    [dispatch, i18n, onError, run, runCount, show],
  );
}
