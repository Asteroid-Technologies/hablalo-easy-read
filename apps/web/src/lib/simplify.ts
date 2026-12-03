import { basicSimplify, truncateText, type Lang, type Level, type Line } from "@hablalo/easy-read";
import type { SimplifyApi } from "./api";
import { findExample } from "./examples";

export type SimplifySource = "example" | "ai" | "basic";

export interface SimplifyOutcome {
  readonly lines: readonly Line[];
  readonly lang: Lang;
  readonly source: SimplifySource;
  readonly aiDown: boolean;
}

export interface SimplifyDeps {
  readonly api: SimplifyApi | null;
}

export type Simplifier = (text: string, lang: Lang, level: Level) => Promise<SimplifyOutcome>;

export function basicOutcome(
  text: string,
  lang: Lang,
  level: Level,
  aiDown: boolean,
): SimplifyOutcome {
  return { lines: basicSimplify(truncateText(text), lang, level), lang, source: "basic", aiDown };
}

export async function simplify(
  text: string,
  lang: Lang,
  level: Level,
  { api }: SimplifyDeps,
): Promise<SimplifyOutcome> {
  const match = findExample(text);
  if (match) {
    return { lines: match.example[level], lang: match.lang, source: "example", aiDown: false };
  }
  if (api === null) return basicOutcome(text, lang, level, false);
  try {
    return { lines: await api.simplify(text, lang, level), lang, source: "ai", aiDown: false };
  } catch {
    return basicOutcome(text, lang, level, true);
  }
}
