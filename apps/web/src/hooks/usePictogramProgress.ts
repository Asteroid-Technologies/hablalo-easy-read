import type { Lang, Line } from "@hablalo/easy-read";
import { useEffect, useMemo, useState } from "react";
import { isSearchableKeyword, pictogramSource, type PictogramSource } from "../lib/pictograms";

export const PICTOGRAM_WAIT_MS = 10_000;

export type PictogramProgress = "searching" | "ready";

interface SettledSearch {
  readonly lines: readonly Line[];
  readonly lang: Lang;
}

function searchableKeywords(lines: readonly Line[]): readonly string[] {
  return [...new Set(lines.flatMap((line) => line.keywords).filter(isSearchableKeyword))];
}

export function usePictogramProgress(
  lines: readonly Line[],
  lang: Lang,
  source: PictogramSource = pictogramSource,
): PictogramProgress {
  const [settled, setSettled] = useState<SettledSearch | null>(null);
  const keywords = useMemo(() => searchableKeywords(lines), [lines]);

  useEffect(() => {
    if (keywords.length === 0) return;
    let active = true;
    const finish = () => {
      if (active) setSettled({ lines, lang });
    };
    const timer = setTimeout(finish, PICTOGRAM_WAIT_MS);
    void Promise.allSettled(keywords.map((keyword) => source.findImage(keyword, lang))).then(
      finish,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [keywords, lang, lines, source]);

  if (keywords.length === 0) return "ready";
  return settled?.lines === lines && settled.lang === lang ? "ready" : "searching";
}
