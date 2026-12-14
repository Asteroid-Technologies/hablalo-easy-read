import type { Lang, Line } from "@hablalo/easy-read";
import { useEffect, useMemo, useState } from "react";
import {
  isSearchableKeyword,
  pictogramQueries,
  pictogramSource,
  type PictogramQuery,
  type PictogramSource,
} from "../lib/pictograms";

export const PICTOGRAM_WAIT_MS = 10_000;

export interface PictogramProgress {
  readonly state: "searching" | "ready";
  readonly done: number;
  readonly total: number;
}

interface SearchSnapshot {
  readonly lines: readonly Line[];
  readonly lang: Lang;
  readonly done: number;
  readonly finished: boolean;
}

function searchableQueries(lines: readonly Line[], lang: Lang): readonly PictogramQuery[] {
  const unique = new Map<string, PictogramQuery>();
  for (const query of lines.flatMap((line) => pictogramQueries(line, lang))) {
    if (!isSearchableKeyword(query.keyword)) continue;
    if (!unique.has(query.keyword)) unique.set(query.keyword, query);
  }
  return [...unique.values()];
}

export function usePictogramProgress(
  lines: readonly Line[],
  lang: Lang,
  source: PictogramSource = pictogramSource,
): PictogramProgress {
  const [snapshot, setSnapshot] = useState<SearchSnapshot | null>(null);
  const queries = useMemo(() => searchableQueries(lines, lang), [lines, lang]);
  const total = queries.length;

  useEffect(() => {
    if (queries.length === 0) return;
    let active = true;
    let done = 0;
    let finished = false;
    const update = (finish: boolean) => {
      finished ||= finish;
      if (active) setSnapshot({ lines, lang, done, finished });
    };
    const timer = setTimeout(() => {
      update(true);
    }, PICTOGRAM_WAIT_MS);
    const searches = queries.map(({ keyword, alternatives }) =>
      source.findImage(keyword, lang, alternatives).finally(() => {
        done += 1;
        update(false);
      }),
    );
    void Promise.allSettled(searches).then(() => {
      update(true);
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [queries, lang, lines, source]);

  if (total === 0) return { state: "ready", done: 0, total };
  const current = snapshot?.lines === lines && snapshot.lang === lang ? snapshot : null;
  const done = current?.done ?? 0;
  return { state: current?.finished === true ? "ready" : "searching", done, total };
}
