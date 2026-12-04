import { useEffect, useEffectEvent, useRef } from "react";
import type { Lang } from "@hablalo/easy-read";
import { EXAMPLES, findExample } from "../lib/examples";
import { useAppDispatch, useAppState } from "../state/appContext";
import type { RunRequest } from "../state/runContext";
import { useLanguage } from "./useLanguage";

export function useRelocalizeResult(run: (request: RunRequest) => void): void {
  const { lang } = useLanguage();
  const { view, query } = useAppState();
  const dispatch = useAppDispatch();
  const previousLang = useRef(lang);

  const relocalize = useEffectEvent((next: Lang) => {
    if (view !== "results") return;
    const match = findExample(query);
    const text = match ? EXAMPLES[next][match.index]?.text : undefined;
    if (text === undefined) return;
    dispatch({ type: "setQuery", query: text });
    run({ text, lang: next });
  });

  useEffect(() => {
    if (previousLang.current === lang) return;
    previousLang.current = lang;
    relocalize(lang);
  }, [lang]);
}
